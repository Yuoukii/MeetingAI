
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from openai import APIError, APITimeoutError, RateLimitError
from dotenv import load_dotenv
from app.schemas import AnalyzeRequest, AnalyzeResponse
from app.services.ai_service import AIService

load_dotenv()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="MeetingAI API",
    description="API для анализа расшифровок встреч",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://meeting-ai-two-tau.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "MeetingAI API"}


@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_meeting(request: AnalyzeRequest):
    try:
        ai_service = AIService()
        result = await ai_service.analyze(request.transcript)

        return AnalyzeResponse(
            summary=result.summary,
            tasks=result.tasks,
        )

    except RateLimitError:
        logger.warning("OpenAI API rate limit exceeded")
        raise HTTPException(
            status_code=429,
            detail="Сервис временно перегружен. Попробуйте позже.",
        )

    except APITimeoutError:
        logger.warning("OpenAI API timeout")
        raise HTTPException(
            status_code=504,
            detail="Превышено время ожидания ответа AI.",
        )

    except APIError:
        logger.exception("OpenAI API error")
        raise HTTPException(
            status_code=502,
            detail="Не удалось получить ответ от AI. Попробуйте позже.",
        )

    except RuntimeError:
        logger.exception("AI configuration or response error")
        raise HTTPException(
            status_code=503,
            detail="AI-сервис временно недоступен.",
        )

    except Exception:
        logger.exception("Unexpected analysis error")
        raise HTTPException(
            status_code=500,
            detail="Произошла внутренняя ошибка. Попробуйте ещё раз.",
        )
