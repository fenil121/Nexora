from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import engine, Base
from app.core.config import settings
# Models import

from app.routers import auth , admin , products, categories, categories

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
app.include_router(categories.router)


@app.get("/")
def home():
    return {"message": "Welcome to Nexora"}