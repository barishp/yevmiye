#!/usr/bin/env python3
"""Tarihli kart listelerinden Mobil galeriyi ve arşivini üret."""

import argparse
import json
import re
import struct
from datetime import date
from html import escape
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urlsplit


PNG_NAME = re.compile(r"[a-z0-9][a-z0-9._-]*\.png", re.IGNORECASE)
ANCHOR = re.compile(r"[a-zA-Z][a-zA-Z0-9_-]*")
NEWS_VISUALS_FROM = date(2026, 12, 27)
SUMMARY_FORMAT = "daily-summary"
SUMMARY_CARDS = (
    ("01-ilk-yaprak.png", "İlk Yaprak"),
    ("02-rehberligin-gundemi.png", "Rehberliğin Gündemi"),
    ("03-manset-ve-saha.png", "Manşet ve Saha"),
    ("04-nostalji.png", "Nostalji"),
    ("05-eski-gazete-arsivi.png", "Eski Gazete Arşivi"),
)
PUBLISHER_TEMPLATE = Path(__file__).with_name("yayinci-seridi.html").read_text(encoding="utf-8").rstrip()


def load_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        raise ValueError(f"{path}: {error}") from error


def check_fields(data, required, optional=()):
    if not isinstance(data, dict) or not set(required) <= data.keys() <= set(required) | set(optional):
        raise ValueError("Beklenmeyen veya eksik JSON alanı.")


def string(data, key, *, optional=False):
    value = data.get(key, "" if optional else None)
    if not isinstance(value, str) or (not optional and not value.strip()):
        raise ValueError(f"{key} alanı geçerli bir metin olmalı.")
    return value.strip()


def https_url(value):
    if any(character.isspace() or ord(character) < 32 for character in value) or "\\" in value:
        raise ValueError(f"URL geçersiz: {value!r}")
    url = urlsplit(value)
    if url.scheme != "https" or not url.hostname or url.username is not None or url.password is not None:
        raise ValueError(f"HTTPS URL gerekli: {value!r}")
    return url


def issue_href(value, day):
    url = https_url(value)
    issue, separator, anchor = url.fragment.partition("~")
    if (
        url.netloc != "yevmiye.org"
        or url.path != "/"
        or url.query
        or issue != f"yevmiye-{day}"
        or (separator and not ANCHOR.fullmatch(anchor))
    ):
        raise ValueError(f"Kart bağlantısı {day} sayısına gitmeli: {value!r}")
    return value


def archive_href(value, day):
    url = https_url(value)
    if (
        url.netloc != "yevmiye.org"
        or url.path != f"/gazete-arsivi/{day}/"
        or url.query
        or (url.fragment and not ANCHOR.fullmatch(url.fragment))
    ):
        raise ValueError(f"Arşiv bağlantısı {day} seçkisine gitmeli: {value!r}")
    return value


def summary_links(links, day):
    if not isinstance(links, list):
        raise ValueError("Kart bağlantıları bir dizi olmalı.")
    items = []
    for link in links:
        check_fields(link, ("title", "href"))
        title = escape(string(link, "title"))
        href = string(link, "href")
        validator = archive_href if https_url(href).path.startswith("/gazete-arsivi/") else issue_href
        items.append(f'<li><a href="{escape(validator(href, day))}">{title}</a></li>')
    return '<ul class="card-links" aria-label="Karttaki yazılar">' + "".join(items) + '</ul>\n' if items else ""


