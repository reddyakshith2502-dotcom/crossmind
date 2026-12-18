from __future__ import annotations

import os
import sys
from pathlib import Path

# Ensure backend/app is importable inside Vercel's Python serverless runtime
BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402, F401
