from fastapi import APIRouter

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/health")
def health():
    return {"status": "ok"}
