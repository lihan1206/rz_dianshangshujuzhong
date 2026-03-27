from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.security import parse_token
from app.db.base import SessionLocal
from app.models.user_model import UserRole, UserRow

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_login_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        user_id = parse_token(token)
    except ValueError as ex:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="登录状态已失效") from ex
    user = db.query(UserRow).filter(UserRow.id == user_id, UserRow.is_active.is_(True)).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="登录状态已失效")
    return user


def get_admin_user(me=Depends(get_login_user)):
    if me.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="当前账号没有操作权限")
    return me


def get_product_editor_user(me=Depends(get_login_user)):
    if me.role not in {UserRole.ADMIN, UserRole.OPERATOR}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="当前账号仅可查看商品台账")
    return me


def get_order_editor_user(me=Depends(get_login_user)):
    if me.role not in {UserRole.ADMIN, UserRole.OPERATOR}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="当前账号仅可查看订单流转")
    return me
