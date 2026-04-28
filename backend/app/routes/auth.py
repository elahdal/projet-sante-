from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token, create_refresh_token,
    jwt_required, get_jwt_identity, get_jwt
)
from ..extensions import db
from ..models.user import User
from ..models.consent import Consent
from ..utils.encryption import encrypt
from ..utils.audit import log_access

auth_bp = Blueprint('auth', __name__)

# TODO: remplacer par Redis en prod, la pour l'instant ca marche en memoire
_blocklist: set = set()


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    required = ['email', 'password', 'first_name', 'last_name']
    if not all(k in data for k in required):
        return jsonify({'error': 'Champs obligatoires manquants'}), 400

    if User.query.filter_by(email=data['email'].lower()).first():
        return jsonify({'error': 'Email déjà utilisé'}), 409

    if not data.get('consent', False):
        return jsonify({'error': 'Le consentement Loi 25 est obligatoire'}), 400

    user = User(
        email=data['email'].lower(),
        role='patient',
        consent_given=True,
        consent_date=datetime.now(timezone.utc)
    )
    user.set_password(data['password'])

    # chiffrement AES-256 des données personnelles avant sauvegarde
    user.first_name_enc = encrypt(data['first_name'])
    user.last_name_enc  = encrypt(data['last_name'])

    if data.get('date_of_birth'):
        user.date_of_birth_enc = encrypt(data['date_of_birth'])
    if data.get('phone'):
        user.phone_enc = encrypt(data['phone'])
    if data.get('address'):
        user.address_enc = encrypt(data['address'])
    if data.get('ramq'):
        user.ramq_enc = encrypt(data['ramq'])

    db.session.add(user)
    db.session.flush()

    consent = Consent(
        patient_id=user.id,
        ip_address=request.remote_addr,
        policy_text='Consentement Loi 25 – collecte données de santé'
    )
    db.session.add(consent)
    db.session.commit()

    log_access(user.id, 'CREATE', 'User', user.id, 'Inscription patient')

    access_token  = create_access_token(identity=str(user.id),
                                        additional_claims={'role': user.role})
    refresh_token = create_refresh_token(identity=str(user.id))

    return jsonify({
        'access_token':  access_token,
        'refresh_token': refresh_token,
        'user': {'id': user.id, 'email': user.email, 'role': user.role},
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}

    if not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Email et mot de passe requis'}), 400

    user = User.query.filter_by(email=data['email'].lower(), is_active=True).first()
    if not user or not user.check_password(data['password']):
        return jsonify({'error': 'Identifiants invalides'}), 401

    log_access(user.id, 'LOGIN', 'User', user.id, 'Connexion réussie')

    # access token 15min, refresh 7j - exigence loi 25
    access_token  = create_access_token(identity=str(user.id),
                                        additional_claims={'role': user.role})
    refresh_token = create_refresh_token(identity=str(user.id))

    return jsonify({
        'access_token':  access_token,
        'refresh_token': refresh_token,
        'user': {'id': user.id, 'email': user.email, 'role': user.role},
    }), 200


@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    identity = get_jwt_identity()
    user = User.query.get(int(identity))
    if not user:
        return jsonify({'error': 'Utilisateur introuvable'}), 404

    access_token = create_access_token(identity=identity,
                                       additional_claims={'role': user.role})
    return jsonify({'access_token': access_token}), 200


@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    jti = get_jwt()['jti']
    _blocklist.add(jti)
    user_id = int(get_jwt_identity())
    log_access(user_id, 'LOGOUT', 'User', user_id, 'Déconnexion')
    return jsonify({'message': 'Déconnexion réussie'}), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    from ..utils.encryption import decrypt
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)

    # je dois pas oublier à gerer le cas ou le dechiffrement echoue proprement
    def dec(v):
        try:
            return decrypt(v) if v else None
        except Exception:
            return None

    log_access(user_id, 'READ', 'User', user_id)

    return jsonify({
        'id':            user.id,
        'email':         user.email,
        'role':          user.role,
        'first_name':    dec(user.first_name_enc),
        'last_name':     dec(user.last_name_enc),
        'date_of_birth': dec(user.date_of_birth_enc),
        'phone':         dec(user.phone_enc),
        'address':       dec(user.address_enc),
        'ramq':          dec(user.ramq_enc),
        'consent_given': user.consent_given,
    }), 200


@auth_bp.route('/me', methods=['PUT'])
@jwt_required()
def update_me():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    data = request.get_json()

    if 'first_name'    in data: user.first_name_enc    = encrypt(data['first_name'])
    if 'last_name'     in data: user.last_name_enc     = encrypt(data['last_name'])
    if 'date_of_birth' in data: user.date_of_birth_enc = encrypt(data['date_of_birth'])
    if 'phone'         in data: user.phone_enc         = encrypt(data['phone'])
    if 'address'       in data: user.address_enc       = encrypt(data['address'])
    if 'ramq'          in data: user.ramq_enc          = encrypt(data['ramq'])

    db.session.commit()
    log_access(user_id, 'UPDATE', 'User', user_id, 'Mise à jour profil')
    return jsonify({'message': 'Profil mis à jour'}), 200
