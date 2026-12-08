# ResolveAI - Smart Support Copilot

An AI-powered customer support platform that helps manage support tickets, analyze customer issues, generate intelligent replies, and retrieve answers from PDF knowledge documents.

## Live Demo

https://resolveai-1-6mol.onrender.com

## Features

- User Registration and JWT Authentication
- Smart Ticket Management (Create, Edit, Delete)
- Interactive Dashboard and Statistics
- AI Ticket Analyzer
- AI-Powered Reply Generator
- PDF Knowledge Base
- Retrieval-Augmented Generation (RAG)
- AI Assistant Chat
- Chat History
- PostgreSQL Database

## Tech Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API |
| SQLAlchemy | Database ORM |
| PostgreSQL | Cloud database |
| Google Gemini API | AI integration |
| ChromaDB | Vector database |
| HTML, CSS, JavaScript | Frontend |
| Render | Cloud deployment |
| Git and GitHub | Version control |

## Screenshots

Screenshots will be added soon.

## Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/Abhi9130/ResolveAI.git
cd ResolveAI
python -m venv .venv

.\.venv\Scripts\Activate.ps1
.\.venv\Scripts\Activate.ps1
pip install -r requirements.t
pip install -r requirements.txt
GEMINI_API_KEY=your_gemini_api_key
SECRET_KEY=your_secret_key
DATABASE_URL=sqlite:///./resolveai.db
uvicorn app.main:app --app-dir backend --reload

## Developer

**Abhishek Somase**

BCA Graduate | Aspiring AI Developer

GitHub: [Abhi9130](https://github.com/Abhi9130)
