from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.database.models import User
from app.routers.auth import get_current_user
from app.services.ai_service import analyze_ticket, generate_reply

router = APIRouter()


class AnalyzeRequest(BaseModel):
    description: str = Field(min_length=5, max_length=10000)


class ReplyRequest(BaseModel):
    message: str = Field(min_length=2, max_length=10000)
    tone: str = "Professional"


@router.post("/analyze")
def analyze(
    data: AnalyzeRequest,
    user: User = Depends(get_current_user)
):
    try:
        result = analyze_ticket(data.description)
        return {"success": True, "analysis": result}
    except ValueError as error:
        raise HTTPException(status_code=503, detail=str(error))
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="AI analysis failed. Check your Gemini API key and try again."
        )


@router.post("/generate-reply")
def reply(
    data: ReplyRequest,
    user: User = Depends(get_current_user)
):
    try:
        result = generate_reply(data.message, data.tone)
        return {"success": True, "reply": result}
    except ValueError as error:
        raise HTTPException(status_code=503, detail=str(error))
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Reply generation failed. Check your Gemini API key and try again."
        )
