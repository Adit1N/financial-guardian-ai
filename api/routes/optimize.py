from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from api.services.finance_service import (
    get_summary as finance_get_summary,
    get_transactions as finance_get_transactions,
    get_forecast as finance_get_forecast,
    get_deductions as finance_get_deductions,
    get_expense_breakdown as finance_get_expense_breakdown,
    calculate_tax as finance_calculate_tax,
)


router = APIRouter()


class TaxRequest(BaseModel):
    annual_income: float


@router.get("/status")
async def optimize_status():
    return {
        "module": "optimize",
        "status": "ready",
        "engine": "person-c-financial-engine",
        "currency": "INR",
    }


@router.get("/summary")
def get_summary():
    try:
        return finance_get_summary()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc


@router.get("/transactions")
def get_transactions():
    try:
        return finance_get_transactions()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc


@router.get("/forecast")
def get_forecast():
    try:
        return finance_get_forecast()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc


@router.get("/deductions")
def get_deductions():
    try:
        return finance_get_deductions()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc


@router.get("/expense-breakdown")
def get_expense_breakdown():
    try:
        return finance_get_expense_breakdown()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        ) from exc


@router.post("/tax-estimate")
def calculate_tax(
    request: TaxRequest,
):
    try:
        return finance_calculate_tax(
            request.annual_income
        )

    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc