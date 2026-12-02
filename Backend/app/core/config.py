import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite:///./studypilot.db"
    )


settings = Settings()