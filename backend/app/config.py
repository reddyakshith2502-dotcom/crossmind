from __future__ import annotations

import os
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEFAULT_SQLITE = "/tmp/crossmind_memory.db" if os.environ.get("VERCEL") else "crossmind_memory.db"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "CROSSMIND AI"
    app_version: str = "1.0.0"

    # Hindsight Persistent Memory configuration (optional live cloud sync)
    hindsight_api_url: str = ""
    hindsight_api_key: str = ""
    hindsight_bank_id: str = "crossmind-velocepay-org"

    # Groq LLM configuration (optional live synthesis)
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"

    # SQLite persistence path (automatically uses /tmp on Vercel serverless runtime)
    sqlite_path: str = _DEFAULT_SQLITE


settings = Settings()
