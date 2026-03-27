#!/usr/bin/env python3
"""Backup SQLite database with timestamp"""
import shutil
import sys
from pathlib import Path
from datetime import datetime

sys.path.insert(0, str(Path(__file__).parent.parent / "server"))
from config import settings

def main():
    db_path = Path(settings.DB_PATH)
    if not db_path.exists():
        print(f"DB not found: {db_path}")
        sys.exit(1)

    backup_dir = db_path.parent / "backups"
    backup_dir.mkdir(exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_path = backup_dir / f"alina_camp_{timestamp}.db"
    shutil.copy2(db_path, backup_path)
    print(f"✅ Backed up to: {backup_path}")

if __name__ == "__main__":
    main()
