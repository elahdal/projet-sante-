"""Utilitaires de validation FHIR R4 simplifié."""

FHIR_STATUS_APPOINTMENT = ['proposed', 'pending', 'booked', 'arrived', 'fulfilled', 'cancelled', 'noshow']
FHIR_STATUS_MEDICATION = ['active', 'on-hold', 'cancelled', 'completed', 'stopped']
FHIR_STATUS_OBSERVATION = ['registered', 'preliminary', 'final', 'amended', 'corrected', 'cancelled']


def validate_appointment_status(status: str) -> bool:
    return status in FHIR_STATUS_APPOINTMENT


def validate_medication_status(status: str) -> bool:
    return status in FHIR_STATUS_MEDICATION


def validate_observation_status(status: str) -> bool:
    return status in FHIR_STATUS_OBSERVATION
