from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from app.database.models import User
from app.routers.auth import get_current_user
from app.services.knowledge_service import UPLOAD_DIR, process_pdf

router = APIRouter()


@router.post("/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user)
):
    if not file.filename or Path(file.filename).suffix.lower() != ".pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are allowed.")

    content = await file.read()

    if not content:
        raise HTTPException(status_code=400, detail="The uploaded PDF is empty.")

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF must be 10 MB or smaller.")

    safe_name = f"{uuid4().hex}.pdf"
    file_path = UPLOAD_DIR / safe_name

    try:
        file_path.write_bytes(content)
        chunks = process_pdf(str(file_path), file.filename)
        return {
            "success": True,
            "message": "PDF added to Knowledge Base.",
            "filename": file.filename,
            "chunks_created": chunks
        }
    except ValueError as error:
        file_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=str(error))
    except Exception:
        file_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail="PDF processing failed.")
    finally:
        await file.close()
