from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import engine, Base
from app.core.config import settings
# Models import

from app.routers import (auth,
    admin_auth,
    admin_categories,
    admin_contact,
    admin_dashboard,
    admin_order,
    admin_products,
    products,
    categories,
    cart,
    checkout,
    address,
    order,
    filter,
    gmail,
    contact,
    payment,
    receipt,
    wishlist,
    reviews,
    admin_rating,
    setting
)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=True,
)

# Database tables create
Base.metadata.create_all(bind=engine)

# Routers
app.include_router(auth.router)
app.include_router(admin_auth.router)
app.include_router(admin_dashboard.router)
app.include_router(admin_contact.router)
app.include_router(products.router)
app.include_router(admin_products.router)
app.include_router(categories.router)
app.include_router(admin_categories.router)
app.include_router(cart.router)
app.include_router(checkout.router)
app.include_router(address.router)
app.include_router(order.router)
app.include_router(admin_order.router)
app.include_router(filter.router)
app.include_router(gmail.router)
app.include_router(contact.router)
app.include_router(payment.router)
app.include_router(receipt.router)
app.include_router(wishlist.router)
app.include_router(reviews.router)
app.include_router(admin_rating.router)
app.include_router(setting.router)