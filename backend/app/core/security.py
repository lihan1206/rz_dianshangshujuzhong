from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import app_cfg

pwd_ctx = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


def hash_pwd(raw: str) -> str:
    return pwd_ctx.hash(raw)


def verify_pwd(raw: str, hashed: str) -> bool:
    return pwd_ctx.verify(raw, hashed)


def make_token(user_id: int) -> str:
    expire_at = datetime.now(timezone.utc) + timedelta(minutes=app_cfg.access_token_minutes)
    payload = {"sub": str(user_id), "exp": expire_at}
    return jwt.encode(payload, app_cfg.jwt_secret, algorithm="HS256")


def parse_token(token: str) -> int:
    try:
        data = jwt.decode(token, app_cfg.jwt_secret, algorithms=["HS256"])
        return int(data["sub"])
    except (JWTError, KeyError, ValueError) as ex:
        raise ValueError("无效令牌") from ex
