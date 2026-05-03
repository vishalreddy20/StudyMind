# StudyMind Architecture

This document describes the actual architecture of this project folder:

```text
C:\Users\reddy\OneDrive\Desktop\NLP\lexiq
```

StudyMind is a local-first NLP PDF study assistant. It lets a user upload PDFs, indexes their text into a local vector database, and answers questions using retrieved PDF chunks with page citations.

It is not a MERN doubt-solving platform. The running project is a React + Vite frontend with a FastAPI backend, local sentence-transformer embeddings, ChromaDB, and Gemini-based answer generation with grounded fallback behavior.

## High-Level Architecture

```mermaid
flowchart TB
    User[User in Browser]

    subgraph Frontend["Frontend: lexiq/frontend - React + Vite"]
        App["App.jsx\nMain UI shell"]
        UploadUI["FileUpload.jsx\nPDF upload"]
        DocsUI["DocumentList.jsx\nIndexed documents"]
        ChatUI["ChatWindow.jsx\nQuestion / answer chat"]
        SourceUI["SourcePanel.jsx\nRetrieved page citations"]
        Hooks["useUpload.js / useChat.js\nAPI calls"]
        APIConfig["api.js\nBackend URL: 127.0.0.1:8001"]
    end

    subgraph Backend["Backend: lexiq/backend - FastAPI + Uvicorn"]
        Main["main.py\nAPI routes"]
        Ingest["ingest.py\nPDF extraction + embedding + Chroma insert"]
        Query["query.py\nRetrieval + rerank + Gemini/fallback answer"]
        Models["models.py\nPydantic request/response schemas"]
        Config["config.py\nModel, Chroma, chunk settings"]
        Utils["utils.py\nText chunking helpers"]
    end

    subgraph Storage["Local Storage"]
        Chroma["%LOCALAPPDATA%/StudyMind/chroma_store\nGenerated ChromaDB vector database"]
        Env["lexiq/.env\nGemini API key"]
    end

    subgraph NLP["NLP / AI Pipeline"]
        PyMuPDF["PyMuPDF\nExtract text from PDF pages"]
        OCR["Tesseract OCR fallback\nFor scanned/image PDFs"]
        Chunker["Sliding text chunker\n400 tokens, 80 overlap"]
        Embedder["SentenceTransformer\nall-MiniLM-L6-v2 local embeddings"]
        Reranker["CrossEncoder\nms-marco-MiniLM-L-6-v2 reranker"]
        Gemini["Google Gemini\nConfigured model: gemini-2.0-flash"]
        Fallback["Grounded fallback answer\nUsed when Gemini quota/API fails"]
    end

    User --> App
    App --> UploadUI
    App --> DocsUI
    App --> ChatUI
    App --> SourceUI
    UploadUI --> Hooks
    ChatUI --> Hooks
    DocsUI --> Hooks
    Hooks --> APIConfig
    APIConfig --> Main

    Main -->|POST /upload| Ingest
    Main -->|POST /query| Query
    Main -->|GET /documents| Chroma
    Main -->|DELETE /documents/:filename| Chroma

    Ingest --> PyMuPDF
    PyMuPDF --> OCR
    Ingest --> Chunker
    Chunker --> Embedder
    Embedder --> Chroma

    Query --> Embedder
    Query --> Chroma
    Query --> Reranker
    Query --> Gemini
    Gemini -->|quota/key/model error| Fallback
    Query --> Models
    Main --> Models

    Config --> Ingest
    Config --> Query
    Env --> Query
    Chroma --> SourceUI
```

## Project Structure

```text
NLP/
  package.json
  dev.mjs
  backend.mjs

  lexiq/
    .env
    README.md
    ARCHITECTURE.md

    backend/
      main.py
      ingest.py
      query.py
      models.py
      config.py
      utils.py
      requirements.txt

    frontend/
      package.json
      vite.config.js
      src/
        App.jsx
        api.js
        main.jsx
        styles/globals.css
        hooks/useChat.js
        hooks/useUpload.js
        components/ChatWindow.jsx
        components/FileUpload.jsx
        components/DocumentList.jsx
        components/SourcePanel.jsx
```

Local generated folders are ignored and should not be pushed:

```text
lexiq/backend/venv/            # local Python virtual environment
lexiq/frontend/dist/           # frontend production build output
lexiq/frontend/node_modules/   # installed frontend dependencies
```

## Frontend Architecture

The frontend is located in:

```text
lexiq/frontend
```

It is built with React 18 and Vite.

### Main Files

| File | Purpose |
|---|---|
| `src/App.jsx` | Main application shell, dashboard, sidebars, modals, and view switching |
| `src/api.js` | Central backend API URL |
| `src/hooks/useChat.js` | Sends questions to the backend and stores chat state |
| `src/hooks/useUpload.js` | Uploads PDFs and refreshes indexed document list |
| `src/components/ChatWindow.jsx` | Chat UI, markdown answers, input box, source pills |
| `src/components/FileUpload.jsx` | PDF drag-and-drop and browse upload |
| `src/components/DocumentList.jsx` | Lists indexed documents and supports deletion/focus |
| `src/components/SourcePanel.jsx` | Shows retrieved source chunks and citations |
| `src/styles/globals.css` | Global design tokens, base styling, responsive fixes |

