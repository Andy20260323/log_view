"""Flask app: serves frontend, health check, and log files from ./logs."""

from pathlib import Path

from flask import Flask, abort, jsonify, send_from_directory

ROOT = Path(__file__).resolve().parent
FRONTEND = ROOT.parent / "frontend"
LOGS_DIR = ROOT.parent / "logs"
MAX_LOG_BYTES = 2 * 1024 * 1024

app = Flask(__name__, static_folder=str(FRONTEND), static_url_path="")


def _resolved_log_file(name: str) -> Path | None:
    if not name or name != Path(name).name:
        return None
    candidate = (LOGS_DIR / name).resolve()
    try:
        candidate.relative_to(LOGS_DIR.resolve())
    except ValueError:
        return None
    if not candidate.is_file():
        return None
    return candidate


@app.get("/")
def index():
    return send_from_directory(FRONTEND, "index.html")


@app.get("/api/openapi.json")
def openapi_spec():
    return send_from_directory(ROOT, "openapi.json", mimetype="application/json")


@app.get("/api/docs")
def openapi_docs():
    return send_from_directory(ROOT, "openapi_ui.html")


@app.get("/api/health")
def health():
    return jsonify(status="ok")


@app.get("/api/logs")
def list_logs():
    if not LOGS_DIR.is_dir():
        return jsonify(logs=[])
    items = []
    for p in sorted(LOGS_DIR.iterdir(), key=lambda x: x.name.lower()):
        if p.is_file():
            st = p.stat()
            items.append({"name": p.name, "size": st.st_size})
    return jsonify(logs=items)


@app.get("/api/logs/<name>")
def get_log(name: str):
    path = _resolved_log_file(name)
    if path is None:
        abort(404)
    size = path.stat().st_size
    if size > MAX_LOG_BYTES:
        return jsonify(
            error="file_too_large",
            message=f"日志超过 {MAX_LOG_BYTES // (1024 * 1024)} MB，暂不支持在此查看。",
            size=size,
        ), 413
    text = path.read_text(encoding="utf-8", errors="replace")
    return jsonify(name=name, content=text, size=size)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
