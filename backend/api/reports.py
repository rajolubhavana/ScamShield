from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

import models
from database import get_db

router = APIRouter(prefix="/reports", tags=["Scam Reports"])


class ReportCreate(BaseModel):
    state: str = Field(min_length=2, max_length=100)
    category: str = Field(min_length=2, max_length=100)
    amount_lost: float | None = Field(default=None, ge=0)
    description: str | None = Field(default=None, max_length=2000)


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    state: str
    category: str
    amount_lost: float | None
    description: str | None
    report_date: object


@router.post("/", response_model=ReportResponse, status_code=201)
def create_report(
    report: ReportCreate,
    db: Session = Depends(get_db)
):
    new_report = models.ScamReport(**report.model_dump())

    db.add(new_report)
    db.commit()
    db.refresh(new_report)

    return new_report


@router.get("/", response_model=list[ReportResponse])
def get_reports(
    state: str | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(models.ScamReport)

    if state:
        query = query.filter(models.ScamReport.state == state)

    return query.order_by(models.ScamReport.id.desc()).all()