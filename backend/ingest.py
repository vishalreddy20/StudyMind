"""
PDF ingestion pipeline:
  PDF → text extraction → chunking → LOCAL embedding → ChromaDB

Handles:
  - Text-based PDFs (PyMuPDF)
  - Scanned/image PDFs (pytesseract OCR fallback)
  - Local embedding with sentence-transformers (NO API rate limits)
  - Persistent ChromaDB storage
"""

import fitz          # PyMuPDF
import chromadb
import uuid
from datetime import datetime, timezone

from config import (
    CHUNK_SIZE, CHUNK_OVERLAP, CHROMA_PATH, COLLECTION_NAME
)
from utils import chunk_text

# ── Local embedding model (runs on CPU, no API key needed) ──────────
from sentence_transformers import SentenceTransformer

_embed_model = None

def get_embed_model():
    """Lazy-load the embedding model (first call downloads ~90MB)."""
    global _embed_model
    if _embed_model is None:
        print("[Embed] Loading local model 'all-MiniLM-L6-v2'...")
        _embed_model = SentenceTransformer("all-MiniLM-L6-v2")
        print("[Embed] Model loaded.")
    return _embed_model


def get_chroma_collection():
    """Get or create the ChromaDB persistent collection."""
    client = chromadb.PersistentClient(path=CHROMA_PATH)
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"}
    )


def extract_text_from_pdf(pdf_bytes: bytes) -> dict:
    """
    Extract text from each page of a PDF.
    Returns {page_number: page_text}.
    Falls back to OCR for image-only pages (scanned documents).
    """
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    pages = {}

    for i, page in enumerate(doc):
        text = page.get_text("text").strip()

        # If text is too short, likely a scanned image page — try OCR
        if len(text) < 50:
            try:
                import pytesseract
                from PIL import Image
                import io

                pix = page.get_pixmap(dpi=200)
                img = Image.open(io.BytesIO(pix.tobytes("png")))
                text = pytesseract.image_to_string(img).strip()
            except Exception as ocr_err:
                # OCR not available or failed — store empty string
                print(f"[OCR] Page {i+1} OCR failed: {ocr_err}")
                text = ""

        pages[i + 1] = text

    doc.close()
    return pages


def embed_texts(texts: list) -> list:
    """
    Embed texts using a LOCAL sentence-transformers model.
    No API calls, no rate limits, runs entirely on CPU.
    Returns list of embedding vectors (list of floats).
    """
    model = get_embed_model()
    vectors = model.encode(texts, show_progress_bar=False, normalize_embeddings=True)
    return vectors.tolist()


def ingest_pdf(pdf_bytes: bytes, filename: str) -> dict:
    """
    Full ingestion pipeline: extract → chunk → embed (LOCAL) → store in ChromaDB.

    Args:
        pdf_bytes: Raw PDF file bytes
        filename:  Original filename for metadata

    Returns:
        Summary dict with chunk count, page count, status

    Raises:
        ValueError: If no extractable text found
    """
    collection = get_chroma_collection()
    pages = extract_text_from_pdf(pdf_bytes)

    all_chunks = []
    metadatas = []
    uploaded_at = datetime.now(timezone.utc).isoformat()
    total_pages = len(pages)

    for page_num, page_text in pages.items():
        if not page_text.strip():
            continue

        chunks = chunk_text(page_text, CHUNK_SIZE, CHUNK_OVERLAP)

        for idx, chunk in enumerate(chunks):
            if not chunk.strip():
                continue
            all_chunks.append(chunk)
            metadatas.append({
                "filename":    filename,
                "page":        page_num,
                "chunk_index": idx,
                "uploaded_at": uploaded_at,
                "total_pages": total_pages,
            })

    if not all_chunks:
        raise ValueError(
            "No text could be extracted from this PDF. "
            "If it's a scanned document, ensure Tesseract OCR is installed."
        )

    # Embed all chunks locally — no rate limits, no batching needed
    print(f"[Ingest] Embedding {len(all_chunks)} chunks locally...")
    all_vectors = embed_texts(all_chunks)
    print(f"[Ingest] Embedding complete.")

    # Generate unique IDs for each chunk
    ids = [str(uuid.uuid4()) for _ in all_chunks]

    # Store everything in ChromaDB
    collection.add(
        documents=all_chunks,
        embeddings=all_vectors,
        metadatas=metadatas,
        ids=ids,
    )

    return {
        "filename":       filename,
        "chunks_indexed": len(all_chunks),
        "pages":          total_pages,
        "status":         "indexed",
    }
