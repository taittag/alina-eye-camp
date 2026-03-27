from typing import Any
from config import settings

_firebase_app = None
_firestore_client = None


def get_firestore():
    """Return a Firestore client, initialising Firebase if needed. Returns None if unavailable."""
    global _firebase_app, _firestore_client
    if _firestore_client:
        return _firestore_client
    if not settings.FIREBASE_CREDENTIALS_PATH or not settings.FIREBASE_PROJECT_ID:
        return None
    try:
        import firebase_admin
        from firebase_admin import credentials, firestore as fb_firestore

        if not _firebase_app:
            cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH)
            _firebase_app = firebase_admin.initialize_app(
                cred, {"projectId": settings.FIREBASE_PROJECT_ID}
            )
        _firestore_client = fb_firestore.client()
        return _firestore_client
    except Exception as e:
        print(f"[Firestore] Init failed: {e}")
        return None


def sync_record(collection: str, doc_id: str, data: dict) -> bool:
    """
    Upsert a document in Firestore.
    Returns True on success, False on failure or when Firestore is not configured.
    """
    db = get_firestore()
    if not db:
        return False
    try:
        db.collection(collection).document(doc_id).set(data, merge=True)
        return True
    except Exception as e:
        print(f"[Firestore] Sync failed {collection}/{doc_id}: {e}")
        return False
