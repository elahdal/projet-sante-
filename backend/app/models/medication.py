from datetime import datetime, timezone
from ..extensions import db


class MedicationRequest(db.Model):
    __tablename__ = 'medication_requests'

    id            = db.Column(db.Integer, primary_key=True)
    patient_id    = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    prescriber_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)

    status             = db.Column(db.String(30), default='active')
    medication_name    = db.Column(db.String(200), nullable=False)
    medication_code    = db.Column(db.String(50))
    dosage_instruction = db.Column(db.Text)
    frequency          = db.Column(db.String(100))
    route              = db.Column(db.String(100))
    quantity           = db.Column(db.String(100))
    refills            = db.Column(db.Integer, default=0)

    authored_on  = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    period_start = db.Column(db.DateTime(timezone=True))
    period_end   = db.Column(db.DateTime(timezone=True))
    notes        = db.Column(db.Text)
    created_at   = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    patient    = db.relationship('User', foreign_keys=[patient_id],    back_populates='medications')
    prescriber = db.relationship('User', foreign_keys=[prescriber_id])

    def to_fhir(self) -> dict:
        # format FHIR R4 - a valider avec le standard complet plus tard
        return {
            'resourceType': 'MedicationRequest',
            'id':     str(self.id),
            'status': self.status,
            'subject': {'reference': f'Patient/{self.patient_id}'},
            'medicationCodeableConcept': {
                'coding': [{'code': self.medication_code}],
                'text':    self.medication_name,
            },
            'dosageInstruction': [{
                'text':  self.dosage_instruction,
                'route': {'text': self.route},
            }],
            'dispenseRequest': {
                'quantity':               {'value': self.quantity},
                'numberOfRepeatsAllowed': self.refills,
                'validityPeriod': {
                    'start': self.period_start.isoformat() if self.period_start else None,
                    'end':   self.period_end.isoformat()   if self.period_end   else None,
                },
            },
            'authoredOn': self.authored_on.isoformat() if self.authored_on else None,
            'note': [{'text': self.notes}],
        }
