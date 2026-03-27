from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.deps import get_admin_user, get_db, get_login_user
from app.schemas.import_schema import ImportJobItem
from app.services.import_svc import handle_upload, list_import_jobs

router = APIRouter()


@router.get("/history", response_model=list[ImportJobItem])
def history(db: Session = Depends(get_db), me=Depends(get_login_user)):
    return list_import_jobs(db, me)


@router.post("/upload", response_model=ImportJobItem)
async def upload_file(
    data_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    me=Depends(get_admin_user),
):
    try:
        return await handle_upload(db, me, data_type, file)
    except ValueError as ex:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ex)) from ex

