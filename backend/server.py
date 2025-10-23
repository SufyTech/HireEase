from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException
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
import tempfile
from PyPDF2 import PdfReader
from docx import Document
from emergentintegrations.llm.chat import LlmChat, UserMessage
import re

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
class AnalysisResult(BaseModel):
    score: int
    strengths: List[str]
    weaknesses: List[str]
    improvementTips: List[str]

class OptimizeResult(BaseModel):
    originalText: str
    improvedText: str

class CoverLetterResult(BaseModel):
    coverLetter: str

class PortfolioHealth(BaseModel):
    skillsMatch: int
    keywordsFound: List[str]
    missingKeywords: List[str]
    suggestedLearningPath: List[str]

# Helper functions
def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF file"""
    try:
        reader = PdfReader(file_path)
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
        return text.strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading PDF: {str(e)}")

def extract_text_from_docx(file_path: str) -> str:
    """Extract text from DOCX file"""
    try:
        doc = Document(file_path)
        text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
        return text.strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading DOCX: {str(e)}")

def extract_text_from_txt(file_path: str) -> str:
    """Extract text from TXT file"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return f.read().strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading TXT: {str(e)}")

def extract_text_from_file(file_path: str, filename: str) -> str:
    """Extract text based on file extension"""
    extension = filename.lower().split('.')[-1]
    
    if extension == 'pdf':
        return extract_text_from_pdf(file_path)
    elif extension in ['docx', 'doc']:
        return extract_text_from_docx(file_path)
    elif extension == 'txt':
        return extract_text_from_txt(file_path)
    else:
        raise HTTPException(status_code=400, detail="Unsupported file format. Please upload PDF, DOCX, or TXT files.")

async def get_claude_response(prompt: str, system_message: str = "You are an expert HR analyst and resume reviewer.") -> str:
    """Get response from Claude"""
    try:
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY'),
            session_id=f"session_{uuid.uuid4()}",
            system_message=system_message
        ).with_model("anthropic", "claude-sonnet-4-20250514")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        return response.strip()
    except Exception as e:
        logging.error(f"Claude API error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")

async def analyze_resume_with_claude(resume_text: str, job_description: str) -> AnalysisResult:
    """Analyze resume against job description using Claude"""
    prompt = f"""Analyze the following resume against the job description and provide a comprehensive assessment.

RESUME:
{resume_text}

JOB DESCRIPTION:
{job_description}

Provide your analysis in the following JSON format (respond ONLY with valid JSON, no additional text):
{{
  "score": <number between 0-100 representing job fit>,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2", "weakness 3"],
  "improvementTips": ["tip 1", "tip 2", "tip 3"]
}}

Ensure the score is realistic based on the match between resume and job description."""
    
    try:
        response = await get_claude_response(prompt)
        
        # Clean response if needed
        response_text = response
        if response_text.startswith('```json'):
            response_text = response_text[7:]
        if response_text.startswith('```'):
            response_text = response_text[3:]
        if response_text.endswith('```'):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        import json
        result = json.loads(response_text)
        
        return AnalysisResult(
            score=result['score'],
            strengths=result['strengths'],
            weaknesses=result['weaknesses'],
            improvementTips=result['improvementTips']
        )
    except json.JSONDecodeError as e:
        logging.error(f"JSON parsing error: {e}. Response: {response}")
        raise HTTPException(status_code=500, detail="Error parsing AI response")
    except Exception as e:
        logging.error(f"Analysis error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error during analysis: {str(e)}")

# Routes
@api_router.get("/")
async def root():
    return {"message": "HireEase API"}

@api_router.post("/analyze", response_model=AnalysisResult)
async def analyze_resume(
    resume: UploadFile = File(...),
    jobDescription: str = Form(...)
):
    """Analyze resume against job description"""
    
    if not resume.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    with tempfile.NamedTemporaryFile(delete=False, suffix=f"_{resume.filename}") as tmp_file:
        content = await resume.read()
        tmp_file.write(content)
        tmp_file_path = tmp_file.name
    
    try:
        resume_text = extract_text_from_file(tmp_file_path, resume.filename)
        
        if not resume_text:
            raise HTTPException(status_code=400, detail="Could not extract text from resume")
        
        if not jobDescription.strip():
            raise HTTPException(status_code=400, detail="Job description is required")
        
        result = await analyze_resume_with_claude(resume_text, jobDescription)
        return result
        
    finally:
        if os.path.exists(tmp_file_path):
            os.unlink(tmp_file_path)

