
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.models.product import Product
from app.schemas.product import ProductOut, ProductPageOut


router = APIRouter(
    prefix="/products",
    tags=["Products"]
)


@router.get("/storefront", response_model=list[ProductOut])
def list_storefront_products(db: Session = Depends(get_db)):
    return (
        db.query(Product)
        .filter(Product.is_active.is_(True))
        .order_by(Product.created_at.desc(), Product.id.desc())
        .all()
    )


@router.get("/storefront/paginated", response_model=ProductPageOut)
def list_paginated_storefront_products(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    sort_by: str = Query(
        default="featured",
        pattern="^(featured|price-low-high|price-high-low|name)$",
    ),
    search: str | None = Query(default=None, max_length=150),
    category_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=400,
            detail="Minimum price cannot be greater than maximum price.",
        )

    query = db.query(Product).filter(Product.is_active.is_(True))

    if min_price is not None:
        query = query.filter(Product.selling_price >= min_price)
    if max_price is not None:
        query = query.filter(Product.selling_price <= max_price)
    if category_id is not None:
        query = query.filter(Product.category_id == category_id)
    if search:
        search_term = f"%{search.strip()}%"
        query = query.filter(
            Product.name.ilike(search_term)
            | Product.brand.ilike(search_term)
            | Product.sku.ilike(search_term)
        )

    total = query.count()
    if sort_by == "price-low-high":
        query = query.order_by(Product.selling_price.asc(), Product.id.asc())
    elif sort_by == "price-high-low":
        query = query.order_by(Product.selling_price.desc(), Product.id.desc())
    elif sort_by == "name":
        query = query.order_by(Product.name.asc(), Product.id.asc())
    else:
        query = query.order_by(Product.is_featured.desc(), Product.id.desc())

    items = query.offset((page - 1) * limit).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit,
    }


@router.get("/search", response_model=list[ProductOut])
def search_storefront_products(
    search: str = Query(..., min_length=1, max_length=150),
    db: Session = Depends(get_db),
):
    search_term = f"%{search.strip()}%"

    products = (
        db.query(Product)
        .filter(
            Product.is_active.is_(True),
            (
                Product.name.ilike(search_term)
                | Product.brand.ilike(search_term)
                | Product.sku.ilike(search_term)
            )
        )
        .order_by(Product.is_featured.desc(), Product.created_at.desc())
        .limit(20)
        .all()
    )

    return products
