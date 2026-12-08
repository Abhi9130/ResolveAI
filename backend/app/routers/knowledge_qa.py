from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.database.models import User
from app.routers.auth import get_current_user
from app.services.knowledge_service import search_knowledge
from app.services.ai_service import get_client

router = APIRouter()


class KnowledgeQuestion(BaseModel):
    question: str = Field(min_length=3, max_length=3000)


@router.post("/ask")
def ask_knowledge(
    data: KnowledgeQuestion,
    user: User = Depends(get_current_user)
):
    try:
        matches = search_knowledge(data.question)

        if not matches:
            return {
                "success": True,
                "answer": "I could not find this information in the uploaded knowledge base.",
                "sources": []
            }

        context = "\n\n".join(
            f"Source: {item['filename']}, Page: {item['page']}\n{item['text']}"
            for item in matches
        )

        prompt = f"""
You are ResolveAI, an enterprise support knowledge assistant.

Answer the question using ONLY the context below.
If the context does not contain the answer, clearly say:
"I could not find this information in the uploaded knowledge base."
Do not invent facts.

CONTEXT:
{context}

QUESTION:
{data.question}

Give a clear and concise answer.
"""

        response = get_client().models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        sources = [
            {"filename": item["filename"], "page": item["page"]}
            for item in matches
        ]

        unique_sources = {
            (item["filename"], item["page"]): item for item in sources
        }

        return {
            "success": True,
            "answer": response.text.strip(),
            "sources": list(unique_sources.values())
        }

    except ValueError as error:
        raise HTTPException(status_code=503, detail=str(error))
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Knowledge Base request failed. Please try again."
        )
