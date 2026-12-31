from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException, Header
from pydantic import BaseModel, Field
from app.core.config import get_settings
from app.rag.workflow import ask
from app.rag.vectorstore import add_documents
from app.services.ingestion import load_file, chunk_documents, SUPPORTED
from app.services.audit import write_audit
import logging
import secrets
import tempfile

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api")
settings = get_settings()

# class ChatRequest(BaseModel):
#   question = str = Field(min_length=2, max_length=3000)
class ChatRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=3000)


@router.get("/health")
def health():
  return {"status": "ok", "service": settings.app_name}



@router.post("/chat")
def chat(payload: ChatRequest):
  try:
    result = ask(payload.question)
    write_audit(payload.question, result["source_used"], result.get("trace", []))

    return {
      "answer": result["answer"],
      "source_used": result["source_used"],
      "trace": result.get("trace", []),
      "citations": result.get("citations", []),
      "rewritten_query": result.get("current_query", payload.question),
    }

  except Exception as exc:
    raise HTTPException(status_code = 500, detail=str(exc)) from exc



# @router.post("/ingest")
# async def ingest(file: UploadFile = File(...), x_admin_key: str = Header(default="")):
#     if x_admin_key != settings.admin_api_key:
#       raise HTTPException(status_code=401, detail="Invalid admin key")
    
#     suffix = Path(file.filename or "").suffix.lower()
#     if suffix not in SUPPORTED:
#         raise HTTPException(status_code=400, detail=f"Supported: {', '.join(sorted(SUPPORTED))}")
    
#     upload_dir = Path(settings.upload_dir)
#     upload_dir.mkdir(parents=True, exist_ok=True)
#     dest = upload_dir / Path(file.filename).name
#     dest.write_bytes(await file.read())
#     docs = load_file(dest)
#     chunks = chunk_documents(docs)
#     ids = add_documents(chunks)

#     return {"message": "Document indexed", "file": dest.name, "chunks": len(chunks), "ids_created": len(ids)}


@router.post("/ingest")
async def ingest_document(
    file: UploadFile = File(...),
    x_admin_api_key: str = Header(..., alias="X-Admin-API-Key")
):
    settings = get_settings()

    # Step 1: Validate admin API key
    if not settings.admin_api_key:
        raise HTTPException(
            status_code=500,
            detail="Admin API key is not configured"
        )

    if not secrets.compare_digest(
        x_admin_api_key,
        settings.admin_api_key
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid admin API key"
        )

    # Step 2: Validate uploaded file
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="No file selected"
        )

    filename = Path(file.filename).name
    extension = Path(filename).suffix.lower()

    if extension not in SUPPORTED:
        raise HTTPException(
            status_code=400,
            detail="Unsupported document format"
        )

    try:
        # Step 3: Read file
        content = await file.read()

        if not content:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty"
            )

        if len(content) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Maximum file size is 10 MB"
            )

        # Step 4: Process document
        with tempfile.TemporaryDirectory() as temp_dir:

            temp_path = Path(temp_dir) / f"document{extension}"
            temp_path.write_bytes(content)

            documents = load_file(temp_path)

            if not documents:
                raise HTTPException(
                    status_code=400,
                    detail="No readable content found"
                )

            # Preserve original filename in metadata
            for document in documents:
                document.metadata["source"] = filename

            chunks = chunk_documents(documents)

            if not chunks:
                raise HTTPException(
                    status_code=400,
                    detail="Document produced no chunks"
                )

            # Step 5: Store in existing Pinecone vector store
            add_documents(chunks)

        return {
            "success": True,
            "message": "Company document added successfully",
            "filename": filename,
            "document_count": len(documents),
            "chunk_count": len(chunks)
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Company document ingestion failed")

        raise HTTPException(
            status_code=500,
            detail="Document processing failed. Check backend logs."
        )

    finally:
        await file.close()
