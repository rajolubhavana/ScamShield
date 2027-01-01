from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.sql import func

from database import Base


class ScamReport(Base):
    __tablename__ = "scam_reports"

    id = Column(Integer, primary_key=True, index=True)
    state = Column(String(100), nullable=False, index=True)
    category = Column(String(100), nullable=False, index=True)
    amount_lost = Column(Float, nullable=True)
    description = Column(Text, nullable=True)
    report_date = Column(DateTime(timezone=True), server_default=func.now())