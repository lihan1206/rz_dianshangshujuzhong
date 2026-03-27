from fastapi import APIRouter, Depends

from app.core.deps import get_login_user
from app.schemas.dashboard_schema import DashboardBundle
from app.services.dashboard_svc import build_dashboard_bundle

router = APIRouter()


@router.get("/bundle", response_model=DashboardBundle)
def dashboard_bundle(me=Depends(get_login_user)):
    return build_dashboard_bundle(me)

