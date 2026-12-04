from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.schemas.user import (UserLogin,UserRegister,)

from app.models.user import User
from app.db.database import get_db

from app.core.security import hash_password,verify_password
from app.core.security import create_access_token

from app.core.dependencies import get_current_user


router = APIRouter(prefix="/auth", tags=["Auth"])


# ---------------- REGISTER API ----------------

@router.post("/register")
def register(data: UserRegister, db: Session = Depends(get_db)):

    # Check email already exists
    existing_user = db.query(User).filter(
        User.email == data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    # Create new user
    new_user = User(
        name=data.name,
        email=data.email,
        password=hash_password(data.password)
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "Registration successful",
        "user": new_user
    }


# ---------------- LOGIN API ----------------

@router.post("/login")
def login(data: UserLogin, db: Session = Depends(get_db)):

    # Search user by email
    user = db.query(User).filter(
        User.email == data.email
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Check password
    if not verify_password(data.password, user.password):
        raise HTTPException(
            status_code=401,
            detail="Invalid password"
        )

    access_token = create_access_token({
        "sub": str(user.id),
        "role": user.role
        
    })
    
    return {
    "access_token": access_token,
    "token_type": "bearer",
    "user": user
}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role" :current_user.role
    }   