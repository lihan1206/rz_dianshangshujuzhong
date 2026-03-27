from app.core.security import make_token, verify_pwd
from app.models.user_model import UserRow


def login_user(db, username: str, password: str):
    row = db.query(UserRow).filter(UserRow.username == username).first()
    if not row or not verify_pwd(password, row.password_hash):
        return None
    return row


def issue_token(user: UserRow):
    return {
        "access_token": make_token(user.id),
        "token_type": "bearer",
        "user": user,
    }

