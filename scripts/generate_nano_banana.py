"""Generate a 16:9 2K image using Gemini Nano Banana 3 (Interactions API).

Requires:
    pip install --upgrade "google-genai>=3.8.0"   # (3.12.0 installed here)
    export GEMINI_API_KEY="<your-paid-tier-key>"

Equivalent CLI command (installed via gemini-api-cli v0.8.0):
    gemini-api image "Generate an image of a nano banana dish in a fancy restaurant" \\
        --aspect-ratio 16:9 --image-size 2K --output nano_banana.png

Note:
    `gemini-nano-banana-3` is paid-tier only. For advanced v1beta features
    (`background="transparent"`, `mime_type="image/png"`, `"8K"`,
    `image_config.task`), keep `api_version="v1beta"`.
"""

from __future__ import annotations

import base64
import os
from pathlib import Path

from google import genai

DEFAULT_PROMPT = "Generate an image of a nano banana dish in a fancy restaurant"
OUTPUT_PATH = Path("nano_banana.png")


def main() -> None:
    if not (os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")):
        raise SystemExit(
            "Missing GEMINI_API_KEY or GOOGLE_API_KEY. "
            "Configure it in the AI Studio Secrets panel or your shell environment."
        )

    client = genai.Client(http_options={"api_version": "v1beta"})
    interaction = client.interactions.create(
        model="gemini-nano-banana-3",
        input=DEFAULT_PROMPT,
        response_format={
            "type": "image",
            "aspect_ratio": "16:9",
            "image_size": "2K",
        },
    )

    if not getattr(interaction, "output_image", None) or not interaction.output_image.data:
        raise RuntimeError("No output_image returned by gemini-nano-banana-3.")

    img_bytes = base64.b64decode(interaction.output_image.data)
    OUTPUT_PATH.write_bytes(img_bytes)
    print(f"Saved {len(img_bytes):,} bytes to {OUTPUT_PATH.resolve()}")


if __name__ == "__main__":
    main()
