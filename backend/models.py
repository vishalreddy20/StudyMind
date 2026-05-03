from pydantic import BaseModel
from typing import List, Optional


class UploadResponse(BaseModel):
    filename: str
    chunks_indexed: int
    pages: int
    status: str


class Source(BaseModel):
    chunk_id: str
    filename: str
    page: int
    excerpt: str       # first 120 chars of chunk
    score: float


class QueryRequest(BaseModel):
    question: str
    filename: Optional[str] = None   # filter to specific document


class QueryResponse(BaseModel):
    answer: str
    sources: List[Source]
    found_in_material: bool


class DocumentInfo(BaseModel):
    filename: str
    pages: int
    chunks: int
    uploaded_at: str
