import os
import sqlite3
import time
from pathlib import Path
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = BASE_DIR / "coffee.db"
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"

COFFEE_METADATA = {
    "Espresso": {
        "image": "/images/espresso.jpg",
        "notes": "Dark cacao, toasted hazelnut, velvety crema",
        "style": "Single Origin Shot",
    },
    "Cappuccino": {
        "image": "/images/cappuccino.jpg",
        "notes": "Rich espresso balanced with steamed milk foam",
        "style": "Classic Milk Espresso",
    },
    "Pour Over V60": {
        "image": "/images/pour-over.jpg",
        "notes": "Bergamot, honeyed stone fruit, crisp finish",
        "style": "Hand-Brewed Filter",
    },
    "Iced Oat Latte": {
        "image": "/images/iced-oat-latte.jpg",
        "notes": "Caramelized double ristretto over chilled oat milk",
        "style": "Chilled Espresso",
    },
    "Cold Brew": {
        "image": "/images/cold-brew.jpg",
        "notes": "18-hour steep with bittersweet chocolate depth",
        "style": "Slow-Steeped Iced",
    },
    "Flat White": {
        "image": "/images/flat-white.jpg",
        "notes": "Silky micro-foam folded over double espresso",
        "style": "Velvet Milk Espresso",
    },
}

DEFAULT_COFFEES = list(COFFEE_METADATA.keys())


def serialize_item(row: sqlite3.Row) -> dict:
    """Convert an items table row into an API JSON object."""
    meta = COFFEE_METADATA.get(
        row["name"],
        {
            "image": "/images/espresso.png",
            "notes": "House specialty roast",
            "style": "Artisan Brew",
        },
    )
    return {
        "id": row["id"],
        "name": row["name"],
        "votes": row["votes"],
        "image": meta["image"],
        "notes": meta["notes"],
        "style": meta["style"],
    }


def get_connection(db_path: str) -> sqlite3.Connection:
    """Open a SQLite connection configured for concurrent writes."""
    conn = sqlite3.connect(db_path, timeout=30.0, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 30000;")
    return conn


def init_db(db_path: str) -> None:
    """Create the items table and seed default coffees if empty."""
    conn = get_connection(db_path)
    try:
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute("BEGIN IMMEDIATE")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                votes INTEGER NOT NULL DEFAULT 0
            )
            """
        )
        existing_count = conn.execute("SELECT COUNT(*) FROM items").fetchone()[0]
        if existing_count == 0:
            conn.executemany(
                "INSERT INTO items (name, votes) VALUES (?, 0)",
                [(name,) for name in DEFAULT_COFFEES],
            )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()


def create_app(test_config: dict | None = None) -> Flask:
    """Create and configure the Flask application."""
    static_folder = str(FRONTEND_DIST_DIR) if FRONTEND_DIST_DIR.exists() else None
    app = Flask(__name__, static_folder=static_folder, static_url_path="")
    CORS(app)

    db_path = os.environ.get("COFFEE_DB_PATH", str(DEFAULT_DB_PATH))
    app.config["DATABASE"] = db_path
    if test_config:
        app.config.update(test_config)

    init_db(app.config["DATABASE"])

    @app.get("/health")
    def health():
        return jsonify({"status": "ok"}), 200

    @app.get("/items")
    def get_items():
        db_file = app.config["DATABASE"]
        conn = get_connection(db_file)
        try:
            try:
                rows = conn.execute(
                    "SELECT id, name, votes FROM items ORDER BY votes DESC, id ASC"
                ).fetchall()
            except sqlite3.OperationalError as exc:
                if "no such table" in str(exc).lower():
                    conn.close()
                    init_db(db_file)
                    conn = get_connection(db_file)
                    rows = conn.execute(
                        "SELECT id, name, votes FROM items ORDER BY votes DESC, id ASC"
                    ).fetchall()
                else:
                    raise
            return jsonify([serialize_item(row) for row in rows]), 200
        finally:
            conn.close()

    @app.post("/items/<item_id>/vote")
    def vote_item(item_id: str):
        try:
            parsed_id = int(item_id)
        except ValueError:
            return jsonify({"error": "Coffee item not found"}), 404

        if parsed_id <= 0:
            return jsonify({"error": "Coffee item not found"}), 404

        max_attempts = 5
        for attempt in range(max_attempts):
            conn = get_connection(app.config["DATABASE"])
            try:
                conn.execute("BEGIN IMMEDIATE")
                cursor = conn.execute(
                    "UPDATE items SET votes = votes + 1 WHERE id = ?",
                    (parsed_id,),
                )
                if cursor.rowcount == 0:
                    conn.execute("ROLLBACK")
                    return jsonify({"error": "Coffee item not found"}), 404

                row = conn.execute(
                    "SELECT id, name, votes FROM items WHERE id = ?",
                    (parsed_id,),
                ).fetchone()
                conn.execute("COMMIT")
                return jsonify(serialize_item(row)), 200
            except sqlite3.OperationalError as exc:
                try:
                    conn.execute("ROLLBACK")
                except sqlite3.Error:
                    pass
                if "locked" in str(exc).lower() and attempt < max_attempts - 1:
                    time.sleep(0.02 * (attempt + 1))
                    continue
                raise
            except Exception:
                try:
                    conn.execute("ROLLBACK")
                except sqlite3.Error:
                    pass
                raise
            finally:
                conn.close()

        return jsonify({"error": "Database busy, please retry"}), 503

    @app.errorhandler(404)
    def handle_404(_error):
        return jsonify({"error": "Resource not found"}), 404

    if static_folder:
        @app.get("/")
        def serve_index():
            return send_from_directory(static_folder, "index.html")

    return app


if __name__ == "__main__":
    application = create_app()
    port = int(os.environ.get("PORT", "5000"))
    application.run(host="127.0.0.1", port=port, debug=False, threaded=True)
