from pathlib import Path
from uuid import uuid4

import chromadb
from google import genai
from pypdf import PdfReader
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.core.config import settings

BASE_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = BASE_DIR / "uploads"
CHROMA_DIR = BASE_DIR / "chroma_db"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

client = chromadb.PersistentClient(path=str(CHROMA_DIR))
collection = client.get_or_create_collection(name="resolveai_knowledge")

splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=150
)


def get_embedding(text: str):
    if not settings.GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY is missing.")

    ai_client = genai.Client(api_key=settings.GEMINI_API_KEY)
    result = ai_client.models.embed_content(
        model="gemini-embedding-001",
        contents=text
    )
    return result.embeddings[0].values


def process_pdf(file_path: str, filename: str):
    reader = PdfReader(file_path)
    documents = []

    for page_number, page in enumerate(reader.pages, start=1):
        page_text = page.extract_text() or ""
        if page_text.strip():
            chunks = splitter.split_text(page_text)
            for chunk in chunks:
                documents.append({
                    "text": chunk,
                    "page": page_number
                })

    if not documents:
        raise ValueError("No readable text found in this PDF.")

    ids = [str(uuid4()) for _ in documents]
    texts = [item["text"] for item in documents]
    embeddings = [get_embedding(text) for text in texts]
    metadatas = [
        {"filename": filename, "page": item["page"]}
        for item in documents
    ]

    collection.add(
        ids=ids,
        documents=texts,
        embeddings=embeddings,
        metadatas=metadatas
    )

    return len(documents)


def search_knowledge(question: str, limit: int = 5):
    embedding = get_embedding(question)

    results = collection.query(
        query_embeddings=[embedding],
        n_results=min(limit, max(collection.count(), 1))
    )

    matches = []
    if results["documents"] and results["documents"][0]:
        for text, metadata, distance in zip(
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0]
        ):
            matches.append({
                "text": text,
                "filename": metadata["filename"],
                "page": metadata["page"],
                "distance": distance
            })

    return matches