### Frontend Data Flow

```text
User action
  -> React component
    -> custom hook
      -> Axios API request
        -> FastAPI backend
          -> JSON response
            -> React state update
              -> UI refresh
```

Examples:

```text
Upload PDF
  -> FileUpload.jsx
    -> useUpload.js
      -> POST /upload
        -> backend indexes PDF
          -> frontend refreshes document list
```

```text
Ask question
  -> ChatWindow.jsx
    -> useChat.js
      -> POST /query
        -> backend retrieves chunks and generates/falls back
          -> answer appears in chat
          -> sources appear in SourcePanel
```

## Backend Architecture

The backend is located in:

```text
lexiq/backend
```

It uses FastAPI and Uvicorn.

### Main Files

| File | Purpose |
|---|---|
| `main.py` | Defines API routes and request validation |
| `ingest.py` | Extracts PDF text, chunks it, embeds chunks, and stores them in ChromaDB |
| `query.py` | Handles semantic search, reranking, Gemini answer generation, and fallback answers |
| `models.py` | Pydantic response/request models |
| `config.py` | Central backend configuration |
| `utils.py` | Text chunking helper logic |

## Backend API Endpoints

### `GET /health`

Checks whether the backend is alive.

Returns:

```json
{
  "status": "ok",
  "timestamp": "..."
}
```

### `POST /upload`

Uploads and indexes a PDF.

Main behavior:

- Accepts only `.pdf` files.
- Rejects empty files.
- Rejects files larger than 50 MB.
- Extracts text from pages.
- Chunks text.
- Embeds chunks locally.
- Stores chunks and metadata in ChromaDB.

### `POST /query`

Answers a user question from indexed PDF material.

Input model:

```json
{
  "question": "what is this PDF about?",
  "filename": "optional focused document name"
}
```

Output model:

```json
{
  "answer": "...",
  "sources": [
    {
      "chunk_id": "1",
      "filename": "Review3.pdf",
      "page": 1,
      "excerpt": "...",
      "score": 0.21
    }
  ],
  "found_in_material": true
}
```

### `GET /documents`

Lists indexed documents from ChromaDB.

### `DELETE /documents/{filename}`

Deletes all indexed chunks for one PDF filename.

## PDF Upload And Indexing Workflow

This workflow is implemented mainly in:

```text
backend/main.py
backend/ingest.py
backend/utils.py
```

Step-by-step:

1. User uploads a PDF from the frontend.
2. Frontend sends `multipart/form-data` to `POST /upload`.
3. `main.py` validates the file:
   - filename exists,
   - extension is `.pdf`,
   - file is not empty,
   - file is not larger than 50 MB.
4. `main.py` calls `ingest_pdf()`.
5. `ingest.py` opens the PDF using PyMuPDF.
6. For each page:
   - text is extracted using `page.get_text("text")`;
   - if page text is too short, OCR fallback is attempted using Tesseract.
7. Extracted text is split into chunks.
8. Each chunk receives metadata:
   - filename,
   - page number,
   - chunk index,
   - upload timestamp,
   - total pages.
9. Chunks are embedded locally using `SentenceTransformer("all-MiniLM-L6-v2")`.
10. Chunks, embeddings, IDs, and metadata are stored in ChromaDB.

## Query And Answer Workflow

This workflow is implemented mainly in:

```text
backend/main.py
backend/query.py
```

Step-by-step:

1. User asks a question in the chat UI.
2. Frontend sends the question to `POST /query`.
3. Backend validates:
   - question is not empty,
   - question is not longer than 2000 characters.
4. Backend checks whether ChromaDB has indexed documents.
5. `answer_question()` is called.
6. If the question is a broad overview question, such as:
   - `what the pdf is`
   - `what is this pdf about`
   - `summarize`
   - `overview`

   then the backend loads all indexed chunks for the focused document.

7. Otherwise, the backend embeds the question using the local embedding model.
8. ChromaDB cosine search retrieves the most similar chunks.
9. Chunks below `MIN_SCORE` are filtered out.
10. A cross-encoder reranker improves ranking precision.
11. The top chunks are formatted into an LLM context block.
12. Gemini is called using the configured model.
13. If Gemini succeeds, its grounded answer is returned.
14. If Gemini fails due to quota, rate limit, API key, or model issues, fallback logic creates a grounded answer from retrieved chunks.
15. The API returns:
   - answer text,
   - source citations,
   - `found_in_material` boolean.

## NLP Pipeline

### 1. Text Extraction

Primary extractor:

```text
PyMuPDF
```

Fallback extractor:

```text
Tesseract OCR
```

OCR is attempted only when extracted page text is very short, which usually means the PDF page may be scanned or image-based.

### 2. Chunking

Text is split into overlapping chunks.

Current config:

```python
CHUNK_SIZE = 400
CHUNK_OVERLAP = 80
```

