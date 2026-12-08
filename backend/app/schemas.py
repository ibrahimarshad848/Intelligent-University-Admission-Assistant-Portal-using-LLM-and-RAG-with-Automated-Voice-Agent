from datetime import date
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from .validators import check_password, normalize_cnic, normalize_phone


class EducationLevel(str, Enum):
    matric = "matric"
    intermediate = "intermediate"
    a_levels = "a_levels"


class InterGroup(str, Enum):
    pre_engineering = "pre_engineering"
    pre_medical = "pre_medical"
    ics = "ics"
    dae = "dae"
    commerce = "commerce"
    humanities = "humanities"
    other = "other"


class ApplicationStatus(str, Enum):
    pending = "pending"
    under_review = "under_review"
    approved = "approved"
    rejected = "rejected"


# ---------------------------------------------------------------- auth
class Academics(BaseModel):
    highest_education: EducationLevel
    inter_group: InterGroup | None = None
    matric_marks_obtained: float = Field(ge=0)
    matric_total_marks: float = Field(gt=0)
    inter_marks_obtained: float | None = Field(default=None, ge=0)
    inter_total_marks: float | None = Field(default=None, gt=0)

    @model_validator(mode="after")
    def _check(self):
        if self.matric_marks_obtained > self.matric_total_marks:
            raise ValueError("Matric obtained marks cannot be more than total marks")
        if self.highest_education != EducationLevel.matric:
            if self.inter_group is None:
                raise ValueError("Inter / A-Levels group is required")
            if self.inter_marks_obtained is None or self.inter_total_marks is None:
                raise ValueError("Inter / A-Levels marks are required")
            if self.inter_marks_obtained > self.inter_total_marks:
                raise ValueError("Inter obtained marks cannot be more than total marks")
        return self


class StudentSignup(BaseModel):
    full_name: str = Field(min_length=3, max_length=100)
    email: EmailStr
    phone: str | None = None  # optional: can be added later in My Profile
    cnic: str | None = None
    password: str
    academics: Academics | None = None  # optional: marks are added in My Profile before applying

    _phone = field_validator("phone")(lambda cls, v: normalize_phone(v) if v else None)
    _cnic = field_validator("cnic")(lambda cls, v: normalize_cnic(v) if v else None)
    _password = field_validator("password")(lambda cls, v: check_password(v))

    @field_validator("full_name")
    @classmethod
    def _name(cls, v: str) -> str:
        v = " ".join(v.split())
        if len(v) < 3:
            raise ValueError("Please enter your full name")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=200)


class EmailOnly(BaseModel):
    email: EmailStr


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=10, max_length=2000)


class SetPasswordRequest(BaseModel):
    access_token: str = Field(min_length=20, max_length=4000)
    password: str

    _password = field_validator("password")(lambda cls, v: check_password(v))


class AdminOtpSend(BaseModel):
    email: EmailStr


class AdminOtpVerify(BaseModel):
    email: EmailStr
    code: str = Field(pattern=r"^\d{6}$")


class AdminInvite(BaseModel):
    email: EmailStr
    full_name: str | None = None


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=3, max_length=100)
    phone: str | None = None
    cnic: str | None = None

    @field_validator("phone")
    @classmethod
    def _phone(cls, v):
        return normalize_phone(v) if v else v

    @field_validator("cnic")
    @classmethod
    def _cnic(cls, v):
        return normalize_cnic(v) if v else v


# ---------------------------------------------------------------- catalogue
class ProgramIn(BaseModel):
    name: str
    code: str | None = None
    department: str
    degree_level: str = "undergraduate"
    duration_years: float | None = None
    min_percentage: float = Field(default=0, ge=0, le=100)
    allowed_groups: list[InterGroup] = []
    required_subjects: list[str] = []
    seats: int | None = Field(default=None, ge=0)
    description: str | None = None
    is_active: bool = True


class FeeIn(BaseModel):
    program_id: UUID
    academic_year: str
    admission_fee: float = 0
    semester_fee: float = 0
    total_fee: float | None = None
    currency: str = "PKR"
    notes: str | None = None


class ScholarshipIn(BaseModel):
    name: str
    criteria: str
    amount: float | None = None
    coverage_percentage: float | None = Field(default=None, ge=0, le=100)
    description: str | None = None
    is_active: bool = True


class DeadlineIn(BaseModel):
    title: str
    program_id: UUID | None = None
    event_date: date
    description: str | None = None


class RequiredDocumentIn(BaseModel):
    program_id: UUID | None = None
    name: str
    description: str | None = None
    is_mandatory: bool = True


# ---------------------------------------------------------------- applications
class ApplicationCreate(BaseModel):
    program_id: UUID


class ApplicationReview(BaseModel):
    status: ApplicationStatus
    admin_remarks: str | None = None


# ---------------------------------------------------------------- chat / AI
class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: UUID | None = None


class AiSettingsUpdate(BaseModel):
    system_prompt: str | None = Field(default=None, min_length=10)
    temperature: float | None = Field(default=None, ge=0, le=2)
    top_k: int | None = Field(default=None, ge=1, le=20)


class AiTestRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


class RagUrlSource(BaseModel):
    title: str
    url: str
