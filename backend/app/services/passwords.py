"""Refuses passwords that are known from public data leaks (Have I Been Pwned, free, no key).

Only the first 5 characters of the SHA-1 hash leave the server. The password, the full hash,
the name and the email are never sent. If the service does not answer, the password is allowed.
"""
import hashlib
import logging

import httpx
from fastapi import HTTPException

log = logging.getLogger(__name__)
URL = "https://api.pwnedpasswords.com/range/"


def is_leaked(password: str) -> bool:
    digest = hashlib.sha1(password.encode(), usedforsecurity=False).hexdigest().upper()
    try:
        resp = httpx.get(URL + digest[:5], timeout=3, headers={"Add-Padding": "true"})
        resp.raise_for_status()
    except httpx.HTTPError:
        log.warning("leaked password check unavailable")
        return False
    for line in resp.text.splitlines():
        suffix, _, count = line.partition(":")
        if suffix == digest[5:]:
            return count.strip() != "0"  # padding rows have count 0
    return False


def refuse_leaked(password: str) -> None:
    if is_leaked(password):
        raise HTTPException(400, "This password was found in a public data leak. Please choose a different one.")
