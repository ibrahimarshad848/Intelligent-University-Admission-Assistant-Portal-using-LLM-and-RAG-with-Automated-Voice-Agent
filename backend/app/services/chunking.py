"""Split long text into small overlapping pieces (about one or two paragraphs each)."""
import re


def chunk_text(text: str, max_chars: int = 1200, overlap: int = 200) -> list[str]:
    text = re.sub(r"[ \t]+", " ", text or "").strip()
    if not text:
        return []
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n|\n", text) if p.strip()]

    chunks: list[str] = []
    current = ""
    for para in paragraphs:
        while len(para) > max_chars:  # very long paragraph: hard split
            cut = para.rfind(" ", 0, max_chars)
            cut = cut if cut > max_chars // 2 else max_chars
            pieces = para[:cut].strip()
            if current:
                chunks.append(current)
                current = ""
            chunks.append(pieces)
            para = para[max(cut - overlap, 0):].strip() if overlap else para[cut:].strip()
        if len(current) + len(para) + 1 <= max_chars:
            current = f"{current}\n{para}" if current else para
        else:
            if current:
                chunks.append(current)
            tail = current[-overlap:] if overlap and current else ""
            current = f"{tail}\n{para}".strip() if tail else para
    if current:
        chunks.append(current)
    return chunks
