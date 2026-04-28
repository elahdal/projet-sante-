from datetime import datetime, timezone
from ..extensions import db


class Observation(db.Model):
    __tablename__ = 'observations'

    id          = db.Column(db.Integer, primary_key=True)
    patient_id  = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    recorder_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)

    status       = db.Column(db.String(30), default='final')
    category     = db.Column(db.String(50), default='vital-signs')
    code         = db.Column(db.String(100))
    code_display = db.Column(db.String(200))

    value_quantity = db.Column(db.Float)
    value_unit     = db.Column(db.String(50))
    value_string   = db.Column(db.Text)
    interpretation = db.Column(db.String(50))

    effective_datetime = db.Column(db.DateTime(timezone=True),
                                   default=lambda: datetime.now(timezone.utc))
    notes      = db.Column(db.Text)
    created_at = db.Column(db.DateTime(timezone=True),
                           default=lambda: datetime.now(timezone.utc))

    patient  = db.relationship('User', foreign_keys=[patient_id],  back_populates='observations')
    recorder = db.relationship('User', foreign_keys=[recorder_id])

    def to_fhir(self) -> dict:
        return {
            'resourceType': 'Observation',
            'id':       str(self.id),
            'status':   self.status,
            'category': [{'coding': [{'code': self.category}]}],
            'code': {
                'coding': [{'code': self.code}],
                'text':    self.code_display,
            },
            'subject':           {'reference': f'Patient/{self.patient_id}'},
            'effectiveDateTime': self.effective_datetime.isoformat() if self.effective_datetime else None,
            # ici je dois pas oublier à gérer le cas ou les deux values sont nulles
            'valueQuantity': {
                'value': self.value_quantity,
                'unit':  self.value_unit,
            } if self.value_quantity is not None else None,
            'valueString':    self.value_string,
            'interpretation': [{'text': self.interpretation}],
            'note':           [{'text': self.notes}],
        }
