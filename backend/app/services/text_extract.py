"""Pull plain text out of PDF, Word, text files and web pages."""
import io
import ipaddress
import socket
from urllib.parse import urlparse

import httpx
from fastapi import HTTPException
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


MAX_PAGE_BYTES = 5 * 1024 * 1024


def check_public_url(url: str) -> None:
    """Only public web pages: blocks links to the server's own network (localhost, 10.x, cloud metadata ...)."""
    parts = urlparse(url)
    if parts.scheme not in ("http", "https") or not parts.hostname:
        raise HTTPException(400, "Link must start with http:// or https://")
    try:
        infos = socket.getaddrinfo(parts.hostname, parts.port or (443 if parts.scheme == "https" else 80))
    except OSError:
        raise HTTPException(400, "This website could not be found")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if not ip.is_global:
            raise HTTPException(400, "Only public website links are allowed")


def extract_from_url(url: str) -> list[tuple[str, dict]]:
    check_public_url(url)
    resp = httpx.get(url, timeout=30, follow_redirects=False, headers={"User-Agent": "AdmissionAssistantBot/1.0"})
    hops = 0
    while resp.is_redirect and hops < 5:  # follow redirects, but check every hop
        url = str(resp.next_request.url)
        check_public_url(url)
        resp = httpx.get(url, timeout=30, follow_redirects=False, headers={"User-Agent": "AdmissionAssistantBot/1.0"})
        hops += 1
    resp.raise_for_status()
    if len(resp.content) > MAX_PAGE_BYTES:
        raise ValueError("This page is too big (over 5 MB)")
    if "pdf" in resp.headers.get("content-type", ""):
        return extract_from_file(resp.content, "page.pdf", PDF)
    soup = BeautifulSoup(resp.text, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header", "noscript"]):
        tag.decompose()
    text = "\n".join(line.strip() for line in soup.get_text("\n").splitlines() if line.strip())
    return [(text, {"url": url})]
