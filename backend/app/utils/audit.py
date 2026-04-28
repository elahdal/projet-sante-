from datetime import datetime, timezone
from flask import request
from ..extensions import db


def log_access(user_id: int, action: str, resource: str, resource_id=None, details: str = None):
    """Enregistre un log d'accès conforme Loi 25."""
    from ..models.audit_log import AuditLog
    entry = AuditLog(
        user_id=user_id,
        action=action,
        resource=resource,
        resource_id=str(resource_id) if resource_id else None,
        ip_address=request.remote_addr,
        user_agent=request.headers.get('User-Agent', '')[:255],
        details=details,
        timestamp=datetime.now(timezone.utc),
    )
    db.session.add(entry)
    db.session.commit()
