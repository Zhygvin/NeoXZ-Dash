"""NEOXZ Enterprise Gemini (google-genai>=3.4.0) Interactions API example.

Configure environment variables before running (never hardcode API keys):
    export GOOGLE_CLOUD_PROJECT="neoxz-core-alpha-v16-pro"
    export GOOGLE_CLOUD_LOCATION="global"
    export GOOGLE_GENAI_USE_ENTERPRISE="True"
    export GEMINI_API_KEY="<your-key>"  # or use Application Default Credentials
"""

import os
from google import genai


def main() -> None:
    use_enterprise = os.environ.get("GOOGLE_GENAI_USE_ENTERPRISE", "True").lower() in {
        "1",
        "true",
        "yes",
    }
    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    project = (
        os.environ.get("GOOGLE_CLOUD_PROJECT")
        or os.environ.get("CLOUDSDK_CORE_PROJECT")
        or "neoxz-core-alpha-v16-pro"
    )
    location = os.environ.get("GOOGLE_CLOUD_LOCATION", "global")

    if use_enterprise:
        if api_key:
            client = genai.Client(enterprise=True, api_key=api_key)
        else:
            client = genai.Client(enterprise=True, project=project, location=location)
    else:
        client = genai.Client(api_key=api_key)

    prompt = "Explain serverless computing in one sentence."
    interaction = client.interactions.create(
        model="gemini-3.8-flash",
        input=prompt,
    )
    print(interaction.output_text)


if __name__ == "__main__":
    main()
