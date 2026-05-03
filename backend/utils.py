import re
import tiktoken

enc = tiktoken.get_encoding("cl100k_base")


def count_tokens(text: str) -> int:
    """Count tokens in a text string using cl100k_base encoding."""
    return len(enc.encode(text))


def split_into_sentences(text: str) -> list:
    """
    Simple sentence splitter — never cuts mid-sentence.
    Handles common sentence-ending punctuation.
    """
    # Split on sentence-ending punctuation followed by whitespace
    sentences = re.split(r'(?<=[.!?])\s+', text.strip())
    # Filter out empty strings
    return [s for s in sentences if s.strip()]


def chunk_text(text: str, chunk_size: int = 400, overlap: int = 80) -> list:
    """
    Sliding window chunker that respects sentence boundaries.
    Returns list of text chunks with overlap for context continuity.

    Args:
        text: Input text to chunk
        chunk_size: Target token count per chunk
        overlap: Token overlap between consecutive chunks

    Returns:
        List of text chunk strings
    """
    sentences = split_into_sentences(text)
    chunks = []
    current = []
    current_tokens = 0

    for sentence in sentences:
        t = count_tokens(sentence)

        # If adding this sentence exceeds chunk_size and we have content, save chunk
        if current_tokens + t > chunk_size and current:
            chunks.append(" ".join(current))

            # Keep overlap: roll back sentences until we have ~overlap tokens
            overlap_tokens = 0
            overlap_buf = []
            for s in reversed(current):
                st = count_tokens(s)
                if overlap_tokens + st > overlap:
                    break
                overlap_tokens += st
                overlap_buf.insert(0, s)

            current = overlap_buf
            current_tokens = overlap_tokens

        current.append(sentence)
        current_tokens += t

    # Don't forget the last chunk
    if current:
        chunks.append(" ".join(current))

    return chunks


def truncate_text(text: str, max_chars: int = 120) -> str:
    """Truncate text to max_chars, adding ellipsis if truncated."""
    if len(text) <= max_chars:
        return text
    return text[:max_chars] + "…"
