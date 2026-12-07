
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.product import Product
from app.models.category import Category
from app.models.user import User
from app.schemas.product import ProductCreate, ProductOut
from app.core.dependencies import require_admin


router = APIRouter(
    prefix="/products",
    tags=["Products"]
)


@router.get("/categories")
def list_product_categories(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    categories = db.query(Category).order_by(Category.name).all()
    return [{"id": category.id, "name": category.name} for category in categories]


@router.get("/", response_model=list[ProductOut])
def list_products(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.query(Product).order_by(Product.created_at.desc(), Product.id.desc()).all()


@router.post("/add_product", response_model=ProductOut, status_code=201)
def add_product(
    data: ProductCreate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    # Check category exists
    category = db.query(Category).filter(
        Category.id == data.category_id
    ).first()

    if not category:
        raise HTTPException(
            status_code=404,
            detail="Category not found"
        )

    # Check duplicate SKU
    existing_product = db.query(Product).filter(
        Product.sku == data.sku
    ).first()

    if existing_product:
        raise HTTPException(
            status_code=409,
            detail="Product SKU already exists"
        )

    # Create product
    new_product = Product(**data.model_dump())

    db.add(new_product)
    db.commit()
    db.refresh(new_product)

    return new_product
