#!/usr/bin/env python3
"""Prepare and package approved public YEVMİYE narration from ElevenLabs."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import runpy
import subprocess
import tempfile


MODEL = "eleven_multilingual_v2"
VOICE = "baris"
PART_LIMIT = 8500
TEMPO = 1.20
ATTRIBUTION = {
    "model": f"elevenlabs/{MODEL}",
    "model_url": "https://elevenlabs.io/docs/overview/models",
    "license": "ElevenLabs kullanım koşulları",
    "license_url": "https://elevenlabs.io/terms-of-use",
    "voice": VOICE,
    "synthetic": True,
    "synthetic_only": True,
    "tempo_multiplier": TEMPO,
}
reader = runpy.run_path(str(Path(__file__).with_name("yevmiye-ses.py")))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def audio_chapters(extracted):
    opening, *rest = extracted
    if opening["label"] != "Takvim ve gökyüzü":
        raise ValueError("Günün takvim ve gökyüzü bölümü bulunamadı.")
    faith = [rest.pop(0)] if rest and rest[0]["label"] == "İnanç takvimi" else []
    agenda = next((i for i, chapter in enumerate(rest) if chapter["kind"] == "gundem"), None)
    if agenda is None or agenda == 0:
        raise ValueError("Sayının saha veya Gündem bölümü bulunamadı.")
    history = next((chapter for chapter in rest[agenda + 1:] if chapter["kind"] == "nostaljik"), None)
    if history is None:
        raise ValueError("Sayının Nostalji bölümü bulunamadı.")
    return [
        {**opening, "label": "Açılış"},
        *faith,
        {
            "kind": "saha",
            "label": "Denizden, Havadan · Bugünün Sahası",
            "blocks": [block for chapter in rest[:agenda] for block in chapter["blocks"]],
        },
        {**rest[agenda], "label": "Mesleğin Gündemi"},
        {**history, "label": "Nostalji"},
    ]


def chapter_parts(blocks):
    paragraphs = []
    for paragraph, _ in blocks:
        paragraph = re.sub(r"\b60\.\s*Yıl\s+Parkı\b", "Altmışıncı Yıl Parkı", paragraph, flags=re.IGNORECASE)
        if len(paragraph) > PART_LIMIT:
            paragraphs.extend(reader["speech_pieces"](paragraph, PART_LIMIT))
        else:
            paragraphs.append(paragraph)
    parts, current = [], ""
    for paragraph in paragraphs:
        if current and len(current) + len(paragraph) + 2 > PART_LIMIT:
            parts.append(current)
            current = ""
        current = current + "\n\n" + paragraph if current else paragraph
    if current:
        parts.append(current)
    return parts


def prepare_issue(issue):
    source_sha256 = digest(issue)
    day, extracted = reader["extract"](issue)
    if digest(issue) != source_sha256:
        raise ValueError("HTML hazırlanırken değişti. Güncel dosyadan yeniden hazırlayın.")
    plan = {"tarih": day, "source_sha256": source_sha256, "model": MODEL, "voice": VOICE, "chapters": []}
    texts = {}
    for number, chapter in enumerate(audio_chapters(extracted), 1):
        parts = chapter_parts(chapter["blocks"])
        if not parts:
            raise ValueError(f"Okuma metni boş: {chapter['label']}")
        entries = []
        for index, part in enumerate(parts, 1):
            stem = f"{number:02d}" if len(parts) == 1 else f"{number:02d}-{index:02d}"
            payload = part.encode("utf-8")
            filename = f"{stem}.txt"
            entries.append({
                "text_file": filename,
                "text_sha256": hashlib.sha256(payload).hexdigest(),
                "audio_file": f"{stem}.mp3",
                "characters": len(part),
            })
            texts[filename] = payload
        plan["chapters"].append({"kind": chapter["kind"], "label": chapter["label"], "parts": entries})
    return plan, texts


def prepare(args):
    plan, texts = prepare_issue(args.issue)
    args.work.mkdir(parents=True, exist_ok=True)
    for filename, payload in texts.items():
        (args.work / filename).write_bytes(payload)
    write_json(args.work / "plan.json", plan)
    print(f"{plan['tarih']} · {len(plan['chapters'])} bölüm · {len(texts)} ses isteği")


def verified_parts(work, plan):
    receipt = json.loads((work / "verified.json").read_text(encoding="utf-8"))
    if any(receipt.get(key) != plan[key] for key in ("source_sha256", "model", "voice")):
        raise ValueError("Doğrulama kaydı güncel sayı, model ve sesle eşleşmiyor.")
    parts = receipt["parts"]
    by_name = {part["file"]: part for part in parts}
    expected = {part["audio_file"]: part for chapter in plan["chapters"] for part in chapter["parts"]}
    if len(parts) != len(by_name) or by_name.keys() != expected.keys():
        raise ValueError("MP3 doğrulama kayıtları planla bire bir eşleşmeli.")
    generation_ids = [part.get("generation_id") for part in parts]
    if any(not isinstance(generation, str) or not generation.strip() for generation in generation_ids):
        raise ValueError("Her MP3 için bir ElevenLabs üretim kimliği gerekli.")
    if len({generation.strip() for generation in generation_ids}) != len(parts):
        raise ValueError("Aynı ElevenLabs üretimi birden çok parçada kullanılmış.")
    for name, part in expected.items():
        evidence = by_name[name]
        if (evidence.get("text_sha256") != part["text_sha256"] or
                digest(work / name) != evidence.get("sha256")):
            raise ValueError(f"Ses üretim kaydı, okuma metni veya MP3 eşleşmiyor: {name}")
    return by_name


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-y", *map(str, args)], check=True)


def verified_mp3(path):
    stat = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "a", "-show_entries",
        "stream=codec_name,channels,sample_rate", "-of", "json", str(path),
    ], text=True)
    if json.loads(stat)["streams"] != [{"codec_name": "mp3", "sample_rate": "24000", "channels": 1}]:
        raise ValueError(f"MP3 biçimi, örnekleme veya kanal sayısı geçersiz: {path.name}")
    ffmpeg("-i", path, "-map", "0:a:0", "-f", "null", "-")
    duration = reader["mp3_duration"](path)
    if not 1 <= duration < 3600:
        raise ValueError(f"Geçersiz MP3 süresi: {path.name}")
    return round(duration, 2)


def encode_chapter(parts, work, stage, target, evidence):
    inputs = []
    for part in parts:
        name = part["audio_file"]
        source = stage / f"input-{name}"
        source.write_bytes((work / name).read_bytes())
        if digest(source) != evidence[name]["sha256"]:
            raise ValueError(f"MP3 paketleme sırasında değişti: {name}")
        codec = subprocess.check_output([
            "ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries",
            "stream=codec_name", "-of", "default=nw=1:nk=1", str(source),
        ], text=True).strip()
        if codec != "mp3" or reader["mp3_duration"](source) < 1:
            raise ValueError(f"Geçerli bir ElevenLabs MP3 kaydı bekleniyor: {name}")
        wav = source.with_suffix(".wav")
        ffmpeg("-i", source, "-map", "0:a:0", "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", wav)
        inputs.append("file '" + wav.name + "'")
    playlist = stage / "parts.txt"
    playlist.write_text("\n".join(inputs) + "\n", encoding="ascii")
    ffmpeg(
        "-f", "concat", "-safe", "1", "-i", playlist, "-map", "0:a:0",
        "-af", f"atempo={TEMPO},loudnorm=I=-19:TP=-2:LRA=8",
        "-ar", "24000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "64k", target,
    )


def package(args):
    plan, texts = prepare_issue(args.issue)
    if json.loads((args.work / "plan.json").read_text(encoding="utf-8")) != plan:
        raise ValueError("Yerel ses planı güncel HTML ile eşleşmiyor.")
    for filename, payload in texts.items():
        if (args.work / filename).read_bytes() != payload:
            raise ValueError(f"Okuma metni plandan sonra değişti: {filename}")
    evidence = verified_parts(args.work, plan)
    day = plan["tarih"]
    args.output.mkdir(parents=True, exist_ok=True)
    chapters = []
    with tempfile.TemporaryDirectory(dir=args.output) as directory:
        stage = Path(directory)
        for index, chapter in enumerate(plan["chapters"], 1):
            target = stage / f"{day}-{index:02d}.mp3"
            encode_chapter(chapter["parts"], args.work, stage, target, evidence)
            chapters.append({
                "kind": chapter["kind"],
                "label": chapter["label"],
                "file": f"audio/{target.name}",
                "duration_seconds": verified_mp3(target),
            })
        full = reader["make_full"](day, chapters, args.output, stage)
        full_name = Path(full["full_file"]).name
        verified_mp3(stage / full_name)
        if digest(args.issue) != plan["source_sha256"]:
            raise ValueError("HTML paketleme sırasında değişti.")
        manifest = stage / f"{day}.json"
        write_json(manifest, {
            "tarih": day,
            "voice": "ElevenLabs Barış · yapay ses · 1,20×",
            "source_sha256": plan["source_sha256"],
            "attribution": ATTRIBUTION,
            "chapters": chapters,
            **full,
        })
        for name in [*(Path(chapter["file"]).name for chapter in chapters), full_name, manifest.name]:
            (stage / name).replace(args.output / name)
    print(f"{day} · {len(chapters)} bölüm · tam kayıt {full['full_duration_seconds']:.2f} sn")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for command in ("hazirla", "paketle"):
        sub = commands.add_parser(command)
        sub.add_argument("issue", type=Path)
        sub.add_argument("--work", type=Path, required=True)
        if command == "paketle":
            sub.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    try:
        (prepare if args.command == "hazirla" else package)(args)
    except (AssertionError, KeyError, OSError, RuntimeError, ValueError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"Ses paketi hazırlanamadı: {error}\n")


if __name__ == "__main__":
    main()
