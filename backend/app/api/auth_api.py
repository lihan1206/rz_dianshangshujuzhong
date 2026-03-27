from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_login_user
from app.schemas.auth_schema import LoginBody, TokenPayload, UserBrief
from app.services.auth_svc import issue_token, login_user

router = APIRouter()


@router.post("/login", response_model=TokenPayload)
def login(body: LoginBody, db: Session = Depends(get_db)):
    signed_in = login_user(db, body.username, body.password)
    if not signed_in:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="账号或密码不正确")
    return issue_token(signed_in)


@router.get("/me", response_model=UserBrief)
def read_me(me=Depends(get_login_user)):
    return me

