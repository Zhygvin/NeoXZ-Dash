import json
import os
import sys
from typing import Optional

import google.auth.credentials


def init_sample(
    project: Optional[str] = None,
    location: Optional[str] = None,
    experiment: Optional[str] = None,
    staging_bucket: Optional[str] = None,
    credentials: Optional[google.auth.credentials.Credentials] = None,
    encryption_spec_key_name: Optional[str] = None,
    service_account: Optional[str] = None,
) -> dict:
    import vertexai
    from google.cloud import aiplatform

    vertexai.init(
        project=project,
        location=location,
        experiment=experiment,
        staging_bucket=staging_bucket,
        credentials=credentials,
        encryption_spec_key_name=encryption_spec_key_name,
        service_account=service_account,
    )

    cfg = aiplatform.initializer.global_config
    return {
        "project": cfg.project,
        "location": cfg.location,
        "experimentName": getattr(cfg, "experiment_name", None),
        "stagingBucket": getattr(cfg, "staging_bucket", None),
        "encryptionSpecKeyName": getattr(cfg, "encryption_spec_key_name", None),
        "serviceAccount": getattr(cfg, "service_account", None),
        "credentialsType": type(credentials).__name__ if credentials is not None else "google.auth.default",
        "vertexaiVersion": getattr(aiplatform, "__version__", None),
    }


if __name__ == "__main__":
    raw = os.environ.get("VERTEX_INIT_PARAMS_JSON", "{}")
    params = json.loads(raw)

    creds: Optional[google.auth.credentials.Credentials] = None
    if params.get("credentialsMode") == "anonymous":
        creds = google.auth.credentials.AnonymousCredentials()

    result = init_sample(
        project=params.get("project") or None,
        location=params.get("location") or None,
        experiment=params.get("experiment") or None,
        staging_bucket=params.get("staging_bucket") or None,
        credentials=creds,
        encryption_spec_key_name=params.get("encryption_spec_key_name") or None,
        service_account=params.get("service_account") or None,
    )
    print(json.dumps(result))
    sys.stdout.flush()
