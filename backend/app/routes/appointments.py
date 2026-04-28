from datetime import datetime
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from ..extensions import db
from ..models.appointment import Appointment
from ..utils.audit import log_access

appointments_bp = Blueprint('appointments', __name__)


# jsp si cette fonction est au bon endroit, peut etre la mettre dans utils
def parse_datetime(s):
    if not s:
        return None
    formats = [
        '%Y-%m-%dT%H:%M:%S',
        '%Y-%m-%dT%H:%M',
        '%Y-%m-%d %H:%M:%S',
        '%Y-%m-%d'
    ]
    for fmt in formats:
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            continue
    return None


@appointments_bp.route('/', methods=['GET'])
@jwt_required()
def list_appointments():
    current_user_id = int(get_jwt_identity())
    claims = get_jwt()

    if claims.get('role') == 'patient':
        appts = Appointment.query.filter_by(patient_id=current_user_id)\
                                 .order_by(Appointment.start_time).all()
    else:
        appts = Appointment.query.order_by(Appointment.start_time).all()

    log_access(current_user_id, 'READ', 'Appointment', None, 'Liste rendez-vous')
    return jsonify({'resourceType': 'Bundle', 'entry': [a.to_fhir() for a in appts]}), 200


@appointments_bp.route('/', methods=['POST'])
@jwt_required()
def create_appointment():
    current_user_id = int(get_jwt_identity())
    data = request.get_json()

    if not data.get('start_time') or not data.get('end_time') or not data.get('service_type'):
        return jsonify({'error': 'start_time, end_time et service_type sont obligatoires'}), 400

    appt = Appointment(
        patient_id=current_user_id,
        doctor_id=data.get('doctor_id'),
        status='proposed',
        service_type=data['service_type'],
        start_time=parse_datetime(data['start_time']),
        end_time=parse_datetime(data['end_time']),
        comment=data.get('comment'),
        reason_code=data.get('reason_code'),
        location=data.get('location', 'Clinique principale'),
    )

    db.session.add(appt)
    db.session.commit()
    log_access(current_user_id, 'CREATE', 'Appointment', appt.id)
    return jsonify(appt.to_fhir()), 201


@appointments_bp.route('/<int:appt_id>', methods=['GET'])
@jwt_required()
def get_appointment(appt_id):
    current_user_id = int(get_jwt_identity())
    appt = Appointment.query.get_or_404(appt_id)
    claims = get_jwt()

    if claims.get('role') == 'patient' and appt.patient_id != current_user_id:
        return jsonify({'error': 'Accès refusé'}), 403

    log_access(current_user_id, 'READ', 'Appointment', appt_id)
    return jsonify(appt.to_fhir()), 200


@appointments_bp.route('/<int:appt_id>', methods=['PUT'])
@jwt_required()
def update_appointment(appt_id):
    current_user_id = int(get_jwt_identity())
    appt = Appointment.query.get_or_404(appt_id)
    data = request.get_json()

    # a revoir - peut etre ajouter une validation du statut ici
    if 'status'     in data: appt.status     = data['status']
    if 'comment'    in data: appt.comment    = data['comment']
    if 'start_time' in data: appt.start_time = parse_datetime(data['start_time'])
    if 'end_time'   in data: appt.end_time   = parse_datetime(data['end_time'])

    db.session.commit()
    log_access(current_user_id, 'UPDATE', 'Appointment', appt_id)
    return jsonify(appt.to_fhir()), 200


@appointments_bp.route('/<int:appt_id>', methods=['DELETE'])
@jwt_required()
def cancel_appointment(appt_id):
    current_user_id = int(get_jwt_identity())
    appt = Appointment.query.get_or_404(appt_id)

    appt.status = 'cancelled'
    db.session.commit()
    log_access(current_user_id, 'DELETE', 'Appointment', appt_id, 'Annulation')
    return jsonify({'message': 'Rendez-vous annulé'}), 200
