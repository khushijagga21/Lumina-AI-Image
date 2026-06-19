from typing import Any, Dict, Optional, Tuple

import httpx

from app.core.config import get_settings


async def fetch_clerk_user(clerk_id: str) -> Dict[str, Any]:
    settings = get_settings()
    if not settings.clerk_secret_key:
        return {}

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"https://api.clerk.com/v1/users/{clerk_id}",
            headers={"Authorization": f"Bearer {settings.clerk_secret_key}"},
            timeout=10.0,
        )
        if response.status_code != 200:
            return {}
        return response.json()


def profile_from_clerk_user(data: Dict[str, Any]) -> Tuple[Optional[str], Optional[str], Optional[str]]:
    if not data:
        return None, None, None

    emails = data.get("email_addresses", [])
    primary_id = data.get("primary_email_address_id")
    email = None
    for entry in emails:
        if entry.get("id") == primary_id:
            email = entry.get("email_address")
            break
    if not email and emails:
        email = emails[0].get("email_address")

    first = data.get("first_name") or ""
    last = data.get("last_name") or ""
    display_name = f"{first} {last}".strip() or None
    avatar_url = data.get("image_url")
    return email, display_name, avatar_url


def email_from_jwt_claims(claims: Dict[str, Any]) -> Optional[str]:
    email = claims.get("email") or claims.get("primary_email_address")
    if isinstance(email, str) and email:
        return email

    addresses = claims.get("email_addresses")
    if isinstance(addresses, list) and addresses:
        first = addresses[0]
        if isinstance(first, dict):
            return first.get("email_address")
        if isinstance(first, str):
            return first
    return None


def resolve_clerk_profile(
    clerk_id: str,
    claims: Dict[str, Any],
    clerk_user: Optional[Dict[str, Any]] = None,
    body_email: Optional[str] = None,
    body_display_name: Optional[str] = None,
    body_avatar_url: Optional[str] = None,
) -> Tuple[str, Optional[str], Optional[str]]:
    email = email_from_jwt_claims(claims) or body_email
    display_name = claims.get("name") or body_display_name
    avatar_url = claims.get("picture") or body_avatar_url

    if clerk_user:
        fetched_email, fetched_name, fetched_avatar = profile_from_clerk_user(clerk_user)
        email = email or fetched_email
        display_name = display_name or fetched_name
        avatar_url = avatar_url or fetched_avatar

    if not email:
        email = f"{clerk_id}@clerk.local"

    return email, display_name, avatar_url