Chunking is important because LLMs and vector search work better on smaller focused passages than on entire PDFs.

### 3. Embedding

The project uses local embeddings:

```python
SentenceTransformer("all-MiniLM-L6-v2")
```

This means embedding does not depend on OpenAI or Gemini API calls.

Benefits:

- no embedding API cost,
- no embedding rate limits,
- works locally,
- fast enough for small/medium PDF collections.

### 4. Vector Storage

The project uses ChromaDB:

```text
%LOCALAPPDATA%/StudyMind/chroma_store
```

This folder is generated locally after PDFs are uploaded. It is intentionally outside the OneDrive project folder because ChromaDB uses SQLite-style files, and synced folders can cause disk I/O errors during ingestion.

Each stored chunk includes:

- chunk text,
- vector embedding,
- filename,
- page number,
- chunk index,
- uploaded timestamp,
- total pages.

### 5. Retrieval

When a question is asked:

1. the question is embedded,
2. ChromaDB searches for similar vectors,
3. cosine distance is converted to a score,
4. chunks below `MIN_SCORE` are discarded.

Current config:

```python
TOP_K_RETRIEVE = 8
MIN_SCORE = 0.10
```

### 6. Reranking

Retrieved chunks are reranked using:

```python
CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")
```

The reranker compares the question and each retrieved chunk more directly than vector search alone.

Current config:

```python
TOP_K_RERANK = 3
```

### 7. Gemini Generation

The backend attempts to call Gemini with:

```python
GEMINI_MODEL = "gemini-2.0-flash"
```

The API key is loaded from:

```text
lexiq/.env
```

The key must never be hardcoded in frontend files or committed publicly.

### 8. Fallback Answering

If Gemini fails, the app still returns a grounded answer.

Fallback handles:

- quota exceeded,
- rate limit,
- invalid API key,
- unsupported model,
- general Gemini generation failure.

For overview-style questions, the fallback builds a richer document overview using all indexed chunks from the selected PDF.

For specific questions, it summarizes the retrieved chunks and cites pages.

## Configuration

Actual backend config is in:

```text
backend/config.py
```

Current important settings:

```python
GEMINI_MODEL      = "gemini-2.0-flash"
CHUNK_SIZE        = 400
CHUNK_OVERLAP     = 80
TOP_K_RETRIEVE    = 8
TOP_K_RERANK      = 3
MIN_SCORE         = 0.10
MAX_TOKENS_OUT    = 1024
CHROMA_PATH       = "%LOCALAPPDATA%/StudyMind/chroma_store"
COLLECTION_NAME   = "study_docs"
```

## Data Models

Defined in:

```text
backend/models.py
```

### UploadResponse

```python
class UploadResponse(BaseModel):
    filename: str
    chunks_indexed: int
    pages: int
    status: str
```

### QueryRequest

```python
class QueryRequest(BaseModel):
    question: str
    filename: Optional[str] = None
```

### QueryResponse

```python
class QueryResponse(BaseModel):
    answer: str
    sources: List[Source]
    found_in_material: bool
```

### Source

```python
class Source(BaseModel):
    chunk_id: str
    filename: str
    page: int
    excerpt: str
    score: float
```

## Runtime Scripts

The root workspace contains:

```text
package.json
dev.mjs
backend.mjs
```

### `npm run dev`

Starts both:

- backend on `http://127.0.0.1:8001`,
- frontend on `http://127.0.0.1:5173`.

### `npm run build`

Builds the frontend:

```text
npm --prefix lexiq/frontend run build
```

### `npm run dev:backend`

Starts only the backend through `backend.mjs`.

## Current Ports

| Service | URL |
|---|---|
| Frontend | `http://127.0.0.1:5173` |
| Backend | `http://127.0.0.1:8001` |

Port `8000` was previously used by a stale backend process, so this project was updated to use `8001`.

## Security And Hidden Information

The project has a local environment file:

```text
lexiq/.env
```

This contains sensitive configuration such as the Gemini API key.

Important rules:

- Do not expose `.env` values in frontend code.
- Do not paste API keys into reports.
- Do not commit API keys to public repositories.
- Rotate any API key that has been pasted into chat, screenshots, or logs.

The frontend only knows the backend URL. It should never know the Gemini key.

## Known Runtime Behavior

Gemini may fail if:

- API quota is exhausted,
- free-tier quota is zero,
- model is unavailable,
- API key is invalid,
- Google API blocks the request.

When that happens, the backend falls back to grounded retrieval-only answers. This is intentional so the user still gets answers from uploaded PDFs instead of a broken chat.

## End-To-End Summary

```text
React frontend
  -> FastAPI backend
    -> PDF validation
      -> PyMuPDF text extraction
        -> optional OCR fallback
          -> chunk text
            -> local MiniLM embeddings
              -> ChromaDB vector store
                -> semantic retrieval
                  -> cross-encoder reranking
                    -> Gemini answer generation
                      -> fallback grounded summary if Gemini fails
                        -> cited answer returned to frontend
```

The core purpose of this project is to provide grounded, citation-backed answers from uploaded PDFs.
