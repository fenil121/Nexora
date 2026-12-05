from pwdlib import PasswordHash
from datetime import datetime, timedelta, timezone
import hashlib
import jwt
import secrets
from app.core.config import settings

# Password hashing mate recommended secure algorithm setup kare che
password_hash = PasswordHash.recommended()


# Original password ne hashed password ma convert kare che
def hash_password(password: str) -> str:
    return password_hash.hash(password)


# Original password ane database na hashed password ne verify kare che
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return password_hash.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({"exp": expire})

    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )

    return encoded_jwt


def create_refresh_token() -> str:
    return secrets.token_urlsafe(64)


def hash_refresh_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()