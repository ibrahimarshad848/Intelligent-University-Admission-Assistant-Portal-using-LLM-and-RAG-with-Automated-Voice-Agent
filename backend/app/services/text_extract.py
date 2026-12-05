"""Pull plain text out of PDF, Word, text files and web pages."""
import io

import httpx
from bs4 import BeautifulSoup
from docx import Document
from pypdf import PdfReader

PDF = "application/pdf"
DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def extract_from_file(data: bytes, filename: str, content_type: str | None) -> list[tuple[str, dict]]:
    """Returns a list of (text, metadata) pieces, e.g. one per PDF page."""
    name = filename.lower()
    if content_type == PDF or name.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(data))
        return [(page.extract_text() or "", {"page": i + 1}) for i, page in enumerate(reader.pages)]
    if content_type == DOCX or name.endswith(".docx"):
        doc = Document(io.BytesIO(data))
        return [("\n".join(p.text for p in doc.paragraphs), {})]
    return [(data.decode("utf-8", errors="ignore"), {})]


def extract_from_url(url: str) -> list[tuple[str, dict]]:
    resp = httpx.get(url, timeout=30, follow_redirects=True, headers={"User-Agent": "AdmissionAssistantBot/1.0"})
    resp.raise_for_status()
    if "pdf" in resp.headers.get("content-type", ""):
        return extract_from_file(resp.content, "page.pdf", PDF)
    soup = BeautifulSoup(resp.text, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header", "noscript"]):
        tag.decompose()
    text = "\n".join(line.strip() for line in soup.get_text("\n").splitlines() if line.strip())
    return [(text, {"url": url})]