def read_png(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"PNG bulunamadı: {path.name}")
    with path.open("rb") as image:
        header = image.read(24)
    if len(header) != 24 or header[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR":
        raise ValueError(f"Geçersiz PNG: {path.name}")
    width, height = struct.unpack(">II", header[16:])
    if (width, height) != (1080, 1350):
        raise ValueError(f"Kart görseli 1080×1350 olmalı: {path.name}")
    return width, height


def photo_credit(photo):
    check_fields(photo, ("artist", "source", "license", "license_url"), ("caption",))
    caption = string(photo, "caption", optional=True)
    artist = string(photo, "artist")
    source = string(photo, "source")
    license_name = string(photo, "license")
    license_url = string(photo, "license_url")
    https_url(source)
    https_url(license_url)
    prefix = f"{escape(caption)} · " if caption else ""
    return (
        f'<figcaption class="photo-credit">{prefix}{escape(artist)} · '
        f'<a href="{escape(source)}">Fotoğraf kaynağı</a> · '
        f'<a href="{escape(license_url)}">{escape(license_name)}</a></figcaption>'
    )


def render_card(card, issue_path, day, image_prefix, *, first, summary=False, archive_card=False):
    name = string(card, "image")
    title = escape(string(card, "title"))
    validator = archive_href if archive_card else issue_href
    href = escape(validator(string(card, "href"), day))
    text = string(card, "text", optional=True)
    if not summary and not PNG_NAME.fullmatch(name):
        raise ValueError(f"Yerel PNG dosya adı geçersiz: {name!r}")
    width, height = read_png(issue_path / name)
    src = escape(f"{image_prefix}{name}")
    loading = "" if first else ' loading="lazy"'
    credit = photo_credit(card["photo"]) if "photo" in card else ""
    description = f'<p class="card-text">{escape(text)}</p>' if text else ""
    read_label = "Gazete Arşivi’ni aç" if archive_card else "YEVMİYE’de oku"
    links = summary_links(card.get("links", []), day) if summary else ""
    return (
        f'<li><article class="card">\n'
        f'<h2>{title}</h2>\n'
        f'{description}\n'
        f'<figure><a href="{src}" aria-label="{title} görselini aç">'
        f'<img src="{src}" alt="{title} kartı" width="{width}" height="{height}"{loading}></a>'
        f'{credit}</figure>\n'
        f'<div class="card-actions"><a href="{href}" aria-label="{title} · {read_label}">{read_label}</a>'
        f'<a href="{src}" download aria-label="{title} · PNG indir">PNG indir</a></div>\n'
        f'{links}'
        f'</article></li>'
    )


def validate_summary(issue, directory, day):
    if len(issue["cards"]) != len(SUMMARY_CARDS):
        raise ValueError("Günlük özet tam beş kart içermeli.")
    if (directory / "paylasim").is_symlink():
        raise ValueError("Paylaşım dizini yerel olmalı.")
    for card, (image, title) in zip(issue["cards"], SUMMARY_CARDS):
        check_fields(card, ("image", "title", "href"), ("text", "photo", "links"))
        if card["image"] != f"paylasim/{image}" or card["title"] != title:
            raise ValueError(f"Günlük özette {title!r} ve paylasim/{image} sırası korunmalı.")
    if string(issue["cards"][0], "href") != f"https://yevmiye.org/#yevmiye-{day}":
        raise ValueError("İlk yaprak sayı açılışına bağlanmalı.")
    if string(issue["cards"][-1], "href") != f"https://yevmiye.org/gazete-arsivi/{day}/":
        raise ValueError("Eski Gazete Arşivi kartı tarihli seçki sayfasına bağlanmalı.")


def load_issue(manifest, available_dates):
    day = manifest.parent.name
    issue_date = date.fromisoformat(day)
    if issue_date.isoformat() != day or day not in available_dates:
        raise ValueError(f"{day} için YEVMİYE sayısı bulunamadı.")
    if manifest.is_symlink() or manifest.parent.is_symlink():
        raise ValueError("Kart listesi ve sayı dizini yerel dosyalar olmalı.")
    issue = load_json(manifest)
    check_fields(issue, ("date", "title", "cards"), ("format",))
    if issue["date"] != day:
        raise ValueError("Kart listesinin tarihi dizin adıyla örtüşmüyor.")
    string(issue, "title")
    if not isinstance(issue["cards"], list) or not issue["cards"]:
        raise ValueError("Kart listesi boş.")
    if "format" in issue:
        if issue["format"] != SUMMARY_FORMAT:
            raise ValueError("Kart biçimi tanınmadı.")
        validate_summary(issue, manifest.parent, day)
        return issue
    images = []
    for card in issue["cards"]:
        check_fields(card, ("image", "title", "href"), ("text", "photo"))
        images.append(string(card, "image"))
    if len(set(images)) != len(images):
        raise ValueError("Kart görselleri benzersiz olmalı.")
    cover_href = f"https://yevmiye.org/#yevmiye-{day}"
    if string(issue["cards"][0], "href") != cover_href:
        raise ValueError("İlk yaprak sayı açılışına bağlanmalı.")
    for card in issue["cards"][1:]:
        if string(card, "href") == cover_href:
            raise ValueError("Haber kartı sayı içinde bir haber hedefine bağlanmalı.")
        if issue_date >= NEWS_VISUALS_FROM:
            if not isinstance(card.get("photo"), dict):
                raise ValueError(f"{string(card, 'title')}: haber kartında görsel künyesi eksik.")
            string(card["photo"], "caption")
    return issue


def page(title, body, *, subpage=False, current=""):
    mobil = "../" if subpage else "./"
    site = "../../" if subpage else "../"
    latest_current = ' aria-current="page"' if current == "latest" else ""
    archive_current = ' aria-current="page"' if current == "archive" else ""
    publisher = PUBLISHER_TEMPLATE.replace("@site@", site)
    return f"""<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)} · YEVMİYE Mobil</title>
  <link rel="stylesheet" href="{site}css/mobil.css">
  <link rel="stylesheet" href="{site}css/yayinci-seridi.css">
</head>
<body>
{publisher}
  <header class="mast">
    <div class="wrap">
      <a class="wordmark" href="{mobil}" aria-label="YEVMİYE Mobil">
        <span class="wordmark-top">Rehber Gündemi</span>
        <span class="wordmark-main">YEVM<span>İ</span>YE</span>
        <span class="edition">Mobil</span>
      </a>
      <nav aria-label="Mobil gezinme">
        <a href="{site}">YEVMİYE’ye dön</a>
        <a href="{mobil}"{latest_current}>Son sayı</a>
        <a href="{mobil}arsiv/"{archive_current}>Mobil arşiv</a>
      </nav>
    </div>
  </header>
  <main class="wrap">
{body}
  </main>
</body>
</html>
"""


def issue_cards(issue, directory, image_prefix=""):
    summary = issue.get("format") == SUMMARY_FORMAT
    return "\n".join(
        render_card(card, directory, issue["date"], image_prefix, first=index == 0,
                    summary=summary, archive_card=summary and index == len(SUMMARY_CARDS) - 1)
        for index, card in enumerate(issue["cards"])
    )


def gallery(issue, directory, *, latest=False):
    day, title = issue["date"], string(issue, "title")
    cards = issue_cards(issue, directory, f"{day}/" if latest else "")
    permalink = (
        f'\n      <a href="{day}/">Bu sayının kalıcı bağlantısı</a>' if latest else ""
    )
    if (directory / "paylasim").is_dir():
        prefix = f"{day}/" if latest else ""
        label = "Beş paylaşım görseli" if issue.get("format") == SUMMARY_FORMAT else "Üç paylaşım görseli"
        permalink += f'\n      <a href="{prefix}paylasim.html">{label}</a>'
    body = f"""    <header class="gallery-head">
      <h1><time datetime="{day}">{escape(title)}</time></h1>{permalink}
    </header>
    <ol class="cards">
{cards}
    </ol>"""
    return page(title, body, subpage=not latest, current="latest" if latest else "")


def social_gallery(issue, directory):
    package = directory / "paylasim"
    if not package.is_dir():
        return None
    captions = package / "paylasim-metinleri.txt"
    if captions.is_symlink() or not captions.is_file() or not captions.read_text(encoding="utf-8").strip():
        raise ValueError("Paylaşım metinleri bulunamadı.")

    day, edition = issue["date"], escape(string(issue, "title"))
    if issue.get("format") == SUMMARY_FORMAT:
        cards = issue_cards(issue, directory)
    else:
        cards = "\n".join(
            render_card(
                {"image": image, "title": title, "href": f"https://yevmiye.org/#yevmiye-{day}"},
                package, day, "paylasim/", first=index == 0,
            )
            for index, (image, title) in enumerate(SUMMARY_CARDS[:3])
        )
    body = f"""    <header class="gallery-head">
      <h1>Paylaşım görselleri · <time datetime="{day}">{edition}</time></h1>
      <a href="./">Tarihli Mobil galeri</a>
      <a href="paylasim/paylasim-metinleri.txt" download>Paylaşım metinleri ve görsel künyeleri</a>
    </header>
    <ol class="cards">
{cards}
    </ol>"""
    return page("Paylaşım görselleri", body, subpage=True)


def archive(issues):
    items = "\n".join(
        f'      <li><a href="../{issue["date"]}/"><time datetime="{issue["date"]}">'
        f'{escape(string(issue, "title"))}</time></a></li>'
        for issue in issues
    )
    body = f"""    <h1>Mobil arşiv</h1>
    <ol class="archive">
{items}
    </ol>"""
    return page("Mobil arşiv", body, subpage=True, current="archive")


def write_page(path, markup):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_file() and path.read_text(encoding="utf-8") == markup:
        return
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as temporary:
        temp_path = Path(temporary.name)
        try:
            temporary.write(markup)
            temporary.close()
            temp_path.replace(path)
        finally:
            temp_path.unlink(missing_ok=True)


def build(docs):
    mobil = docs / "mobil"
    index = load_json(docs / "yevmiye" / "liste.json")
    if index.get("taslak") is not False:
        raise ValueError("Mobil paket için yayıma hazır sayı listesi gerekli.")
    available_dates = {entry["tarih"] for entry in index["gunler"] if entry.get("birlesik")}
    manifests = sorted(mobil.glob("*/kartlar.json"), reverse=True)
    if not manifests:
        raise ValueError(f"{mobil} altında kart listesi bulunamadı.")
    issues, pages = [], []
    for manifest in manifests:
        try:
            issue = load_issue(manifest, available_dates)
            pages.append((manifest.parent / "index.html", gallery(issue, manifest.parent)))
            social = social_gallery(issue, manifest.parent)
            if social:
                pages.append((manifest.parent / "paylasim.html", social))
            issues.append(issue)
        except (OSError, ValueError) as error:
            raise ValueError(f"{manifest}: {error}") from error
    pages.append((mobil / "arsiv" / "index.html", archive(issues)))
    pages.append((mobil / "index.html", gallery(issues[0], manifests[0].parent, latest=True)))
    for path, markup in pages:
        write_page(path, markup)
    return len(issues)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--docs", type=Path, default=Path(__file__).resolve().parents[1] / "docs")
    args = parser.parse_args()
    try:
        count = build(args.docs)
    except (KeyError, TypeError, OSError, ValueError) as error:
        parser.exit(1, f"Mobil arşiv oluşturulamadı: {error}\n")
    print(f"{count} Mobil sayı ve arşiv oluşturuldu.")
