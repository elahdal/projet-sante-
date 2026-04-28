from datetime import datetime, timezone
from ..extensions import db


class Appointment(db.Model):
    __tablename__ = 'appointments'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)

    # FHIR Appointment fields
    status = db.Column(db.String(30), default='proposed')  # proposed|booked|arrived|fulfilled|cancelled
    service_type = db.Column(db.String(100))
    start_time = db.Column(db.DateTime(timezone=True), nullable=False)
    end_time = db.Column(db.DateTime(timezone=True), nullable=False)
    comment = db.Column(db.Text)
    reason_code = db.Column(db.String(200))
    location = db.Column(db.String(200))

    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime(timezone=True), onupdate=lambda: datetime.now(timezone.utc))

    patient = db.relationship('User', foreign_keys=[patient_id], back_populates='appointments')
    doctor = db.relationship('User', foreign_keys=[doctor_id])

    def to_fhir(self) -> dict:
        return {
            'resourceType': 'Appointment',
            'id': str(self.id),
            'status': self.status,
            'serviceType': [{'text': self.service_type}],
            'reasonCode': [{'text': self.reason_code}],
            'start': self.start_time.isoformat() if self.start_time else None,
            'end': self.end_time.isoformat() if self.end_time else None,
            'comment': self.comment,
            'location': self.location,
            'participant': [
                {'actor': {'reference': f'Patient/{self.patient_id}'}, 'status': 'accepted'},
                {'actor': {'reference': f'Practitioner/{self.doctor_id}'}, 'status': 'accepted'} if self.doctor_id else None,
            ],
        }
