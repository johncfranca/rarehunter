#!/usr/bin/env python3
"""Recover only missing RARE HUNTER card images with strict YGOPRODeck matching."""
import json
import os
import re
import sys
import time
import unicodedata
import urllib.request
from pathlib import Path
from io import BytesIO

from PIL import Image, ImageFile

ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / "basededados" / "cartamestre.json"
ART_JS = ROOT / "basededados" / "card-art.js"
IMAGE_DIR = ROOT / "imagens" / "cartas"
REPORT = ROOT / "docs" / "ARTES-YGOPRO-RELATORIO.json"
API_URL = "https://db.ygoprodeck.com/api/v7/cardinfo.php"
ImageFile.LOAD_TRUNCATED_IMAGES = False

def normalize(value):
    value = unicodedata.normalize("NFKD", str(value or ""))
    value = "".join(ch for ch in value if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]+", "", value.lower())

def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": "RARE-HUNTER-TCG-Art-Recovery/1.0"})
    with urllib.request.urlopen(req, timeout=90) as response:
        return json.loads(response.read().decode("utf-8"))

def read_local_map():
    source = ART_JS.read_text(encoding="utf-8")
    match = re.search(r"const LOCAL = (\{.*?\});\s*const GOD_IDS", source, re.S)
    if not match:
        raise RuntimeError("Não foi possível localizar o mapa LOCAL em basededados/card-art.js")
    return source, json.loads(match.group(1)), match

def local_file_for_map(relative):
    # card-art.js is inside basededados; its paths are relative to that folder.
    return (ROOT / "basededados" / relative).resolve()

def card_file_ids(local_map):
    found = set()
    for card_id, relative in local_map.items():
        if local_file_for_map(relative).is_file():
            found.add(int(card_id))
    if IMAGE_DIR.exists():
        for path in IMAGE_DIR.iterdir():
            match = re.match(r"^0*(\d+)(?:-ALT\d+)?\.(?:jpe?g|png|webp)$", path.name, re.I)
            if match and path.is_file():
                found.add(int(match.group(1)))
    return found

def card_stats(card):
    return int(card.get("Attack", 0) or 0), int(card.get("Defense", 0) or 0)

def ygo_stats(card):
    return int(card.get("atk", 0) or 0), int(card.get("def", 0) or 0)

def main():
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    master = json.loads(MASTER.read_text(encoding="utf-8"))
    art_source, local_map, local_match = read_local_map()
    present = card_file_ids(local_map)
    missing = [c for c in master if int(c.get("Id", 0) or 0) > 0 and int(c["Id"]) not in present]

    print(f"Cartas cadastradas: {len(master)}")
    print(f"Com arte local: {len(present)}")
    print(f"Para verificar: {len(missing)}")
    print("Baixando índice oficial do YGOPRODeck...")
    api = get_json(API_URL)
    ygo_cards = api.get("data", [])
    by_name = {}
    for card in ygo_cards:
        by_name.setdefault(normalize(card.get("name")), []).append(card)

    recovered, skipped, failures = [], [], []
    for index, card in enumerate(missing, 1):
        card_id = int(card["Id"])
        name = str(card.get("Name", "")).strip()
        key = normalize(name)
        target_stats = card_stats(card)
        candidates = [candidate for candidate in by_name.get(key, [])
                      if ygo_stats(candidate) == target_stats and candidate.get("card_images")]
        if not candidates:
            skipped.append({
                "id": card_id, "name": name, "attack": target_stats[0], "defense": target_stats[1],
                "reason": "Sem correspondência exata de nome + ATK/DEF no YGOPRODeck"
            })
            continue

        candidate = candidates[0]
        image = candidate["card_images"][0]
        image_url = image.get("image_url")
        if not image_url:
            skipped.append({"id": card_id, "name": name, "reason": "Correspondência sem imagem completa"})
            continue

        destination = IMAGE_DIR / f"{card_id:04d}.webp"
        try:
            req = urllib.request.Request(image_url, headers={"User-Agent": "RARE-HUNTER-TCG-Art-Recovery/1.0"})
            with urllib.request.urlopen(req, timeout=45) as response:
                raw = response.read()
                content_type = response.headers.get("Content-Type", "")
            if not content_type.startswith("image/") or len(raw) < 4000:
                raise ValueError(f"Resposta não parece uma imagem válida ({content_type}, {len(raw)} bytes)")
            with Image.open(BytesIO(raw)) as source:
                source.load()
                if source.width < 250 or source.height < 350:
                    raise ValueError(f"Resolução insuficiente: {source.width}x{source.height}")
                converted = source.convert("RGB")
                converted.save(destination, "WEBP", quality=90, method=6)
                dimensions = [source.width, source.height]
            local_map[str(card_id)] = f"../imagens/cartas/{card_id:04d}.webp"
            recovered.append({
                "id": card_id, "name": name, "ygoprodeck_id": candidate.get("id"),
                "matched_name": candidate.get("name"), "attack": target_stats[0], "defense": target_stats[1],
                "source_url": image_url, "file": f"imagens/cartas/{card_id:04d}.webp",
                "source_dimensions": dimensions, "webp_bytes": destination.stat().st_size
            })
            print(f"[{index}/{len(missing)}] OK {card_id} - {name} ({dimensions[0]}x{dimensions[1]})")
        except Exception as exc:
            failures.append({"id": card_id, "name": name, "source_url": image_url, "error": str(exc)})
            if destination.exists():
                destination.unlink()
            print(f"[{index}/{len(missing)}] ERRO {card_id} - {name}: {exc}", file=sys.stderr)
        time.sleep(0.12)

    new_map = json.dumps(local_map, ensure_ascii=False, separators=(",", ":"))
    updated_art = art_source[:local_match.start(1)] + new_map + art_source[local_match.end(1):]
    ART_JS.write_text(updated_art, encoding="utf-8")

    report = {
        "source": "YGOPRODeck API v7",
        "matching_policy": "Exact normalized card name AND exact ATK/DEF; no fuzzy matching; no replacement of existing local art.",
        "total_registered": len(master),
        "already_local_before_run": len(present),
        "checked_missing": len(missing),
        "recovered": len(recovered),
        "skipped_no_exact_match": len(skipped),
        "download_failures": len(failures),
        "recovered_cards": recovered,
        "skipped_cards": skipped,
        "failed_downloads": failures
    }
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as out:
            out.write("# Recuperação de artes YGOPRODeck\n\n")
            out.write(f"- Cartas verificadas: **{len(missing)}**\n")
            out.write(f"- Artes recuperadas: **{len(recovered)}**\n")
            out.write(f"- Sem correspondência exata: **{len(skipped)}**\n")
            out.write(f"- Falhas de download/conversão: **{len(failures)}**\n\n")
            out.write("Apenas correspondências exatas de nome e ATK/DEF foram importadas. Artes locais existentes foram preservadas.\n")
    print(f"RESULTADO: {len(recovered)} recuperadas; {len(skipped)} sem correspondência exata; {len(failures)} falhas.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
