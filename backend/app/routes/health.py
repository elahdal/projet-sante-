from datetime import datetime, timezone
from flask import Blueprint, jsonify
from ..extensions import db

health_bp = Blueprint('health', __name__)


@health_bp.route('/health', methods=['GET'])
def health_check():
    try:
        db.session.execute(db.text('SELECT 1'))
        db_status = 'ok'
    except Exception as e:
        # pas sure quoi faire avec l'erreur ici pour l instant juste print
        print(f"DB error: {e}")
        db_status = 'error'

    return jsonify({
        'status': 'ok' if db_status == 'ok' else 'degraded',
        'timestamp': datetime.now(timezone.utc).isoformat(),
        'version': '1.0.0',
        'components': {
            'database': db_status,
            'api': 'ok',
        },
        'uptime': 'running',
    }), 200
