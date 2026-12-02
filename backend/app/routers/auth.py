
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.schemas.user import UserLogin
from app.models.user import User
from app.db.database import get_db


router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login")
def login(data: UserLogin, db: Session = Depends(get_db)):

    # Step 1: Email thi user search karvo
    user = db.query(User).filter(
        User.email == data.email
    ).first()

    # Step 2: User na male to error
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Step 3: Simple password comparison
    if user.password != data.password:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Step 4: Account active che ke nahi check karvu
    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    # Step 5: Login successful
    return {
        "message": "Login successful",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }
