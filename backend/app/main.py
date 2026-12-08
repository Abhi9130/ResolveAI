from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database.connection import Base, engine
from app.database import models
from app.routers import auth, tickets, ai, knowledge, knowledge_qa, dashboard, chat_history


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Enterprise AI Customer Support Copilot",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix=f"{settings.API_V1_PREFIX}/auth", tags=["Authentication"])
app.include_router(tickets.router, prefix=f"{settings.API_V1_PREFIX}/tickets", tags=["Tickets"])
app.include_router(ai.router, prefix=f"{settings.API_V1_PREFIX}/ai", tags=["AI Assistant"])
app.include_router(knowledge.router, prefix=f"{settings.API_V1_PREFIX}/knowledge", tags=["Knowledge Base"])
app.include_router(knowledge_qa.router, prefix=f"{settings.API_V1_PREFIX}/knowledge", tags=["Knowledge Base"])
app.include_router(dashboard.router, prefix=f"{settings.API_V1_PREFIX}/dashboard", tags=["Dashboard"])


@app.get("/")
def home():
    return {
        "success": True,
        "message": "ResolveAI API is running!",
        "version": settings.APP_VERSION
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


app.include_router(chat_history.router, prefix=f"{settings.API_V1_PREFIX}/chat-history", tags=["Chat History"])

