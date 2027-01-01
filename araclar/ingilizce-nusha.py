#!/usr/bin/env python3
"""Publish static reading pages from the approved Turkish issue and edited English."""

from argparse import ArgumentParser
from datetime import date
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
import subprocess
import sys

DOCS = Path(__file__).resolve().parents[1] / "docs"
VALIDATOR = Path(__file__).with_name("ceviri-kontrol.py")
ORIGIN = "https://yevmiye.org"
MONTHS = {
    "en": "January February March April May June July August September October November December".split(),
    "tr": "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split(),
}
DAYS = {
    "en": "Monday Tuesday Wednesday Thursday Friday Saturday Sunday".split(),
    "tr": "Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi Pazar".split(),
}


def date_label(day, language):
    month = MONTHS[language][day.month - 1]
    weekday = DAYS[language][day.weekday()]
    if language == "en":
        return f"{weekday}, {day.day} {month} {day.year}"
    return f"{day.day} {month} {day.year}, {weekday}"


def absolute_assets(fragment):
    # Daily fragments live at the homepage's root when read through the main site.
    return re.sub(r'(\b(?:href|src|srcset)=["\'])(?=(?:img|gazete-arsivi|mobil|audio)/)', r'\1/', fragment)


def layout(language, title, canonical, nav, content, metadata=""):
    home = "YEVMİYE Home" if language == "en" else "YEVMİYE ana sayfası"
    return f"""<!doctype html>
<html lang="{language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{escape(title)} · YEVMİYE</title>
  <link rel="canonical" href="{ORIGIN}{canonical}">
  <link rel="stylesheet" href="/fonts/atlas.css">
  <link rel="stylesheet" href="/css/site.css?v=acilir-kutular">
  <link rel="stylesheet" href="/css/atlas-yevmiye.css">
  <link rel="stylesheet" href="/css/news-photos.css?v=20261227-gorsel-rengi">
  <link rel="stylesheet" href="/css/dil-nusha.css">
{metadata}
</head>
<body class="dil-nusha">
  <header class="wrap dil-nusha-baslik">
    <a class="dil-nusha-marka" href="/" aria-label="{home}" translate="no">Rehber Gündemi YEVMİYE</a>
    <h1>{escape(title)}</h1>
    <nav class="dil-nusha-nav" aria-label="{'Editions' if language == 'en' else 'Nüshalar'}">{nav}</nav>
  </header>
  <main class="wrap dil-nusha-main yv-open">
{content}
  </main>
</body>
</html>
"""


def issue_page(day, language, content, source_hash, english_available):
    iso = day.isoformat()
    english = f"/en/{iso}/"
    turkish = f"/dil/{iso}/"
    en_link = english if english_available else "/en/"
    original = f'/#yevmiye-{iso}'
    if language == "en":
        title = date_label(day, language)
        nav = f'<a href="/en/">English editions</a><a href="{original}" lang="tr" hreflang="tr">Türkçe</a>'
        canonical = english
    else:
        title = date_label(day, language)
        nav = f'<a href="{original}">Türkçe ana nüsha</a><a href="{en_link}" lang="en" hreflang="en">English edition</a>'
        canonical = turkish
    alternates = f'  <link rel="alternate" hreflang="tr" href="{ORIGIN}{turkish}">\n'
    if english_available:
        alternates += f'  <link rel="alternate" hreflang="en" href="{ORIGIN}{english}">\n'
    metadata = alternates + f'  <meta name="yevmiye-source-sha256" content="{source_hash}">'
    return layout(language, title, canonical, nav, absolute_assets(content), metadata)


def write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def english_archive():
    entries = []
    for page in (DOCS / "en").glob("*/index.html"):
        try:
            issue_date = date.fromisoformat(page.parent.name)
        except ValueError:
            continue
        entries.append(issue_date)
    rows = "\n".join(
        f'      <li><a href="{day.isoformat()}/"><time datetime="{day.isoformat()}">{date_label(day, "en")}</time></a></li>'
        for day in sorted(entries, reverse=True)
    )
    contents = f'    <ol class="dil-nusha-sayilar">\n{rows}\n    </ol>'
    nav = '<a href="/" lang="tr" hreflang="tr">Türkçe</a>'
    write(DOCS / "en/index.html", layout("en", "English editions", "/en/", nav, contents))


def check_review(path, day, source_hash, translation):
    """Match the independent review to the exact issue files."""
    review = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(review, dict):
        raise ValueError("Bağımsız inceleme kaydı bir JSON nesnesi olmalı.")

    if review.get("karar") != "onay":
        raise ValueError("Bağımsız dil incelemesinde yayın onayı bulunamadı.")
    if review.get("tarih") != day:
        raise ValueError("Bağımsız dil incelemesinin tarihi sayı tarihiyle eşleşmiyor.")
    if review.get("turkce_sha256") != source_hash:
        raise ValueError("Türkçe metin değişmiş. Bu sürüm için bağımsız dil incelemesi gerekiyor.")
    if review.get("ingilizce_sha256") != sha256(translation).hexdigest():
        raise ValueError("İngilizce metin değişmiş. Bu sürüm için bağımsız dil incelemesi gerekiyor.")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("day", type=date.fromisoformat)
    parser.add_argument("--english", type=Path, help="edited English HTML fragment")
    parser.add_argument("--review", type=Path, help="approval JSON from the independent language review")
    args = parser.parse_args()
    if bool(args.english) != bool(args.review):
        parser.error("İngilizce nüsha için --english ve --review birlikte verilmeli.")
    day = args.day.isoformat()
    index = json.loads((DOCS / "yevmiye/liste.json").read_text(encoding="utf-8"))
    if index.get("taslak") is not False or not any(
        issue["tarih"] == day and issue.get("birlesik") and issue["dosya"] == f"yevmiye/{day}.html"
        for issue in index["gunler"]
    ):
        parser.error("Tarih, yayıma hazır birleşik sayılar listesinde bulunamadı.")
    original = DOCS / f"yevmiye/{day}.html"
    original_bytes = original.read_bytes()
    source_hash = sha256(original_bytes).hexdigest()
    english_path = DOCS / f"en/{day}/index.html"
    if args.english:
        try:
            translation = args.english.read_bytes()
            check_review(args.review, day, source_hash, translation)
        except (OSError, ValueError) as error:
            parser.error(str(error))
        subprocess.run([sys.executable, str(VALIDATOR), str(original), str(args.english)], check=True)
        if original.read_bytes() != original_bytes or args.english.read_bytes() != translation:
            parser.error("Üretim sırasında metin değişti. İncelenen dosyalarla yeniden çalıştırın.")
        write(english_path, issue_page(args.day, "en", translation.decode("utf-8"), source_hash, True))
    write(DOCS / f"dil/{day}/index.html", issue_page(
        args.day, "tr", original_bytes.decode("utf-8"), source_hash, english_path.exists()
    ))
    english_archive()


if __name__ == "__main__":
    main()
