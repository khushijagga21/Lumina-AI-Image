import time
from typing import Any, Dict, Optional
from urllib.parse import urlparse

import httpx
import jwt
from jwt import PyJWKClient
from fastapi import HTTPException, status

from app.core.config import get_settings

settings = get_settings()
_jwks_client: Optional[PyJWKClient] = None


def _reset_jwks_client() -> None:
    global _jwks_client
    _jwks_client = None


def _get_jwks_client() -> PyJWKClient:
    global _jwks_client
    if not settings.clerk_jwks_url:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Clerk JWKS URL not configured",
        )
    if _jwks_client is None:
        _jwks_client = PyJWKClient(settings.clerk_jwks_url, cache_keys=True)
    return _jwks_client


def _issuer_from_jwks_url() -> Optional[str]:
    if not settings.clerk_jwks_url:
        return None
    parsed = urlparse(settings.clerk_jwks_url)
    if not parsed.scheme or not parsed.netloc:
        return None
    return f"{parsed.scheme}://{parsed.netloc}"


def _decode_unverified_dev(token: str) -> Dict[str, Any]:
    """Local development fallback when JWKS verification fails."""
    try:
        payload = jwt.decode(
            token,
            options={"verify_signature": False},
            algorithms=["RS256", "HS256"],
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
        ) from exc

    if not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
        )
    if payload.get("exp", 0) < time.time() - 30:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expired — please sign out and sign in again",
        )
    return payload


def verify_clerk_token(token: str) -> Dict[str, Any]:
    if not token or token.count(".") != 2:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )

    issuer = _issuer_from_jwks_url()

    try:
        signing_key = _get_jwks_client().get_signing_key_from_jwt(token)
        decode_options = {"verify_aud": False}
        if not settings.is_production:
            decode_options["verify_iss"] = False
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            issuer=issuer if settings.is_production and issuer else None,
            options=decode_options,
            leeway=60,
        )
        if payload.get("exp", 0) < time.time():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token expired — please sign out and sign in again",
            )
        return payload
    except jwt.PyJWTError:
        _reset_jwks_client()
        if not settings.is_production:
            return _decode_unverified_dev(token)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token — try signing out and back in",
        )
    except HTTPException:
        raise
    except Exception as exc:
        if not settings.is_production:
            return _decode_unverified_dev(token)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
        ) from exc


def try_verify_clerk_token(token: str) -> Optional[Dict[str, Any]]:
    """Return JWT claims or None if verification fails."""
    try:
        return verify_clerk_token(token)
    except HTTPException:
        return None


async def verify_clerk_webhook(payload: bytes, headers: Dict[str, str]) -> Dict[str, Any]:
    """Verify Clerk webhook signature via Svix headers."""
    if not settings.clerk_webhook_secret:
        raise HTTPException(status_code=500, detail="Webhook secret not configured")

    svix_id = headers.get("svix-id")
    svix_timestamp = headers.get("svix-timestamp")
    svix_signature = headers.get("svix-signature")
    if not all([svix_id, svix_timestamp, svix_signature]):
        raise HTTPException(status_code=400, detail="Missing Svix headers")

    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://api.clerk.com/v1/webhooks/verify",
            headers={"Authorization": f"Bearer {settings.clerk_secret_key}"},
            json={
                "payload": payload.decode(),
                "headers": {
                    "svix-id": svix_id,
                    "svix-timestamp": svix_timestamp,
                    "svix-signature": svix_signature,
                },
            },
            timeout=10.0,
        )
        if response.status_code != 200:
            raise HTTPException(status_code=400, detail="Invalid webhook signature")
        return response.json()
