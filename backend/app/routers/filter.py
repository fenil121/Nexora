from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from fastapi import Query
from app.db.database import get_db
from app.models.product import Product
from app.schemas.product import ProductOut

router = APIRouter(prefix="/filter", tags=["Filter"])


@router.get("/price_range", response_model=list[ProductOut])
def get_products(
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    # Base query: only active products
    query = db.query(Product).filter(
        Product.is_active == True
    )

    # Minimum price filter
    if min_price is not None:
        query = query.filter(
            Product.selling_price >= min_price
        )

    # Maximum price filter
    if max_price is not None:
        query = query.filter(
            Product.selling_price <= max_price
        )

    
    # Check minimum price is not greater than maximum price
    if min_price is not None and max_price is not None:
        if min_price > max_price:
            raise HTTPException(
                status_code=400,
                detail="Minimum price cannot be greater than maximum price"
            )

    # Total matching products before pagination
    total_products = query.count()

    # Pagination calculation
    skip = (page - 1) * limit

    products = (
        query
        .order_by(Product.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return products



@router.get("/sort", response_model=list[ProductOut])
def sort_products(
    sort_by: str = Query(default="featured"),
    db: Session = Depends(get_db)
):
    query = db.query(Product).filter(
        Product.is_active == True
    )

    if sort_by == "price-low-high":
        query = query.order_by(Product.selling_price.asc())

    elif sort_by == "price-high-low":
        query = query.order_by(Product.selling_price.desc())

    elif sort_by == "name":
        query = query.order_by(Product.name.asc())

    elif sort_by == "featured":
        query = query.order_by(
            Product.is_featured.desc(),
            Product.id.desc()
        )

    else:
        raise HTTPException(
            status_code=400,
            detail="Invalid sorting option"
        )

    return query.all()
