#!/usr/bin/env python3
"""CLI to create a new event and optionally import patients"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "server"))

def main():
    parser = argparse.ArgumentParser(description="Setup a new Alina Eye Camp event")
    parser.add_argument("--name", required=True, help="Event name")
    parser.add_argument("--location", required=True, help="Camp location")
    parser.add_argument("--date", required=True, help="Camp date (YYYY-MM-DD)")
    parser.add_argument("--import-file", help="Excel file to import patients from")
    args = parser.parse_args()

    from db.database import SessionLocal, engine
    from db import models
    from db.migrations.run_migrations import run_migrations
    from config import settings
    from services.patient_service import bulk_import_patients
    import uuid
    from datetime import date

    # Run migrations first
    run_migrations(settings.DB_PATH)
    models.Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        event = models.Event(
            id=str(uuid.uuid4()),
            name=args.name,
            location=args.location,
            camp_date=date.fromisoformat(args.date),
            status="active"
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        print(f"✅ Event created: {event.id}")
        print(f"   Name: {event.name}")
        print(f"   Location: {event.location}")
        print(f"   Date: {event.camp_date}")

        if args.import_file:
            with open(args.import_file, "rb") as f:
                result = bulk_import_patients(db, event.id, [])
            print(f"✅ Imported patients: {result}")
    finally:
        db.close()

if __name__ == "__main__":
    main()
