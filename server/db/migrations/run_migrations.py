import sqlite3
import os
import glob
from pathlib import Path


def run_migrations(db_path: str):
    migrations_dir = Path(__file__).parent
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    # Create migrations tracking table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS _migrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT UNIQUE NOT NULL,
            applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Get applied migrations
    cursor.execute("SELECT filename FROM _migrations")
    applied = {row[0] for row in cursor.fetchall()}

    # Run pending migrations in order
    sql_files = sorted(glob.glob(str(migrations_dir / "*.sql")))
    for sql_file in sql_files:
        filename = os.path.basename(sql_file)
        if filename not in applied:
            with open(sql_file) as f:
                sql = f.read()
            cursor.executescript(sql)
            cursor.execute("INSERT INTO _migrations (filename) VALUES (?)", (filename,))
            print(f"Applied migration: {filename}")

    conn.commit()
    conn.close()


if __name__ == "__main__":
    import sys
    sys.path.insert(0, str(Path(__file__).parent.parent.parent))
    from config import settings
    run_migrations(settings.DB_PATH)
