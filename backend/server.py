from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str


# Symptom Models
class Symptom(BaseModel):
    name: str
    severity: str

class SymptomSubmission(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    symptoms: List[Symptom]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SymptomSubmissionCreate(BaseModel):
    symptoms: List[Symptom]


# Disease Prediction Models
class Disease(BaseModel):
    name: str
    confidence: float  # Percentage from 0-100
    rank: int  # 1, 2, or 3

class DiseasePredictionRequest(BaseModel):
    symptoms: List[Symptom]

class DiseasePredictionResponse(BaseModel):
    diseases: List[Disease]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Multi Disease Detection API"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks


# Symptom Routes
@api_router.post("/symptoms", response_model=SymptomSubmission)
async def submit_symptoms(input: SymptomSubmissionCreate):
    if not input.symptoms or len(input.symptoms) == 0:
        raise HTTPException(status_code=400, detail="At least one symptom is required")
    
    # Validate severity levels
    valid_severities = ["mild", "medium", "severe"]
    for symptom in input.symptoms:
        if symptom.severity.lower() not in valid_severities:
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid severity level: {symptom.severity}. Must be mild, medium, or severe"
            )
    
    submission_dict = input.model_dump()
    submission_obj = SymptomSubmission(**submission_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = submission_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    # Store in MongoDB
    _ = await db.symptom_submissions.insert_one(doc)
    
    return submission_obj

@api_router.get("/symptoms", response_model=List[SymptomSubmission])
async def get_symptom_submissions():
    submissions = await db.symptom_submissions.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for submission in submissions:
        if isinstance(submission['timestamp'], str):
            submission['timestamp'] = datetime.fromisoformat(submission['timestamp'])
    
    return submissions


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
