from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from ..extensions import db
from ..models.medication import MedicationRequest
from ..utils.audit import log_access

medications_bp = Blueprint('medications', __name__)


@medications_bp.route('/', methods=['GET'])
@jwt_required()
def list_medications():
    current_user_id = int(get_jwt_identity())
    claims = get_jwt()

    if claims.get('role') == 'patient':
        meds = MedicationRequest.query\
                   .filter_by(patient_id=current_user_id)\
                   .order_by(MedicationRequest.authored_on.desc())\
                   .all()
    else:
        patient_id = request.args.get('patient_id')
        query = MedicationRequest.query
        if patient_id:
            query = query.filter_by(patient_id=int(patient_id))
        meds = query.order_by(MedicationRequest.authored_on.desc()).all()

    log_access(current_user_id, 'READ', 'MedicationRequest', None)
    return jsonify({'resourceType': 'Bundle', 'entry': [m.to_fhir() for m in meds]}), 200


@medications_bp.route('/', methods=['POST'])
@jwt_required()
def create_medication():
    current_user_id = int(get_jwt_identity())
    data = request.get_json()

    if not data.get('medication_name'):
        return jsonify({'error': 'Le nom du médicament est obligatoire'}), 400

    med = MedicationRequest(
        patient_id=data.get('patient_id', current_user_id),
        prescriber_id=current_user_id,
        medication_name=data['medication_name'],
        medication_code=data.get('medication_code'),
        dosage_instruction=data.get('dosage_instruction'),
        frequency=data.get('frequency'),
        route=data.get('route', 'orale'),
        quantity=data.get('quantity'),
        refills=data.get('refills', 0),
        notes=data.get('notes'),
        status=data.get('status', 'active'),
    )

    db.session.add(med)
    db.session.commit()
    log_access(current_user_id, 'CREATE', 'MedicationRequest', med.id)
    return jsonify(med.to_fhir()), 201


@medications_bp.route('/<int:med_id>', methods=['GET'])
@jwt_required()
def get_medication(med_id):
    current_user_id = int(get_jwt_identity())
    med = MedicationRequest.query.get_or_404(med_id)
    claims = get_jwt()

    if claims.get('role') == 'patient' and med.patient_id != current_user_id:
        return jsonify({'error': 'Accès refusé'}), 403

    log_access(current_user_id, 'READ', 'MedicationRequest', med_id)
    return jsonify(med.to_fhir()), 200


@medications_bp.route('/<int:med_id>', methods=['PUT'])
@jwt_required()
def update_medication(med_id):
    current_user_id = int(get_jwt_identity())
    med = MedicationRequest.query.get_or_404(med_id)
    data = request.get_json()

    # je sais pas si setattr est la meilleure approche ici mais ca marche
    for field in ('status', 'dosage_instruction', 'notes', 'frequency', 'refills'):
        if field in data:
            setattr(med, field, data[field])

    db.session.commit()
    log_access(current_user_id, 'UPDATE', 'MedicationRequest', med_id)
    return jsonify(med.to_fhir()), 200