@api_router.post("/optimize", response_model=OptimizeResult)
async def optimize_resume(
    resume: UploadFile = File(...),
    jobDescription: str = Form(...)
):
    """Optimize resume sections for better ATS match"""
    
    if not resume.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    with tempfile.NamedTemporaryFile(delete=False, suffix=f"_{resume.filename}") as tmp_file:
        content = await resume.read()
        tmp_file.write(content)
        tmp_file_path = tmp_file.name
    
    try:
        resume_text = extract_text_from_file(tmp_file_path, resume.filename)
        
        if not resume_text:
            raise HTTPException(status_code=400, detail="Could not extract text from resume")
        
        prompt = f"""You are an expert resume writer and ATS optimization specialist.

ORIGINAL RESUME:
{resume_text}

JOB DESCRIPTION:
{jobDescription}

Rewrite the weak sections of this resume to:
1. Better match ATS keywords from the job description
2. Use more professional and impactful language
3. Quantify achievements where possible
4. Improve overall readability and structure

Provide your response in this JSON format (respond ONLY with valid JSON):
{{
  "originalText": "<keep the original resume text here>",
  "improvedText": "<provide the optimized version with improvements>"
}}"""
        
        response = await get_claude_response(prompt, "You are an expert resume writer and ATS optimization specialist.")
        
        # Clean response
        response_text = response
        if response_text.startswith('```json'):
            response_text = response_text[7:]
        if response_text.startswith('```'):
            response_text = response_text[3:]
        if response_text.endswith('```'):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        import json
        result = json.loads(response_text)
        
        return OptimizeResult(
            originalText=result['originalText'],
            improvedText=result['improvedText']
        )
        
    finally:
        if os.path.exists(tmp_file_path):
            os.unlink(tmp_file_path)

@api_router.post("/generate-cover-letter", response_model=CoverLetterResult)
async def generate_cover_letter(
    resumeSummary: str = Form(...),
    jobDescription: str = Form(...)
):
    """Generate personalized cover letter"""
    
    if not resumeSummary.strip():
        raise HTTPException(status_code=400, detail="Resume summary is required")
    
    if not jobDescription.strip():
        raise HTTPException(status_code=400, detail="Job description is required")
    
    prompt = f"""You are a professional cover letter writer.

RESUME SUMMARY:
{resumeSummary}

JOB DESCRIPTION:
{jobDescription}

Write a compelling, personalized cover letter that:
1. Opens with a strong hook related to the company/role
2. Highlights relevant skills and experiences from the resume summary
3. Demonstrates enthusiasm and fit for the role
4. Includes specific examples and achievements
5. Closes with a confident call to action
6. Uses professional but engaging tone
7. Is 3-4 paragraphs long

Provide your response in JSON format (respond ONLY with valid JSON):
{{
  "coverLetter": "<the complete cover letter text>"
}}"""
    
    try:
        response = await get_claude_response(prompt, "You are a professional cover letter writer.")
        
        # Clean response
        response_text = response
        if response_text.startswith('```json'):
            response_text = response_text[7:]
        if response_text.startswith('```'):
            response_text = response_text[3:]
        if response_text.endswith('```'):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        import json
        result = json.loads(response_text)
        
        return CoverLetterResult(
            coverLetter=result['coverLetter']
        )
    except Exception as e:
        logging.error(f"Cover letter generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating cover letter: {str(e)}")

@api_router.post("/portfolio-health", response_model=PortfolioHealth)
async def get_portfolio_health(
    resume: UploadFile = File(...),
    jobDescription: str = Form(...)
):
    """Get portfolio health dashboard metrics"""
    
    if not resume.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    with tempfile.NamedTemporaryFile(delete=False, suffix=f"_{resume.filename}") as tmp_file:
        content = await resume.read()
        tmp_file.write(content)
        tmp_file_path = tmp_file.name
    
    try:
        resume_text = extract_text_from_file(tmp_file_path, resume.filename)
        
        if not resume_text:
            raise HTTPException(status_code=400, detail="Could not extract text from resume")
        
        prompt = f"""Analyze this resume and job description to provide portfolio health metrics.

RESUME:
{resume_text}

JOB DESCRIPTION:
{jobDescription}

Provide your analysis in JSON format (respond ONLY with valid JSON):
{{
  "skillsMatch": <percentage 0-100 of how well skills match>,
  "keywordsFound": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "missingKeywords": ["missing1", "missing2", "missing3", "missing4"],
  "suggestedLearningPath": ["skill to learn 1", "skill to learn 2", "skill to learn 3"]
}}

Focus on technical skills, tools, and technologies mentioned in the job description."""
        
        response = await get_claude_response(prompt)
        
        # Clean response
        response_text = response
        if response_text.startswith('```json'):
            response_text = response_text[7:]
        if response_text.startswith('```'):
            response_text = response_text[3:]
        if response_text.endswith('```'):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        import json
        result = json.loads(response_text)
        
        return PortfolioHealth(
            skillsMatch=result['skillsMatch'],
            keywordsFound=result['keywordsFound'],
            missingKeywords=result['missingKeywords'],
            suggestedLearningPath=result['suggestedLearningPath']
        )
        
    finally:
        if os.path.exists(tmp_file_path):
            os.unlink(tmp_file_path)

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