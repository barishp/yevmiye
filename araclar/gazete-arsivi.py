#!/usr/bin/env python3
"""Tarihli gazete seçkisini ve ortak arşiv sayfasını üret."""

import argparse
import json
import re
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / 'docs/gazete-arsivi'
MONTHS = ('Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık')
GRID_START = '<ul class="archive-grid">'
GRID_END = '</ul>'
FIRST_DAY = date(1831, 11, 1)
LAST_DAY = date(1950, 5, 22)


def day_label(day):
    return f'{day.day} {MONTHS[day.month - 1]} {day.year}'


def page(main, title, *, dated=False):
    site = '../../' if dated else '../'
    archive = '../' if dated else './'
    publisher = (ROOT / 'araclar/yayinci-seridi.html').read_text().strip().replace('@site@', site)
    return f'''<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)} · YEVMİYE</title>
  <link rel="stylesheet" href="{archive}arsiv.css?v=20261230-seckiler">
  <link rel="stylesheet" href="{site}css/yayinci-seridi.css">
</head>
<body>
  {publisher}
  <header class="masthead">
    <div class="wrap">
      <a class="wordmark" href="{site}" aria-label="YEVMİYE ana sayfası">YEVM<span>İ</span>YE</a>
      <nav class="nav" aria-label="Ana menü">
        <a href="{site}">Güncel</a>
        <a href="{site}mobil/">Mobil</a>
        <a href="{archive}" aria-current="true">Gazete Arşivi</a>
        <a href="{site}#arsiv">Arşiv</a>
      </nav>
    </div>
  </header>
  <main class="wrap">
{main}
  </main>
</body>
</html>
'''


def public_url(value):
    parsed = urlsplit(value)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError(f'Geçerli bir kamusal HTTPS bağlantısı gerekli: {value}')
    return escape(value)


def link(url, label):
    return f'<a href="{public_url(url)}" target="_blank" rel="noopener">{escape(label)}</a>'


def card_html(card, selection_day):
    ident = card['id']
    source_day = date.fromisoformat(card['date'])
    if not re.fullmatch(r'kupur-[a-z0-9]+(?:-[a-z0-9]+)*', ident):
        raise ValueError(f'Geçersiz kupür kimliği: {ident}')
    calendar_source = date(2000, source_day.month, source_day.day)
    calendar_issue = date(2000, selection_day.month, selection_day.day)
    gap = abs((calendar_source - calendar_issue).days)
    if not FIRST_DAY <= source_day <= LAST_DAY or min(gap, 366 - gap) > 10:
        raise ValueError(f'Seçki tarih aralığının dışında: {ident}')
    if not isinstance(card['page'], int) or card['page'] < 1:
        raise ValueError(f'Geçersiz gazete sayfası: {ident}')
    image = card['image']
    filename = image['file']
    if not re.fullmatch(r'[a-z0-9][a-z0-9._-]*\.(jpg|webp|png)', filename) or not (ARCHIVE / 'kupurler' / filename).is_file():
        raise ValueError(f'Kupür görseli bulunamadı: {filename}')
    if image['kind'] not in ('archive-document', 'editorial') or not all(isinstance(n, int) and n > 0 for n in (image['width'], image['height'])):
        raise ValueError(f'Görsel künyesi geçersiz: {filename}')
    visual = ' data-gorsel-turu="editorial"' if image['kind'] == 'editorial' else ''
    title = escape(card['title'])
    quote = ''
    if card.get('original'):
        direction = ' dir="rtl"' if card.get('script') == 'Arab' else ''
        quote = f'\n      <p{direction} lang="{escape(card["language_tag"])}">{escape(card["original"])}</p>'
    context = f'\n      <p>{escape(card["context"])}</p>' if card.get('context') else ''
    related = card.get('related')
    if related:
        if not re.fullmatch(r'kupur-[a-z0-9]+(?:-[a-z0-9]+)*', related['id']):
            raise ValueError(f'Geçersiz bağlantı kimliği: {ident}')
        context += f'\n      <p><a href="../#{related["id"]}">{escape(related["label"])}</a></p>'
    credit = link(image['source'], image['credit'])
    license_link = link(image['license_url'], image['license'])
    source = public_url(card['source'])
    provider = escape(card['provider'])
    src_day = source_day.isoformat()
    return f'''      <li>
        <article class="press-card" id="{ident}">
          <p class="press-name">{escape(card['paper'])}</p>
          <p class="press-meta"><time datetime="{src_day}">{day_label(source_day)}</time> · İstanbul · Sayfa {card['page']} · {escape(card['language'])}</p>
          <figure class="press-visual"{visual}>
            <a href="{public_url(image['source'])}" target="_blank" rel="noopener" aria-label="{escape(image['alt'])} · Arşiv kaydını aç">
              <img src="../kupurler/{filename}" alt="{escape(image['alt'])}" width="{image['width']}" height="{image['height']}" loading="lazy" decoding="async">
            </a>
            <figcaption>{escape(image['caption'])} · {credit} · {license_link}</figcaption>
          </figure>
          <div class="press-copy">
            <h2>{title}</h2>{quote}
            <p>{escape(card['summary'])}</p>{context}
          </div>
          <a class="press-source" href="{source}" target="_blank" rel="noopener" aria-label="{title} · Özgün gazete sayfasını aç">
            <span class="press-action">Gazete sayfasını aç ↗</span>
            <span class="press-provider">{provider}</span>
          </a>
        </article>
      </li>'''


