from datetime import datetime, timezone
from ..extensions import db


class Consent(db.Model):
    __tablename__ = 'consents'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    scope = db.Column(db.String(100), default='patient-privacy')
    status = db.Column(db.String(30), default='active')  # active|rejected|expired
    policy_text = db.Column(db.Text)
    given_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    expires_at = db.Column(db.DateTime(timezone=True))
    ip_address = db.Column(db.String(45))

    patient = db.relationship('User', foreign_keys=[patient_id])

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'scope': self.scope,
            'status': self.status,
            'given_at': self.given_at.isoformat() if self.given_at else None,
            'expires_at': self.expires_at.isoformat() if self.expires_at else None,
        }
