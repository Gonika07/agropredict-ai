from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.api.dependencies import require_admin
from app.database.session import get_db
from app.models.entities import AuditLog, PredictionHistory, User

router = APIRouter(prefix="/admin", tags=["Administration"])


@router.get("/overview")
def get_admin_overview(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_predictions = db.query(func.count(PredictionHistory.id)).scalar() or 0
    return {
        "total_users": total_users,
        "total_predictions": total_predictions,
    }


@router.get("/users")
def list_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    users = db.query(User).order_by(User.created_at.desc()).limit(100).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "is_active": u.is_active,
            "created_at": u.created_at,
        }
        for u in users
    ]


@router.get("/system-health")
def get_system_health(_admin: User = Depends(require_admin)):
    return {"status": "healthy", "database": "connected"}


@router.get("/audit-logs")
def get_audit_logs(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(50).all()
    return [
        {"id": l.id, "user_id": l.user_id, "action": l.action, "details": l.details, "created_at": l.created_at}
        for l in logs
    ]