def selection_page(day, cards):
    if not cards:
        raise ValueError('Seçkide doğrulanmış en az bir kupür gerekli.')
    label = day_label(day)
    grid = '\n'.join(card_html(card, day) for card in cards)
    main = f'''    <header class="archive-head">
      <div><h1>Gazete Arşivi</h1><p>İstanbul gazetelerinden {label} seçkisi.</p></div>
      <div class="archive-day"><strong>{day.day}</strong> {MONTHS[day.month - 1]}</div>
    </header>
    <nav class="dates" aria-label="Gazete seçkileri"><a href="../">Tüm seçkiler</a><a href="./" aria-current="page">{label}</a></nav>
    {GRID_START}
{grid}
    {GRID_END}'''
    return page(main, f'Gazete Arşivi · {label}', dated=True)


def read_grid(text):
    _, marker, after = text.partition(GRID_START)
    grid, end, _ = after.rpartition(GRID_END)
    if not marker or not end or not grid.strip():
        raise ValueError('Seçkinin kupür listesi okunamadı.')
    return grid.replace('src="../kupurler/', 'src="./kupurler/').replace('href="../#kupur-', 'href="#kupur-')


def archive_page(selections, november_selection):
    navigation = ''.join(f'<a href="{route}/">{escape(label)}</a>' for route, label, _ in selections)
    groups = '\n'.join(f'''    <section class="archive-selection" data-selection-page="{route}/" aria-labelledby="secki-{route}">
      <h2 id="secki-{route}" class="selection-title"><a href="{route}/">{escape(label)}</a></h2>
      {GRID_START}{read_grid(html)}{GRID_END}
    </section>''' for route, label, html in selections)
    archived_cards = re.findall(r'<article class="press-card" id="(kupur-[a-z0-9-]+)">.*?<h2>([^<]+)</h2>',
                                read_grid(november_selection), re.S)
    if not archived_cards:
        raise ValueError('10 Kasım seçkisinin kupür bağlantıları okunamadı.')
    archived_links = '\n'.join(f'          <li><a id="{ident}" href="10-kasim/#{ident}">{title}</a></li>'
                               for ident, title in archived_cards)
    main = f'''    <header class="archive-head">
      <div><h1>Gazete Arşivi</h1><p>İstanbul gazetelerinden seçkiler. Başlıklar özgün nüshalarına açılır.</p></div>
    </header>
    <nav class="dates" aria-label="Gazete seçkileri">{navigation}</nav>
{groups}
    <section class="archive-selection" aria-labelledby="secki-10-kasim">
      <h2 id="secki-10-kasim" class="selection-title"><a href="10-kasim/">10 Kasım 1938 · Arşivlenen özel seçki</a></h2>
      <details>
        <summary>Kupür bağlantıları</summary>
        <ul>
{archived_links}
        </ul>
      </details>
    </section>'''
    return page(main, 'Gazete Arşivi')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--secki', type=Path, action='append', default=[], help='tarih ve kartlar alanlarını içeren JSON dosyası')
    args = parser.parse_args()
    selections = {}
    for directory in ARCHIVE.iterdir():
        if re.fullmatch(r'\d{4}-\d{2}-\d{2}', directory.name) and (directory / 'index.html').is_file():
            day = date.fromisoformat(directory.name)
            selections[day.isoformat()] = (day_label(day), (directory / 'index.html').read_text())
    new_pages = {}
    for path in args.secki:
        value = json.loads(path.read_text())
        day = date.fromisoformat(value['tarih'])
        route = day.isoformat()
        if route in selections:
            raise ValueError(f'{day_label(day)} seçkisi zaten var.')
        html = selection_page(day, value['kartlar'])
        new_pages[route] = html
        selections[route] = (day_label(day), html)
    ordered = [(route, *selections[route]) for route in sorted(selections, reverse=True)]
    november_selection = (ARCHIVE / '10-kasim/index.html').read_text()
    index = archive_page(ordered, november_selection)
    ids = re.findall(r'\bid="(kupur-[^"]+)"', index)
    if len(ids) != len(set(ids)):
        raise ValueError('Aynı kupür birden fazla seçkide bulunuyor.')
    related_ids = set(re.findall(r'href="#(kupur-[^"]+)"', index))
    if related_ids.difference(ids):
        raise ValueError('Arşiv içi kupür bağlantısının hedefi yok.')
    for route, html in new_pages.items():
        target = ARCHIVE / route / 'index.html'
        target.parent.mkdir(exist_ok=True)
        target.write_text(html)
    (ARCHIVE / 'index.html').write_text(index)
    print(f'{len(ordered)} günlük seçki, 1 arşivlenen özel seçki, {len(ids)} kupür bağlantısı')


if __name__ == '__main__':
    main()
