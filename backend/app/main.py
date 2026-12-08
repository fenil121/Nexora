from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import engine, Base
from app.core.config import settings
# Models import

from app.routers import (auth ,
                          admin, 
                          products, 
                          categories, 
                          cart, 
                          checkout, 
                          address , 
                          order ,
                          admin_order)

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
app.include_router(admin.router)
app.include_router(products.router)
app.include_router(categories.router)
app.include_router(cart.router)
app.include_router(checkout.router)
app.include_router(address.router)
app.include_router(order.router)
app.include_router(admin_order.router)