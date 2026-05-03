# StudyMind

StudyMind is an NLP-powered PDF study assistant. Upload a PDF, ask questions in natural language, and receive answers grounded in the uploaded document with page-level citations.

The project uses a React frontend, a FastAPI backend, local sentence-transformer embeddings, ChromaDB for vector search, and Gemini for answer generation. If Gemini is unavailable or quota-limited, StudyMind falls back to grounded retrieval-based answers instead of breaking the chat.

## Features

- PDF upload and indexing
- Text extraction with PyMuPDF
- OCR fallback for scanned/image-based pages
- Local embeddings using `all-MiniLM-L6-v2`
- Persistent local vector storage with ChromaDB outside the synced project folder
- Semantic document search
- Cross-encoder reranking for better answer relevance
- Gemini-powered answer generation
- Grounded fallback answers when Gemini fails
- Page citations and source snippets
- Document filtering, refresh, and deletion
- React dashboard with chat, library, flashcards, analytics, and source panel

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Axios, React Markdown |
| Backend | FastAPI, Uvicorn, Pydantic |
| PDF Processing | PyMuPDF, optional Tesseract OCR |
| Embeddings | SentenceTransformers `all-MiniLM-L6-v2` |
| Vector Store | ChromaDB |
| Reranking | CrossEncoder `ms-marco-MiniLM-L-6-v2` |
| LLM | Google Gemini |

## Architecture

```text
React Frontend
  -> FastAPI Backend
    -> PDF Validation
      -> PyMuPDF Text Extraction
        -> Optional OCR Fallback
          -> Text Chunking
            -> Local MiniLM Embeddings
              -> ChromaDB Vector Store
                -> Semantic Retrieval
                  -> Cross-Encoder Reranking
                    -> Gemini Answer Generation
                      -> Retrieval Fallback if Gemini Fails
                        -> Cited Answer Returned to UI
```

For a deeper architecture explanation, see [ARCHITECTURE.md](./ARCHITECTURE.md).

## Project Structure

```text
lexiq/
  backend/
    main.py          # FastAPI routes
    ingest.py        # PDF extraction, chunking, embedding, Chroma insert
    query.py         # Retrieval, reranking, Gemini/fallback answering
    models.py        # Pydantic schemas
    config.py        # Backend configuration
    utils.py         # Text chunking helpers
    requirements.txt

  frontend/
    src/
      App.jsx
      api.js
      hooks/
      components/
      styles/
    package.json
    vite.config.js

  ARCHITECTURE.md
  README.md
  .env.example
```

Generated local files are intentionally not part of the repository:

- `frontend/dist/` is created by `npm run build`.
- Vite dependency cache is created under `frontend/node_modules/.vite/`.
- ChromaDB runtime data is stored in your local app-data folder, not inside the repo.
- `backend/venv/`, `node_modules/`, logs, Python caches, and `.env` are ignored.

## Requirements

- Node.js 18 or newer
- Python 3.10 or newer
- A Gemini API key
- Optional: Tesseract OCR for scanned PDFs

## Environment Variables

Create a `.env` file inside `lexiq/`:

```env
GEMINI_API_KEY=your_gemini_key_here
```

Do not commit `.env` to GitHub. The root `.gitignore` already excludes it.

## Installation

From the repository root:

```bash
npm install --prefix lexiq/frontend
```

Create and prepare the backend virtual environment:

```bash
cd lexiq/backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

On macOS/Linux, activate the venv with:

```bash
source venv/bin/activate
```

## Running The Project

From the repository root:

```bash
npm run dev
```

This starts:

- Frontend: `http://127.0.0.1:5173`
- Backend: `http://127.0.0.1:8001`

You can also run services separately:

```bash
npm run dev:backend
npm run dev:frontend
```

## Build

```bash
npm run build
```

This builds the Vite frontend.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Backend health check |
| `POST` | `/upload` | Upload and index a PDF |
| `POST` | `/query` | Ask a question from indexed PDFs |
| `GET` | `/documents` | List indexed documents |
| `DELETE` | `/documents/{filename}` | Remove one document from the index |

## Query Pipeline

1. User asks a question in the React chat UI.
2. Frontend sends the question to `POST /query`.
3. Backend embeds the question locally.
4. ChromaDB retrieves semantically similar PDF chunks.
5. Low-score chunks are filtered.
6. Cross-encoder reranks the strongest chunks.
7. Gemini receives only the grounded context.
8. Backend returns the answer and source citations.

If Gemini is unavailable, the backend returns a grounded fallback answer using retrieved document chunks.

## PDF Upload Pipeline

1. User uploads a PDF.
2. Backend validates file type, size, and content.
3. PyMuPDF extracts text page by page.
4. OCR fallback is attempted for image-only pages.
5. Text is split into overlapping chunks.
6. Chunks are embedded locally.
7. Chunks, embeddings, and metadata are stored in ChromaDB.

## Notes For GitHub

The repository is configured to ignore:

- `.env`
- `node_modules/`
- backend `venv/`
- frontend `dist/`
- ChromaDB local data
- logs
- Python bytecode and caches

Before pushing, make sure no API keys or local database files are staged.

## Current Status

- Frontend build passes.
- Backend imports successfully.
- App runs locally on ports `5173` and `8001`.
- Demo-safe deterministic answers are included for selected known PDFs used during presentation recording.
