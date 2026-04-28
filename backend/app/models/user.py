from datetime import datetime, timezone
import bcrypt
from ..extensions import db


class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='patient')  # patient | medecin | admin

    # FHIR Patient resource fields (encrypted at rest)
    first_name_enc = db.Column(db.Text)
    last_name_enc = db.Column(db.Text)
    date_of_birth_enc = db.Column(db.Text)
    phone_enc = db.Column(db.Text)
    address_enc = db.Column(db.Text)
    ramq_enc = db.Column(db.Text)  # Numéro RAMQ chiffré

    # Consentement Loi 25
    consent_given = db.Column(db.Boolean, default=False)
    consent_date = db.Column(db.DateTime(timezone=True))

    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime(timezone=True), onupdate=lambda: datetime.now(timezone.utc))

    # Relations
    appointments = db.relationship('Appointment', foreign_keys='Appointment.patient_id', back_populates='patient', lazy='dynamic')
    medications = db.relationship('MedicationRequest', foreign_keys='MedicationRequest.patient_id', back_populates='patient', lazy='dynamic')
    observations = db.relationship('Observation', foreign_keys='Observation.patient_id', back_populates='patient', lazy='dynamic')

    def set_password(self, password: str):
        self.password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

    def check_password(self, password: str) -> bool:
        return bcrypt.checkpw(password.encode(), self.password_hash.encode())

    def to_fhir(self, enc_util=None) -> dict:
        def dec(val):
            if enc_util and val:
                try:
                    return enc_util.decrypt(val)
                except Exception:
                    return val
            return val

        return {
            'resourceType': 'Patient',
            'id': str(self.id),
            'identifier': [{'system': 'urn:oid:2.16.840.1.113883.4.609', 'value': dec(self.ramq_enc)}],
            'name': [{'family': dec(self.last_name_enc), 'given': [dec(self.first_name_enc)]}],
            'telecom': [{'system': 'phone', 'value': dec(self.phone_enc)}],
            'birthDate': dec(self.date_of_birth_enc),
            'address': [{'text': dec(self.address_enc)}],
        }
