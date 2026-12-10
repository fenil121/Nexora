import re

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.db.database import get_db
from app.models.category import Category
from app.models.product import Product
from app.models.user import User
from app.schemas.category import CategoryCreate, CategoryOut, CategoryUpdate


router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("/", response_model=list[CategoryOut])
def list_storefront_categories(db: Session = Depends(get_db)):
    categories = db.query(Category).all()
    return sorted(
        categories,
        key=lambda category: (
            category.parent_id is not None,
            category.parent_id or category.id,
            category.name.casefold(),
        ),
    )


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
        image_url=data.image_url,
    )
    db.add(category)

    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(status_code=409, detail="Category already exists.") from error

    db.refresh(category)
    return category


@router.put("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    data: CategoryUpdate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    category = db.query(Category).filter(Category.id == category_id).first()
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found.")

    slug = create_category_slug(data.name)
    if not slug:
        raise HTTPException(
            status_code=422,
            detail="Category name must include letters or numbers.",
        )


    duplicate = db.query(Category).filter(
        Category.slug == slug,
        Category.id != category_id,
    ).first()
    if duplicate is not None:
        raise HTTPException(status_code=409, detail="Category already exists.")

    category.name = data.name
    category.slug = slug
    category.image_url = data.image_url

    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(status_code=409, detail="Category already exists.") from error

    db.refresh(category)
    return category


@router.delete("/{category_id}")
def delete_category(
    category_id: int,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    category = db.query(Category).filter(Category.id == category_id).first()
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found.")

    has_subcategories = db.query(Category.id).filter(
        Category.parent_id == category_id,
    ).first()
    if has_subcategories is not None:
        raise HTTPException(
            status_code=409,
            detail="Delete this category's subcategories before deleting it.",
        )

    has_products = db.query(Product.id).filter(
        Product.category_id == category_id,
    ).first()
    if has_products is not None:
        raise HTTPException(
            status_code=409,
            detail="Move or delete this category's products before deleting it.",
        )

    db.delete(category)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This category is still in use and cannot be deleted.",
        ) from error

    return {"message": "Category deleted successfully."}
