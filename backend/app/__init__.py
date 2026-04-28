from flask import Flask
from .config import Config
from .extensions import db, migrate, jwt, cors


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config['CORS_ORIGINS']}})

    # import des modeles - pas sure si l ordre compte ici a verifier
    from .models import user, appointment, medication, observation, audit_log, consent  # noqa

    from .routes.auth import auth_bp
    from .routes.patients import patients_bp
    from .routes.appointments import appointments_bp
    from .routes.medications import medications_bp
    from .routes.observations import observations_bp
    from .routes.health import health_bp

    app.register_blueprint(auth_bp,          url_prefix='/api/auth')
    app.register_blueprint(patients_bp,      url_prefix='/api/Patient')
    app.register_blueprint(appointments_bp,  url_prefix='/api/Appointment')
    app.register_blueprint(medications_bp,   url_prefix='/api/MedicationRequest')
    app.register_blueprint(observations_bp,  url_prefix='/api/Observation')
    app.register_blueprint(health_bp)

    return app
