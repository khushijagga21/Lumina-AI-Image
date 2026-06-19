import asyncio
import hashlib
import io
import urllib.parse
import uuid
from typing import Any, Dict, List, Optional

import httpx
from PIL import Image, ImageDraw

from app.core.config import get_settings

ASPECT_SIZES = {
    "1:1": (1024, 1024),
    "4:3": (1024, 768),
    "16:9": (1024, 576),
    "9:16": (576, 1024),
}

GEMINI_IMAGE_MODELS = (
    "gemini-2.5-flash-image",
    "gemini-3.1-flash-image-preview",
    "gemini-3-pro-image-preview",
)


def get_active_image_provider() -> str:
    s = get_settings()
    if s.gemini_api_key:
        return "gemini"
    if s.openai_api_key:
        return "openai"
    if s.ai_inference_url:
        return "inference"
    return "placeholder"


def supports_reference_images(provider: str) -> bool:
    return provider in ("gemini", "inference")


def _enhance_prompt(prompt: str, style: str, has_reference: bool) -> str:
    style_hints = {
        "dslr": "DSLR photograph, sharp focus, natural lighting, high detail",
        "portrait": "professional portrait photography, shallow depth of field, bokeh",
        "cinematic": "cinematic still, dramatic lighting, film grain, moody atmosphere",
    }
    hint = style_hints.get(style, style_hints["dslr"])
    if has_reference:
        identity = (
            "Using the attached reference photo(s), create a new image that follows the request. "
            "Preserve the subject's identity, likeness, and key visual details from the reference. "
        )
    else:
        identity = ""
    return f"{identity}{prompt}. {hint}, photorealistic, high quality."


def _bytes_from_pil(img: Image.Image, fmt: str = "PNG") -> bytes:
    buf = io.BytesIO()
    img.save(buf, format=fmt, optimize=True)
    return buf.getvalue()


def _is_quota_or_billing_error(exc: Exception) -> bool:
    text = str(exc).lower()
    return any(
        token in text
        for token in (
            "429",
            "resource_exhausted",
            "quota",
            "billing",
            "paid plans",
            "limit: 0",
        )
    )


def _format_provider_error(exc: Exception) -> str:
    text = str(exc)
    if _is_quota_or_billing_error(exc):
        return (
            "Gemini image quota is unavailable on your Google account (free tier limit is 0 for image models). "
            "Enable billing at https://aistudio.google.com → Billing, or Lumina will use the dev fallback provider."
        )
    return text[:300]


def _extract_gemini_image(response) -> bytes:
    parts = getattr(response, "parts", None)
    if parts is None and getattr(response, "candidates", None):
        parts = response.candidates[0].content.parts

    if not parts:
        raise RuntimeError("Gemini returned no content")

    for part in parts:
        inline = getattr(part, "inline_data", None)
        if inline is not None and getattr(inline, "data", None):
            if hasattr(part, "as_image"):
                return _bytes_from_pil(part.as_image())
            return inline.data

        if hasattr(part, "as_image"):
            try:
                img = part.as_image()
                if img is not None:
                    return _bytes_from_pil(img)
            except Exception:
                continue

    raise RuntimeError("Gemini returned no image. Try a different prompt or check your API quota.")


def _generate_gemini_sync(
    prompt: str,
    aspect_ratio: str,
    reference_images: List[bytes],
    api_key: str,
    preferred_model: str,
) -> bytes:
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    models = [preferred_model] + [m for m in GEMINI_IMAGE_MODELS if m != preferred_model]
    last_error: Optional[Exception] = None

    for model in models:
        try:
            if reference_images:
                pil_images = [
                    Image.open(io.BytesIO(raw)).convert("RGB") for raw in reference_images[:3]
                ]
                response = client.models.generate_content(
                    model=model,
                    contents=[prompt, *pil_images],
                    config=types.GenerateContentConfig(response_modalities=["IMAGE"]),
                )
            else:
                response = client.models.generate_content(
                    model=model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_modalities=["IMAGE"],
                        image_config=types.ImageConfig(aspect_ratio=aspect_ratio),
                    ),
                )
            return _extract_gemini_image(response)
        except Exception as exc:
            last_error = exc
            if not _is_quota_or_billing_error(exc):
                raise
            continue

    if last_error:
        raise last_error
    raise RuntimeError("Gemini image generation failed")


async def _generate_gemini(
    prompt: str,
    aspect_ratio: str,
    reference_images: List[bytes],
) -> bytes:
    s = get_settings()
    return await asyncio.to_thread(
        _generate_gemini_sync,
        prompt,
        aspect_ratio,
        reference_images,
        s.gemini_api_key,
        s.gemini_image_model,
    )


async def _generate_pollinations(prompt: str, aspect_ratio: str) -> bytes:
    width, height = ASPECT_SIZES.get(aspect_ratio, (1024, 768))
    url = (
        "https://image.pollinations.ai/prompt/"
        f"{urllib.parse.quote(prompt[:800])}?width={width}&height={height}&nologo=true"
    )
    async with httpx.AsyncClient(timeout=120.0, follow_redirects=True) as client:
        response = await client.get(url)
        response.raise_for_status()
        if "image" not in response.headers.get("content-type", ""):
            raise RuntimeError("Dev fallback returned no image")
        return response.content


