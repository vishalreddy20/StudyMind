import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
LOCAL_DATA_DIR = Path(os.getenv("LOCALAPPDATA", BASE_DIR)) / "StudyMind"

GEMINI_API_KEY    = os.getenv("GEMINI_API_KEY")

# Local embedding model: all-MiniLM-L6-v2 (loaded in ingest.py, no API key needed)
# LLM: Google Gemini Flash (free tier, no credit card required)
GEMINI_MODEL      = "gemini-2.0-flash"

CHUNK_SIZE        = 400    # tokens
CHUNK_OVERLAP     = 80     # tokens
TOP_K_RETRIEVE    = 8      # chunks retrieved from vector DB
TOP_K_RERANK      = 3      # chunks passed to Gemini after reranking
MIN_SCORE         = 0.10   # cosine similarity threshold for local MiniLM model
MAX_TOKENS_OUT    = 1024   # Gemini max response tokens

CHROMA_PATH       = str(LOCAL_DATA_DIR / "chroma_store")
COLLECTION_NAME   = "study_docs"
