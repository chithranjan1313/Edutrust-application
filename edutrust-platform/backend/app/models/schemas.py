from __future__ import annotations
from typing import List, Optional
from pydantic import BaseModel, Field


# ─── Auth ───

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str = Field(min_length=6)


class LoginRequest(BaseModel):
    email: str
    password: str


class User(BaseModel):
    id: str
    name: str
    email: str
    role: str = "candidate"
    createdAt: str


class AuthTokens(BaseModel):
    accessToken: str
    refreshToken: str


class AuthResponse(BaseModel):
    user: User
    tokens: AuthTokens


# ─── Profile ───

class StudentProfile(BaseModel):
    userId: str
    fullName: Optional[str] = None
    dateOfBirth: Optional[str] = None
    highestQualification: Optional[str] = None
    cgpa: Optional[float] = None
    cgpaScale: Optional[float] = None
    graduationYear: Optional[int] = None
    activeBacklogs: Optional[int] = None
    englishTest: Optional[str] = None
    englishScore: Optional[float] = None
    workExperienceYears: Optional[float] = None
    preferredCountries: Optional[List[str]] = None
    preferredCourses: Optional[List[str]] = None
    preferredIntake: Optional[str] = None
    budgetMin: Optional[float] = None
    budgetMax: Optional[float] = None
    budgetCurrency: Optional[str] = None
    notes: Optional[str] = None
    updatedAt: Optional[str] = None


class ProfilePatch(BaseModel):
    fullName: Optional[str] = None
    dateOfBirth: Optional[str] = None
    highestQualification: Optional[str] = None
    cgpa: Optional[float] = None
    cgpaScale: Optional[float] = None
    graduationYear: Optional[int] = None
    activeBacklogs: Optional[int] = None
    englishTest: Optional[str] = None
    englishScore: Optional[float] = None
    workExperienceYears: Optional[float] = None
    preferredCountries: Optional[List[str]] = None
    preferredCourses: Optional[List[str]] = None
    preferredIntake: Optional[str] = None
    budgetMin: Optional[float] = None
    budgetMax: Optional[float] = None
    budgetCurrency: Optional[str] = None
    notes: Optional[str] = None


# ─── AI chat ───

class ChatMessage(BaseModel):
    id: str
    role: str
    content: str
    createdAt: str
    extractedFields: Optional[dict] = None


class AiChatRequest(BaseModel):
    history: List[ChatMessage] = []
    message: str


class AiChatResponse(BaseModel):
    message: ChatMessage
    extractedFields: dict
    profileComplete: bool
    suggestedEscalation: bool


# ─── Documents ───

class DocumentUploadRequest(BaseModel):
    type: str
    fileName: str
    uri: str
    sizeBytes: int
    base64: Optional[str] = None


class StudentDocument(BaseModel):
    id: str
    userId: str
    type: str
    fileName: str
    uri: str
    sizeBytes: int
    band: str
    status: str
    ocrExtractedText: Optional[str] = None
    ocrConfidence: Optional[float] = None
    uploadedAt: str


# ─── Universities ───

class University(BaseModel):
    id: str
    name: str
    country: str
    city: str
    courses: List[str]
    ranking: int
    tuitionPerYear: float
    currency: str
    minCgpa: float
    minEnglishScore: float
    intakeMonths: List[str]
    matchScore: Optional[int] = None
    matchRationale: Optional[List[str]] = None


class ShortlistEntry(BaseModel):
    universityId: str
    addedAt: str
    rationale: List[str]


class ShortlistAddRequest(BaseModel):
    universityId: str


# ─── SOP ───

class SOPDraft(BaseModel):
    id: str
    userId: str
    universityId: Optional[str] = None
    content: str
    version: int
    similarityScore: int
    status: str
    createdAt: str


class SOPUpdateRequest(BaseModel):
    content: str


class SOPGenerateRequest(BaseModel):
    universityId: Optional[str] = None
    goals: Optional[str] = None
    experience: Optional[str] = None


# ─── Applications ───

class TimelineStep(BaseModel):
    status: str
    at: str
    note: Optional[str] = None


class Application(BaseModel):
    id: str
    userId: str
    universityId: str
    universityName: str
    status: str
    sopId: Optional[str] = None
    submittedAt: Optional[str] = None
    updatedAt: str
    timeline: List[TimelineStep]


class ApplicationSubmitRequest(BaseModel):
    universityId: str
    sopId: Optional[str] = None


# ─── Notifications ───

class AppNotification(BaseModel):
    id: str
    userId: str
    type: str
    title: str
    body: str
    read: bool
    createdAt: str


# ─── Phone / OTP Auth ───

class RequestOTPRequest(BaseModel):
    phone: str  # E.164 or national with country code, e.g. +919876543210
    countryCode: str = "+91"


class RequestOTPResponse(BaseModel):
    success: bool
    message: str
    expiresInSeconds: int = 60


class VerifyOTPRequest(BaseModel):
    phone: str
    countryCode: str = "+91"
    otp: str
    firstName: Optional[str] = None
    lastName: Optional[str] = None


class VerifyOTPResponse(BaseModel):
    user: User
    tokens: AuthTokens
    isNewUser: bool


# ─── OAuth ───

class OAuthLoginRequest(BaseModel):
    provider: str  # google | apple | linkedin | meta
    idToken: Optional[str] = None
    accessToken: Optional[str] = None
    # Optional name from client (Apple may only send name on first auth)
    firstName: Optional[str] = None
    lastName: Optional[str] = None


class OAuthProvidersResponse(BaseModel):
    configured: list[str]
    message: str
