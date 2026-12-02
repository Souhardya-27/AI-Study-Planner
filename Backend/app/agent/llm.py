from langchain_openai import ChatOpenAI
from langchain_google_genai import ChatGoogleGenerativeAI
from app.core.config import settings

if not settings.GEMINI_API_KEY:
    raise RuntimeError(
        "GEMINI_API_KEY is missing."
        "Add it to the .env file."
    )

llm = ChatGoogleGenerativeAI(
    model=settings.GEMINI_MODEL,
    api_key=settings.GEMINI_API_KEY,
    # temperature=0,
)