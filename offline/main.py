import hmac
import os
import secrets
import sys
from urllib.parse import unquote

import webview
from flask import Flask, abort, jsonify, render_template, request

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
GUI_DIR = os.path.join(BASE_DIR, "gui")

server = Flask(__name__, static_folder=os.path.join(GUI_DIR, "assets"), static_url_path="/assets",
               template_folder=GUI_DIR)
server.config["MAX_CONTENT_LENGTH"] = 64 * 1024 * 1024

# new token every launch, required to save
TOKEN = secrets.token_urlsafe(32)
# blocks dns rebinding
ALLOWED_HOSTS = {"127.0.0.1", "localhost"}
CSP = ("default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; "
       "connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")


@server.before_request
def guard():
    if request.host.split(":")[0] not in ALLOWED_HOSTS:
        abort(403)
    if request.method not in ("GET", "HEAD"):
        supplied = request.headers.get("X-Mono-Token", "").encode("utf-8", "replace")
        if not hmac.compare_digest(supplied, TOKEN.encode()):
            abort(403)


@server.after_request
def add_headers(response):
    response.headers["Cache-Control"] = "no-store"
    response.headers["Content-Security-Policy"] = CSP
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


@server.route("/")
def index():
    return render_template("index.html", token=TOKEN)


def choose_file(name):
    picked = webview.windows[0].create_file_dialog(webview.FileDialog.SAVE, save_filename=name)
    if not picked:
        return None
    return picked if isinstance(picked, str) else picked[0]


@server.route("/save", methods=["POST"])
def save():
    photo = request.get_data()
    if not photo.startswith(b"\xff\xd8\xff"):
        abort(400)
    name = unquote(request.headers.get("X-Mono-Name", "")).replace("\\", "/").split("/")[-1]
    path = choose_file(name or "mono.jpg")
    if not path:
        return jsonify({"status": "cancel"})
    # written next to the target first, so a full disk can't leave half a photo
    part = f"{path}.part"
    try:
        with open(part, "wb") as file:
            file.write(photo)
        os.replace(part, path)
    except OSError:
        if os.path.exists(part):
            os.remove(part)
        return jsonify({"status": "error"})
    return jsonify({"status": "saved"})


def main():
    webview.create_window("mono", server, width=1100, height=660, min_size=(360, 560), background_color="#000000",
                          text_select=True)
    webview.start(gui="qt" if sys.platform.startswith("linux") else None, icon=os.path.join(GUI_DIR, "icon.png"))


if __name__ == "__main__":
    main()
