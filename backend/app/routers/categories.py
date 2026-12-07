import re

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.db.database import get_db
from app.models.category import Category
from app.models.user import User
from app.schemas.category import CategoryCreate, CategoryOut


router = APIRouter(prefix="/categories", tags=["Categories"])


def create_category_slug(name: str) -> str:
    return re.sub(r"[^\w]+", "-", name.lower(), flags=re.UNICODE).strip("-")


@router.post("/add_category", response_model=CategoryOut, status_code=201)
def add_category(
    data: CategoryCreate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    slug = create_category_slug(data.name)
    if not slug:
        raise HTTPException(
            status_code=422,
            detail="Category name must include letters or numbers.",
        )

    if db.query(Category).filter(Category.slug == slug).first():
        raise HTTPException(status_code=409, detail="Category already exists.")

    if data.parent_id is not None:
        parent = db.query(Category).filter(Category.id == data.parent_id).first()
        if parent is None:
            raise HTTPException(status_code=404, detail="Parent category not found.")

    category = Category(
        name=data.name,
        slug=slug,
        parent_id=data.parent_id,
    )
    db.add(category)

    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(status_code=409, detail="Category already exists.") from error

    db.refresh(category)
    return category
