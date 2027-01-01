from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI
from api.message_scanner import router as message_router
from api.reports import router as reports_router
from database import Base, engine
app = FastAPI(
    title="ScamShield API",
    description="AI-Powered Digital Fraud Detection Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to ScamShield API!",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "project": "ScamShield"
    }


app.include_router(message_router)
Base.metadata.create_all(bind=engine)
app.include_router(reports_router)