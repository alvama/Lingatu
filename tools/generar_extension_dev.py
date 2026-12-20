"""Genera una copia DEV de extension/ en dev-build/ para probarla sin publicar.

Copia extension/ a dev-build/ (borrando antes solo esa carpeta), marca el
manifiesto con version_name y el hash corto de git (sin cambiar version),
antepone "[DEV] " al nombre en todos los _locales y escribe LEEME-DEV.txt.
No modifica extension/ ni instala nada; dev-build/ está ignorada por git.
"""
import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXT_DIR = ROOT / "extension"
DEV_DIR = ROOT / "dev-build"

EXCLUDE_NAMES = {".DS_Store", "Thumbs.db", "desktop.ini"}

LEEME_DEV = """Lingatu Connector en versión DEV: copia generada desde extension/ por tools/generar_extension_dev.py, solo para pruebas.
Cárgala sin empaquetar en chrome://extensions con «Modo desarrollador → Cargar descomprimida» eligiendo la carpeta dev-build/.
Úsala solo en un perfil de pruebas de Chrome; no sustituye a la extensión publicada.
"""


def git_short_hash():
    try:
        result = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
    except OSError:
        return "local"
    short_hash = result.stdout.strip()
    if result.returncode != 0 or not short_hash:
        return "local"
    return short_hash


def mark_manifest(dev_dir, version_hash):
    manifest_path = dev_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    version = manifest["version"]
    manifest["version_name"] = f"{version}-dev+{version_hash}"
    manifest_path.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )


def mark_locales_ext_name(dev_dir):
    for messages_path in sorted((dev_dir / "_locales").glob("*/messages.json")):
        messages = json.loads(messages_path.read_text(encoding="utf-8"))
        if "extName" in messages and "message" in messages["extName"]:
            if not messages["extName"]["message"].startswith("[DEV] "):
                messages["extName"]["message"] = "[DEV] " + messages["extName"]["message"]
        messages_path.write_text(
            json.dumps(messages, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )


def main():
    if DEV_DIR.exists():
        shutil.rmtree(DEV_DIR)

    shutil.copytree(EXT_DIR, DEV_DIR, ignore=shutil.ignore_patterns(*EXCLUDE_NAMES))
    mark_manifest(DEV_DIR, git_short_hash())
    mark_locales_ext_name(DEV_DIR)
    (DEV_DIR / "LEEME-DEV.txt").write_text(LEEME_DEV, encoding="utf-8")

    print(f"Creado: {DEV_DIR}")


if __name__ == "__main__":
    main()
