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


# Disease Prediction Route
@api_router.post("/predict-diseases", response_model=DiseasePredictionResponse)
async def predict_diseases(input: DiseasePredictionRequest):
    """
    Predict top 3 diseases based on symptoms using AI analysis.
    Returns diseases ranked by confidence percentage.
    """
    if not input.symptoms or len(input.symptoms) == 0:
        raise HTTPException(status_code=400, detail="At least one symptom is required")
    
    try:
        # Get API key from environment
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            raise HTTPException(status_code=500, detail="LLM API key not configured")
        
        # Create session ID for this prediction
        session_id = str(uuid.uuid4())
        
        # Prepare symptom data for AI analysis
        symptom_text = []
        for symptom in input.symptoms:
            symptom_text.append(f"- {symptom.name} (severity: {symptom.severity})")
        
        symptoms_formatted = "\n".join(symptom_text)
        
        # System message to guide AI behavior
        system_message = """You are a medical AI assistant that helps predict possible diseases based on symptoms. 
Your role is to analyze symptoms and provide the top 3 most likely diseases with confidence percentages.

IMPORTANT:
- Return ONLY valid JSON format
- Provide exactly 3 diseases
- Confidence should be realistic percentages (0-100)
- Use clear, human-readable disease names
- Consider symptom severity in your analysis
- Be conservative with confidence levels

Return format:
{
  "diseases": [
    {"name": "Disease Name", "confidence": 75.5, "rank": 1},
    {"name": "Disease Name", "confidence": 60.2, "rank": 2},
    {"name": "Disease Name", "confidence": 45.8, "rank": 3}
  ]
}"""
        
        # Create prompt for disease prediction
        user_prompt = f"""Based on the following symptoms, predict the top 3 most likely diseases with confidence percentages.

Symptoms:
{symptoms_formatted}

Analyze these symptoms carefully, considering their severity levels. Return your prediction as JSON only."""
        
        # Initialize LLM chat
        chat = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message=system_message
        ).with_model("openai", "gpt-5.2")
        
        # Send message and get prediction
        user_message = UserMessage(text=user_prompt)
        response = await chat.send_message(user_message)
        
        # Parse AI response
        try:
            # Extract JSON from response
            response_text = response.strip()
            
            # Try to find JSON in the response
            if "```json" in response_text:
                json_start = response_text.find("```json") + 7
                json_end = response_text.find("```", json_start)
                response_text = response_text[json_start:json_end].strip()
            elif "```" in response_text:
                json_start = response_text.find("```") + 3
                json_end = response_text.find("```", json_start)
                response_text = response_text[json_start:json_end].strip()
            
            prediction_data = json.loads(response_text)
            
            # Validate and create disease objects
            diseases = []
            for i, disease_data in enumerate(prediction_data.get("diseases", [])[:3]):
                disease = Disease(
                    name=disease_data.get("name", "Unknown"),
                    confidence=float(disease_data.get("confidence", 0)),
                    rank=i + 1
                )
                diseases.append(disease)
            
            # Ensure we have exactly 3 diseases
            if len(diseases) < 3:
                raise ValueError("AI did not return 3 diseases")
            
            return DiseasePredictionResponse(diseases=diseases)
            
        except (json.JSONDecodeError, ValueError, KeyError) as e:
            logger.error(f"Failed to parse AI response: {e}")
            logger.error(f"Response was: {response}")
            raise HTTPException(
                status_code=500, 
                detail="Failed to parse disease predictions from AI"
            )
    
    except Exception as e:
        logger.error(f"Error predicting diseases: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to predict diseases: {str(e)}"
        )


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
