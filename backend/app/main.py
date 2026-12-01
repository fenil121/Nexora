from fastapi import FastAPI
from app.db.database import engine, Base
# Models import
from app.models.user import User
from app.routers import auth
app = FastAPI()
# Database tables create
Base.metadata.create_all(bind=engine)
# Routers
app.include_router(auth.router)

@app.get("/")
def home():
    return {"message": "Welcome to Nexora"}