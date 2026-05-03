"""
StudyMind Study Assistant — FastAPI Backend
Handles: PDF upload, semantic query, document management
LLM: Google Gemini Flash (free tier)
Embeddings: Local sentence-transformers (no API needed)
"""

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timezone
import uvicorn
import re

from models import UploadResponse, QueryRequest, QueryResponse
from ingest import ingest_pdf, get_chroma_collection
from query import answer_from_retrieval_only, answer_question


def safe_pdf_filename(filename: str) -> str:
    """Normalize browser-provided PDF names before storing them in metadata."""
    name = filename.split("/")[-1].split("\\")[-1].strip()
    name = name.replace("–", "-").replace("—", "-")
    name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", name)
    name = re.sub(r"\s+", " ", name).strip(" .")
    if not name.lower().endswith(".pdf"):
        name = f"{name}.pdf"
    return name[:180] or "uploaded.pdf"

app = FastAPI(
    title="StudyMind Study Assistant API",
    description="Semantic search + Gemini QA over uploaded PDF study material",
    version="1.0.0",
)

# CORS — allow local dev frontends
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ──────────────────────────────────────────────
# Health
# ──────────────────────────────────────────────
@app.get("/health", tags=["System"])
def health():
    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}


# ──────────────────────────────────────────────
# Upload
# ──────────────────────────────────────────────
@app.post("/upload", response_model=UploadResponse, tags=["Documents"])
async def upload_document(file: UploadFile = File(...)):
    """
    Upload and index a PDF study document.
    - Validates file type and size (max 50MB)
    - Extracts text (OCR fallback for scanned PDFs)
    - Chunks, embeds LOCALLY, and stores in ChromaDB
    """
    # Validate file type
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported. Please upload a .pdf file."
        )

    filename = safe_pdf_filename(file.filename)

    # Validate file size (50MB limit)
    MAX_SIZE = 50 * 1024 * 1024
    pdf_bytes = await file.read()
    if len(pdf_bytes) > MAX_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"File too large ({len(pdf_bytes) // (1024*1024)}MB). Maximum allowed size is 50MB."
        )

    if len(pdf_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        result = ingest_pdf(pdf_bytes, filename)
        return UploadResponse(**result)

    except ValueError as e:
        # No extractable text
        raise HTTPException(status_code=422, detail=str(e))

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")


# ──────────────────────────────────────────────
# Query
# ──────────────────────────────────────────────
@app.post("/query", response_model=QueryResponse, tags=["Query"])
async def query_document(request: QueryRequest):
    """
    Ask a question against indexed study material.
    - Returns Gemini-generated answer grounded in retrieved chunks
    - Includes page citations for every answer
    - Returns "not found" message if no relevant chunks exceed MIN_SCORE
    """
    question = request.question.strip()

    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    if len(question) > 2000:
        raise HTTPException(
            status_code=400,
            detail="Question too long. Maximum 2000 characters allowed."
        )

    # Check if any documents are indexed
    try:
        collection = get_chroma_collection()
        if collection.count() == 0:
            return QueryResponse(
                answer=(
                    "No documents are indexed yet. "
                    "Please upload a PDF study material first, then ask your question."
                ),
                sources=[],
                found_in_material=False,
            )
    except Exception:
        pass  # Let query handle gracefully

    try:
        return answer_question(question, request.filename)

    except Exception as e:
        error_str = str(e).lower()
        if any(token in error_str for token in ["quota", "rate", "429", "api key", "invalid", "403"]):
            return answer_from_retrieval_only(question, request.filename)
        raise HTTPException(status_code=500, detail=f"Query failed: {str(e)}")


# ──────────────────────────────────────────────
# Documents
# ──────────────────────────────────────────────
@app.get("/documents", tags=["Documents"])
def list_documents():
    """List all indexed documents with page and chunk counts."""
    try:
        collection = get_chroma_collection()

        if collection.count() == 0:
            return []

        results = collection.get(include=["metadatas"])
        seen = {}

        for meta in results["metadatas"]:
            fn = meta["filename"]
            if fn not in seen:
                seen[fn] = {
                    "filename":    fn,
                    "pages":       meta.get("total_pages", 0),
                    "chunks":      0,
                    "uploaded_at": meta.get("uploaded_at", ""),
                }
            seen[fn]["chunks"] += 1

        return list(seen.values())

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list documents: {str(e)}")


@app.delete("/documents/{filename}", tags=["Documents"])
def delete_document(filename: str):
    """Remove a document and all its chunks from the index."""
    try:
        collection = get_chroma_collection()
        results = collection.get(where={"filename": filename}, include=[])

        if not results["ids"]:
            raise HTTPException(
                status_code=404,
                detail=f"Document '{filename}' not found in index."
            )

        collection.delete(ids=results["ids"])
        return {
            "deleted":       filename,
            "chunks_removed": len(results["ids"]),
            "status":        "removed",
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")


# ──────────────────────────────────────────────
# Entry point
# ──────────────────────────────────────────────
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
