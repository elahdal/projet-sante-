from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from ..extensions import db
from ..models.observation import Observation
from ..utils.audit import log_access

observations_bp = Blueprint('observations', __name__)


@observations_bp.route('/', methods=['GET'])
@jwt_required()
def list_observations():
    current_user_id = int(get_jwt_identity())
    claims = get_jwt()

    if claims.get('role') == 'patient':
        obs = Observation.query\
                  .filter_by(patient_id=current_user_id)\
                  .order_by(Observation.effective_datetime.desc())\
                  .all()
    else:
        patient_id = request.args.get('patient_id')
        query = Observation.query
        if patient_id:
            query = query.filter_by(patient_id=int(patient_id))
        obs = query.order_by(Observation.effective_datetime.desc()).all()

    log_access(current_user_id, 'READ', 'Observation', None)
    return jsonify({'resourceType': 'Bundle', 'entry': [o.to_fhir() for o in obs]}), 200


@observations_bp.route('/', methods=['POST'])
@jwt_required()
def create_observation():
    current_user_id = int(get_jwt_identity())
    data = request.get_json()

    if not data.get('code_display'):
        return jsonify({'error': 'code_display est obligatoire'}), 400

    ob = Observation(
        patient_id=data.get('patient_id', current_user_id),
        recorder_id=current_user_id,
        status=data.get('status', 'final'),
        category=data.get('category', 'vital-signs'),
        code=data.get('code'),
        code_display=data['code_display'],
        value_quantity=data.get('value_quantity'),
        value_unit=data.get('value_unit'),
        value_string=data.get('value_string'),
        interpretation=data.get('interpretation', 'normal'),
        notes=data.get('notes'),
    )

    db.session.add(ob)
    db.session.commit()
    log_access(current_user_id, 'CREATE', 'Observation', ob.id)
    return jsonify(ob.to_fhir()), 201


@observations_bp.route('/<int:obs_id>', methods=['GET'])
@jwt_required()
def get_observation(obs_id):
    current_user_id = int(get_jwt_identity())
    ob = Observation.query.get_or_404(obs_id)
    claims = get_jwt()

    if claims.get('role') == 'patient' and ob.patient_id != current_user_id:
        return jsonify({'error': 'Accès refusé'}), 403

    log_access(current_user_id, 'READ', 'Observation', obs_id)
    return jsonify(ob.to_fhir()), 200
