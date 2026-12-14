from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.db.database import get_db
from app.models.category import Category
from app.models.product import Product
from app.models.user import User
from app.schemas.product import ProductCreate, ProductOut, ProductUpdate


router = APIRouter(prefix="/products", tags=["Admin Products"])


@router.get("/categories")
def list_product_categories(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    categories = db.query(Category).order_by(Category.name).all()
    return [
        {
            "id": category.id,
            "name": category.name,
            "parent_id": category.parent_id,
            "image_url": category.image_url,
        }
        for category in categories
    ]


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
    category = db.query(Category).filter(Category.id == data.category_id).first()
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found")

    existing_product = db.query(Product).filter(Product.sku == data.sku).first()
    if existing_product:
        raise HTTPException(status_code=409, detail="Product SKU already exists")

    new_product = Product(**data.model_dump())
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    return new_product


@router.put("/update_product/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int,
    data: ProductUpdate,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found.")

    category = db.query(Category).filter(Category.id == data.category_id).first()
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found.")

    existing_product = db.query(Product).filter(
        Product.sku == data.sku,
        Product.id != product_id,
    ).first()
    if existing_product:
        raise HTTPException(status_code=409, detail="Product SKU already exists.")

    for key, value in data.model_dump().items():
        setattr(product, key, value)

    db.commit()
    db.refresh(product)
    return product


@router.delete("/delete_product/{product_id}")
def delete_product(
    product_id: int,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found.")

    db.delete(product)
    db.commit()
    return {"message": "Product deleted successfully."}
