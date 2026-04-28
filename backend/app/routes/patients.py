from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from ..extensions import db
from ..models.user import User
from ..utils.encryption import decrypt
from ..utils.audit import log_access

patients_bp = Blueprint('patients', __name__)


def dechiffrer(valeur):
    # penser a gerer les exceptions de facon plus precise plus tard
    try:
        return decrypt(valeur) if valeur else None
    except Exception:
        return None


@patients_bp.route('/<int:patient_id>', methods=['GET'])
@jwt_required()
def get_patient(patient_id):
    current_user_id = int(get_jwt_identity())
    claims = get_jwt()

    if claims.get('role') == 'patient' and current_user_id != patient_id:
        return jsonify({'error': 'Accès refusé'}), 403

    patient = User.query.get_or_404(patient_id)
    log_access(current_user_id, 'READ', 'Patient', patient_id)

    return jsonify({
        'resourceType': 'Patient',
        'id':            str(patient.id),
        'email':         patient.email,
        'first_name':    dechiffrer(patient.first_name_enc),
        'last_name':     dechiffrer(patient.last_name_enc),
        'date_of_birth': dechiffrer(patient.date_of_birth_enc),
        'phone':         dechiffrer(patient.phone_enc),
        'address':       dechiffrer(patient.address_enc),
        'ramq':          dechiffrer(patient.ramq_enc),
        'consent_given': patient.consent_given,
        'created_at':    patient.created_at.isoformat() if patient.created_at else None,
    }), 200


@patients_bp.route('/', methods=['GET'])
@jwt_required()
def list_patients():
    claims = get_jwt()

    if claims.get('role') not in ('medecin', 'admin'):
        return jsonify({'error': 'Accès réservé aux médecins'}), 403

    current_user_id = int(get_jwt_identity())
    patients = User.query.filter_by(role='patient', is_active=True).all()
    log_access(current_user_id, 'READ', 'Patient', None, 'Liste patients')

    # TODO: paginer les resultats si beaucoup de patients
    result = []
    for p in patients:
        result.append({
            'id':         p.id,
            'email':      p.email,
            'first_name': dechiffrer(p.first_name_enc),
            'last_name':  dechiffrer(p.last_name_enc),
        })

    return jsonify({'resourceType': 'Bundle', 'entry': result}), 200
