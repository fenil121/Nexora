from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.schemas.user import (UserLogin,UserRegister,)

from app.models.user import User
from app.db.database import get_db

from app.core.security import hash_password,verify_password
from app.core.security import create_access_token

from app.core.dependencies import get_current_user,require_admin


router = APIRouter(prefix="/admin", tags=["Admin"])

@router.post("/login")
def admin_login(current_user: User = Depends(require_admin)):
    return {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email,
            "role" :current_user.role
    }