async def _generate_openai(prompt: str, aspect_ratio: str) -> bytes:
    import base64

    import openai

    s = get_settings()
    client = openai.AsyncOpenAI(api_key=s.openai_api_key)
    size_map = {"1:1": "1024x1024", "16:9": "1792x1024", "9:16": "1024x1792", "4:3": "1024x1024"}
    response = await client.images.generate(
        model=s.openai_image_model,
        prompt=prompt[:4000],
        size=size_map.get(aspect_ratio, "1024x1024"),
        quality="hd",
        n=1,
        response_format="b64_json",
    )
    return base64.b64decode(response.data[0].b64_json)


async def _generate_external(
    prompt: str,
    reference_images: List[bytes],
    settings_dict: Dict[str, Any],
) -> bytes:
    s = get_settings()
    payload = {
        "prompt": prompt,
        "identity_strength": settings_dict.get("identity_strength", 85),
        "style": settings_dict.get("style", "dslr"),
        "aspect_ratio": settings_dict.get("aspect_ratio", "4:3"),
        "reference_images": [img.hex() for img in reference_images] if reference_images else [],
    }
    headers = {}
    if s.ai_inference_api_key:
        headers["Authorization"] = f"Bearer {s.ai_inference_api_key}"

    async with httpx.AsyncClient(timeout=300.0) as client:
        response = await client.post(
            f"{s.ai_inference_url.rstrip('/')}/generate",
            json=payload,
            headers=headers,
        )
        response.raise_for_status()
        content_type = response.headers.get("content-type", "")
        if "image" in content_type:
            return response.content
        data = response.json()
        if "image_url" in data:
            img_resp = await client.get(data["image_url"])
            img_resp.raise_for_status()
            return img_resp.content
        if "image_base64" in data:
            import base64

            return base64.b64decode(data["image_base64"])
        raise RuntimeError("Inference API returned no image")


def _generate_placeholder(
    prompt: str,
    aspect_ratio: str,
    reference_images: List[bytes],
    generation_seed: Optional[str] = None,
) -> bytes:
    width, height = ASPECT_SIZES.get(aspect_ratio, (1024, 768))
    seed_src = generation_seed or prompt
    seed = int(hashlib.md5(seed_src.encode()).hexdigest()[:8], 16)
    r = (seed % 80) + 40
    g = ((seed >> 8) % 80) + 60
    b = ((seed >> 16) % 80) + 100

    img = Image.new("RGB", (width, height), (r, g, b))
    draw = ImageDraw.Draw(img)

    banner = "Demo mode — add GEMINI_API_KEY and restart backend for real AI images"
    draw.rectangle([(0, height // 2 - 48), (width, height // 2 + 48)], fill=(20, 20, 30))
    draw.text((32, height // 2 - 36), "Lumina Demo Preview", fill=(255, 255, 255))
    draw.text((32, height // 2 - 8), banner[:72], fill=(200, 200, 220))
    draw.text((32, height // 2 + 16), banner[72 : 144], fill=(200, 200, 220))

    if reference_images:
        try:
            ref = Image.open(io.BytesIO(reference_images[0])).convert("RGB")
            ref.thumbnail((width // 2, height // 2))
            img.paste(ref, (width // 2 - ref.width // 2, height // 4 - ref.height // 8))
        except Exception:
            pass

    snippet = prompt[:90] + ("..." if len(prompt) > 90 else "")
    draw.text((32, height - 56), snippet, fill=(220, 220, 240))

    return _bytes_from_pil(img)


async def generate_image(
    prompt: str,
    settings_dict: Dict[str, Any],
    reference_images: Optional[List[bytes]] = None,
    generation_id: Optional[uuid.UUID] = None,
) -> tuple[bytes, str]:
    """
    Generate an image. Returns (image_bytes, provider_name).
    Priority: Gemini → dev fallback (Pollinations) → OpenAI → inference → placeholder.
    """
    s = get_settings()
    refs = reference_images or []
    style = settings_dict.get("style", "dslr")
    aspect = settings_dict.get("aspect_ratio", "4:3")
    enhanced = _enhance_prompt(prompt, style, len(refs) > 0)

    if s.gemini_api_key:
        try:
            data = await _generate_gemini(enhanced, aspect, refs)
            return data, "gemini"
        except Exception as exc:
            if s.image_dev_fallback and not s.is_production:
                data = await _generate_pollinations(enhanced, aspect)
                return data, "pollinations"
            raise RuntimeError(_format_provider_error(exc)) from exc

    if s.openai_api_key:
        data = await _generate_openai(enhanced, aspect)
        return data, "openai"

    if s.ai_inference_url:
        data = await _generate_external(enhanced, refs, settings_dict)
        return data, "inference"

    seed = str(generation_id) if generation_id else None
    data = _generate_placeholder(prompt, aspect, refs, generation_seed=seed)
    return data, "placeholder"
