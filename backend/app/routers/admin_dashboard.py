from fastapi import APIRouter, Depends
from sqlalchemy.orm import Query, Session

from app.core.dependencies import require_admin
from app.db.database import get_db
from app.models.category import Category
from app.models.product import Product
from app.models.user import User
from app.models.order import Order


router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])


@router.get("/dashboard")
def admin_dashboard(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    total_customers = db.query(User).filter(User.role == "customer").count()
    total_admins = db.query(User).filter(User.role == "admin").count()
    total_categories = db.query(Category).filter(Category.parent_id.is_(None)).count()
    total_subcategories = db.query(Category).filter(
        Category.parent_id.isnot(None)
    ).count()
    total_products = db.query(Product).count()

    return {
        "message": "Admin dashboard data fetched successfully",
        "admin": {
            "id": current_admin.id,
            "name": current_admin.name,
            "email": current_admin.email,
        },
        "statistics": {
            "total_customers": total_customers,
            "total_admins": total_admins,
            "total_categories": total_categories,
            "total_subcategories": total_subcategories,
            "total_products": total_products,
        },
    }

