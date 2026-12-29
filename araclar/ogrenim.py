#!/usr/bin/env python3
"""Generate the Öğrenim page from the published stories in ogrenim.json."""

from datetime import date
from html import escape
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

TOOLS = Path(__file__).resolve().parent
DOCS = TOOLS.parent / 'docs'
MONTHS = ('Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz',
          'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık')
ISSUE_LINK = re.compile(r'#yevmiye-(\d{4}-\d{2}-\d{2})~([a-z0-9-]+)')
PRESS_LINK = re.compile(r'(gazete-arsivi/\d{4}-\d{2}-\d{2}/)#(kupur-[a-z0-9-]+)')


def story_link(entry, archive):
    target = entry['hedef']
    pattern = PRESS_LINK if archive else ISSUE_LINK
    match = pattern.fullmatch(target)
    if not match:
        raise ValueError(f"Haber bağlantısı geçersiz: {target}")
    if archive:
        address, anchor = match.groups()
        source = DOCS / address / 'index.html'
    else:
        published, anchor = match.groups()
        if published != entry['tarih']:
            raise ValueError(f'Sayı tarihi bağlantıyla uyuşmuyor: {target}')
        source = DOCS / 'yevmiye' / f'{published}.html'
    html = source.read_text()
    if f'id="{anchor}"' not in html:
        generated = re.fullmatch(r'arsiv-gundem-(\d+)', anchor)
        if archive or not generated:
            raise ValueError(f'Haber başlığı bulunamadı: {target}')
        # Older issues get their numbered GÜNDEM heading IDs from site.js.
        headings = re.findall(r'<h3\b[^>]*>(.*?)</h3>', html.split('id="gunun-gundemi"', 1)[1].split('id="gunun-nostaljigi"', 1)[0], re.S)
        if int(generated.group(1)) not in range(1, len(headings) + 1):
            raise ValueError(f'GÜNDEM başlığı bulunamadı: {target}')
    return '../' + target


def photo(item):
    kind = 'document' if item['belge'] else 'photo'
    asset = item['dosya']
    if not re.fullmatch(r'(img|gazete-arsivi/kupurler)/[a-zA-Z0-9/_\-]+\.(png|webp|jpg|jpeg)', asset) or not (DOCS / asset).is_file():
        raise ValueError(f'Görsel bulunamadı: {asset}')
    credits = [escape(item['aciklama'])] if item['aciklama'] else []
    for source in item['kaynaklar']:
        link = urlsplit(source['url'])
        if link.scheme != 'https' or not link.hostname or link.username or link.password:
            raise ValueError(f'Kaynak bağlantısı geçersiz: {source["url"]}')
        credits.append(f'<a href="{escape(source["url"])}">{escape(source["metin"])}</a>')
    caption = ' · '.join(credits)
    return f'''<figure class="learning-{kind}">
          <img src="../{escape(asset)}" alt="{escape(item['alt'])}" loading="lazy" decoding="async">
          <figcaption>{caption}</figcaption>
        </figure>'''


def card(entry, *, archive=False, lead=False):
    day = date.fromisoformat(entry['tarih'])
    label = f'{day.day} {MONTHS[day.month - 1]} {day.year}'
    href = story_link(entry, archive)
    visual = '\n        ' + photo(entry['gorsel']) if entry.get('gorsel') else ''
    name = f'{escape(entry["kurum"])} · ' if archive else ''
    flag = ' learning-lead' if lead else ''
    cta = 'Arşiv kaydını aç' if archive else 'Haberi oku'
    return f'''<li class="learning-item{flag}">
      <article class="learning-card">
        <div class="learning-copy">
          <p class="learning-meta">{name}<time datetime="{day}">{label}</time></p>
          <h3><a href="{href}">{escape(entry['baslik'])}</a></h3>
          <p class="learning-summary">{escape(entry['ozet'])}</p>
          <p class="learning-status">{escape(entry['tur'])} <span aria-hidden="true">·</span> {escape(entry['durum'])}</p>
          <span class="learning-read" aria-hidden="true">{cta} →</span>
        </div>{visual}
      </article>
    </li>'''


def build(data):
    headlines = [entry['hedef'] for entries in data.values() for entry in entries]
    if len(headlines) != len(set(headlines)):
        raise ValueError('Katalogda yinelenen haber bağlantısı var.')
    current = sorted(data['guncel'], key=lambda entry: entry['tarih'], reverse=True)
    archive = sorted(data['tarihi'], key=lambda entry: entry['tarih'], reverse=True)
    current_rows = '\n'.join(card(entry, lead=index == 0 and bool(entry.get('gorsel'))) for index, entry in enumerate(current))
    archive_rows = '\n'.join(card(entry, archive=True) for entry in archive)
    publisher = (TOOLS / 'yayinci-seridi.html').read_text().strip().replace('@site@', '../')
    publisher = publisher.replace(
        'class="yv-akil-logo" href="https://barispartal.com/" aria-label="Akıl Fikir Yapım · barispartal.com"',
        'class="yv-akil-logo" href="https://radyo.barispartal.com/" aria-label="Akıl Fikir Yapım · Barış’ın Sesi Radyosu"',
        1,
    )
    return f'''<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Öğrenim · Rehber Gündemi YEVMİYE</title>
  <meta name="description" content="Turist rehberliği kursları, uygulamalı saha gezileri, mesleki seminerler ve eğitici eğitimleri.">
  <link rel="stylesheet" href="../gazete-arsivi/arsiv.css">
  <link rel="stylesheet" href="../css/yayinci-seridi.css">
  <link rel="stylesheet" href="../css/ogrenim.css">
</head>
<body>
  {publisher}
  <header class="masthead">
    <div class="wrap">
      <a class="wordmark" href="../" aria-label="YEVMİYE ana sayfası">YEVM<span>İ</span>YE</a>
      <nav class="nav" aria-label="Ana menü">
        <a href="../">Güncel</a>
        <a href="./" aria-current="page">Öğrenim</a>
        <a href="../#arsiv-haftalik">Nostalji</a>
        <a href="../mobil/">Mobil</a>
        <a href="../gazete-arsivi/">Gazete Arşivi</a>
      </nav>
    </div>
  </header>
  <main class="wrap learning">
    <header class="archive-head">
      <div>
        <h1>Öğrenim</h1>
        <p>Turist rehberliği kursları, uygulamalı saha gezileri, mesleki seminerler ve eğitici eğitimleri.</p>
      </div>
      <nav class="learning-jumps" aria-label="Öğrenim bölümleri">
        <a href="#egitimler">Eğitim haberleri</a>
        <a href="#meslegin-hafizasi">Mesleğin hafızası</a>
      </nav>
    </header>
    <section class="learning-section" id="egitimler" aria-labelledby="egitimler-baslik">
      <h2 id="egitimler-baslik">Eğitim haberleri</h2>
      <ul class="learning-grid">
{current_rows}
      </ul>
    </section>
    <section class="learning-section learning-history" id="meslegin-hafizasi" aria-labelledby="hafiza-baslik">
      <h2 id="hafiza-baslik">Mesleğin hafızası</h2>
      <p>Rehberlik kurslarının ve uygulamalı gezilerin dönemin gazetelerine yansıyan kayıtları.</p>
      <ul class="learning-grid">
{archive_rows}
      </ul>
    </section>
  </main>
</body>
</html>
'''


if __name__ == '__main__':
    content = json.loads((TOOLS / 'ogrenim.json').read_text())
    (DOCS / 'ogrenim/index.html').write_text(build(content))
