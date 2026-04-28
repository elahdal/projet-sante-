import base64
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from flask import current_app


def _get_key() -> bytes:
    raw = current_app.config.get('ENCRYPTION_KEY', '')
    key = base64.b64decode(raw + '==')  # pad for safety
    return key[:32]  # AES-256 needs 32 bytes


def encrypt(plaintext: str) -> str:
    """AES-256-GCM encrypt, returns base64(nonce+ciphertext)."""
    if not plaintext:
        return plaintext
    key = _get_key()
    nonce = os.urandom(12)
    aesgcm = AESGCM(key)
    ct = aesgcm.encrypt(nonce, plaintext.encode(), None)
    return base64.b64encode(nonce + ct).decode()


def decrypt(token: str) -> str:
    """AES-256-GCM decrypt."""
    if not token:
        return token
    key = _get_key()
    data = base64.b64decode(token)
    nonce, ct = data[:12], data[12:]
    aesgcm = AESGCM(key)
    return aesgcm.decrypt(nonce, ct, None).decode()
