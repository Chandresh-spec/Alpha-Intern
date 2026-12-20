"""URL and input validation utilities."""

import ipaddress
import re
from urllib.parse import parse_qs, urlparse

from django.core.exceptions import ValidationError

ALLOWED_URL_SCHEMES = {"http", "https"}
YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")


def validate_safe_external_url(value: str) -> str:
    """Reject unsafe URL schemes (javascript:, data:, file:, etc.) and private-IP SSRF targets."""
    if not value:
        return value
    parsed = urlparse(value.strip())
    scheme = (parsed.scheme or "").lower()
    if scheme not in ALLOWED_URL_SCHEMES or not parsed.netloc:
        raise ValidationError("URL must use http:// or https:// with a valid host.")

    hostname = (parsed.hostname or "").lower()
    if not hostname:
        raise ValidationError("Invalid URL hostname.")

    # Reject raw private/link-local/loopback IP literals
    try:
        ip_obj = ipaddress.ip_address(hostname)
        if ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local or ip_obj.is_reserved:
            raise ValidationError("Internal or private network URLs are not permitted.")
    except ValueError:
        if hostname in {"localhost", "metadata.google.internal"}:
            raise ValidationError("Local or metadata hostnames are not permitted.") from None

    return value.strip()


def extract_youtube_video_id(url: str) -> str | None:
    """Safely extract 11-char YouTube video ID from validated youtube.com/youtu.be URLs."""
    if not url:
        return None
    parsed = urlparse(url.strip())
    if parsed.scheme.lower() not in ALLOWED_URL_SCHEMES:
        return None
    host = (parsed.hostname or "").lower()
    video_id = None
    if host in {"youtu.be", "www.youtu.be"}:
        video_id = parsed.path.lstrip("/").split("/")[0]
    elif host in {"youtube.com", "www.youtube.com", "m.youtube.com"}:
        if parsed.path == "/watch":
            video_id = parse_qs(parsed.query).get("v", [None])[0]
        elif parsed.path.startswith("/embed/") or parsed.path.startswith("/shorts/"):
            parts = [p for p in parsed.path.split("/") if p]
            if len(parts) >= 2:
                video_id = parts[1]
    if video_id and YOUTUBE_ID_RE.match(video_id):
        return video_id
    return None
