#!/usr/bin/env python3
"""Compare the structure and written figures of a Turkish and an English issue."""

import argparse
from collections import Counter
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from html.parser import HTMLParser
from itertools import zip_longest
from pathlib import Path
import posixpath
import re
import sys
from unicodedata import normalize
from urllib.parse import urlsplit, urlunsplit


VOID = set("area base br col embed hr img input link meta param source track wbr".split())
TEXT_BLOCKS = set("h1 h2 h3 h4 h5 h6 p li dt dd figcaption blockquote td th".split())
SITE_HOSTS = {"yevmiye.org", "yevmiye.barispartal.com"}


@dataclass
class Element:
    tag: str
    attrs: dict = field(default_factory=dict)
    children: list = field(default_factory=list)

    def walk(self):
        yield self
        for child in self.children:
            if isinstance(child, Element):
                yield from child.walk()

    def editorial_nodes(self):
        if self.tag == "nav":
            return
        yield self
        for child in self.children:
            if isinstance(child, Element):
                yield from child.editorial_nodes()

    def text(self, skip_sources=False):
        if skip_sources and ("src" in (self.attrs.get("class") or "").split() or self.tag == "nav"):
            return ""
        return "".join(child if isinstance(child, str) else child.text(skip_sources)
                       for child in self.children)


class IssueParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = [Element("document")]

    def handle_starttag(self, tag, attrs):
        element = Element(tag, dict(attrs))
        self.stack[-1].children.append(element)
        if tag not in VOID:
            self.stack.append(element)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Element(tag, dict(attrs)))

    def handle_endtag(self, tag):
        if self.stack[-1].tag != tag:
            line, _ = self.getpos()
            raise ValueError(f"Satır {line} geçersiz kapanış etiketi </{tag}>")
        self.stack.pop()

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def read_issue(path):
    parser = IssueParser()
    parser.feed(path.read_text(encoding="utf-8"))
    parser.close()
    if len(parser.stack) != 1:
        raise ValueError(f"Kapanmamış etiket <{parser.stack[-1].tag}>")
    articles = [element for element in parser.stack[0].walk()
                if element.tag == "article" and "yv" in (element.attrs.get("class") or "").split()]
    if len(articles) != 1:
        raise ValueError("YEVMİYE yazısı için tek article.yv bekleniyor")
    date.fromisoformat(articles[0].attrs.get("data-tarih") or "")
    return articles[0]


def normalized_url(value):
    parts = urlsplit(value)
    if parts.netloc and parts.hostname not in SITE_HOSTS:
        return value
    if parts.scheme and parts.scheme not in ("http", "https"):
        return value
    # The Turkish fragment is used at the site root. English may live in /en/.
    path = parts.path
    if path:
        path = posixpath.normpath("/" + path.lstrip("/"))
        if parts.path.endswith("/") and path != "/":
            path += "/"
    return urlunsplit(("", "", path, parts.query, parts.fragment))


MONTHS = (
    ("ocak", "january"), ("şubat", "february"), ("mart", "march"),
    ("nisan", "april"), ("mayıs", "may"), ("haziran", "june"),
    ("temmuz", "july"), ("ağustos", "august"), ("eylül", "september"),
    ("ekim", "october"), ("kasım", "november"), ("aralık", "december"),
)
MONTH_NUMBER = {name: number for number, names in enumerate(MONTHS, 1) for name in names}
MONTH_NUMBER.update({names[1][:3]: number for number, names in enumerate(MONTHS, 1)})
MONTH_NUMBER.update({"sept": 9, "mayis": 5, "kasim": 11, "aralik": 12})
MONTH = "|".join(sorted(MONTH_NUMBER, key=len, reverse=True))
DAY = r"[0-3]?\d(?:st|nd|rd|th)?"
DATE_TOKEN = re.compile(
    rf"(?<!\w)(?:(?P<day_first>{DAY})\s+(?P<month_last>{MONTH})|"
    rf"(?P<month_first>{MONTH})\s+(?P<day_last>{DAY}))(?!\w)", re.IGNORECASE
)
CLOCK = re.compile(r"(?<![\w.,])([01]?\d|2[0-3])[:.]([0-5]\d)(?!\d|[.,]\d)")
ROUTE = re.compile(r"(?<!\w)[A-Z]{1,4}\d+(?!\w)")
NUMBER = re.compile(r"(?<![\w.,])[-−]?\d+(?:(?:[.,]\d+)|(?:[ \u202f]\d{3}(?!\d)))*")
UNIT_PATTERNS = (
    ("%", r"%|per\s+cent\b|percent\b"),
    ("°C", r"°\s*C\b|degrees?\s+Celsius\b"),
    ("°F", r"°\s*F\b|degrees?\s+Fahrenheit\b"),
    ("TRY", r"₺|TL\b|TRY\b|Turkish\s+liras?\b"),
    ("kuruş", r"kuru[şs](?:a|u|tan)?\b|kurush\b"),
    ("EUR", r"€|EUR\b|avro\b|euros?\b"),
    ("USD", r"\$|USD\b|dollars?\b"),
    ("km/h", r"km\s*/\s*(?:sa(?:at)?|h)\b|kph\b|kilomet(?:re|er)s?\s+per\s+hour\b"),
    ("km", r"km\b|kilomet(?:re|er)s?\b"),
    ("cm", r"cm\b|santimetre\b|centimet(?:re|er)s?\b"),
    ("m", r"m\b|metre\b|met(?:re|er)s?\b"),
    ("kg", r"kg\b|kilo(?:gram)?(?:ya|su)?\b|kilo(?:gram)?s?\b"),
    ("min", r"dakika\b|dk\b|(?:arc)?minutes?\b|min\b"),
    ("hour", r"saat(?:lik)?\b|hours?\b|hr\b"),
    ("day", r"gün(?:lük)?\b|days?\b"),
    ("week", r"hafta(?:lık)?\b|weeks?\b"),
    ("degree", r"derece\b|degrees?\b"),
)
UNITS = [(name, re.compile(r"^\s*-?\s*(?:" + pattern + ")", re.IGNORECASE))
         for name, pattern in UNIT_PATTERNS]
PREFIX_UNIT = re.compile(r"(?:\b(yüzde|TRY|TL|EUR|USD)\b|([%₺€$]))\s*$", re.IGNORECASE)
CURRENCY = {"yüzde": "%", "TRY": "TRY", "TL": "TRY", "₺": "TRY", "EUR": "EUR", "€": "EUR",
            "USD": "USD", "$": "$", "%": "%"}
RANGE = re.compile(r"^\s*(?:[-–—]|to\b|ile\b)\s*", re.IGNORECASE)


def number_value(raw, lang):
    raw = raw.replace("−", "-").replace(" ", "").replace("\u202f", "")
    thousands, decimal = (".", ",") if lang == "tr" else (",", ".")
    group = re.escape(thousands)
    if re.fullmatch(rf"-?\d{{1,3}}(?:{group}\d{{3}})+(?:{re.escape(decimal)}\d+)?", raw):
        raw = raw.replace(thousands, "")
    # Accept one alternate decimal mark when it is clearly not a grouping mark.
    return Decimal(raw.replace(",", ".")).normalize()


def numeric_facts(value, lang):
    value = normalize("NFKC", value)
    facts = []
    used = []

    def collect(pattern, transform):
        for match in pattern.finditer(value):
            if any(match.start() < end and match.end() > start for start, end in used):
                continue
            fact = transform(match)
            if fact is not None:
                facts.append((match.start(), fact))
                used.append(match.span())

    def named_date(match):
        day = re.match(r"\d+", match["day_first"] or match["day_last"])[0]
        month = (match["month_first"] or match["month_last"]).lower()
        return f"gün {int(day):02}/{MONTH_NUMBER[month]:02}"

    def clock(match):
        # Turkish uses a dot for times. An English dot before a unit is a decimal.
        if "." in match[0] and lang == "en" and any(unit.match(value[match.end():])
                                                    for _, unit in UNITS):
            return None
        return f"saat {int(match[1]):02}:{int(match[2]):02}"

    def number(match):
        raw = match[0]
        before = value[:match.start()]
        after = value[match.end():]
        if raw.startswith("-") and before.rstrip()[-1:].isdigit():
            raw = raw[1:]
        nearest = PREFIX_UNIT.search(before)
        if nearest:
            label = nearest[1] or nearest[2]
            if label.isascii():
                label = label.upper()
            elif label != "€" and label != "₺":
                label = label.lower()
            unit = CURRENCY.get(label)
        else:
            # A trailing unit applies to both endpoints of a range.
            connector = RANGE.match(after)
            end = NUMBER.match(after, connector.end()) if connector else None
            suffix = after[end.end():] if end else after
            unit = next((name for name, pattern in UNITS if pattern.match(suffix)), None)
            # "1 Ocak 2027 saat 16.51" contains a year followed by a clock.
            if unit == "hour" and re.match(r"\s*saat\s+\d{1,2}[.:]\d{2}", suffix):
                unit = None
        amount = format(number_value(raw, lang), "f")
        return amount if unit is None else f"{amount} {unit}"

    collect(DATE_TOKEN, named_date)
    collect(CLOCK, clock)
    collect(ROUTE, lambda match: match[0])
    collect(NUMBER, number)
    return [fact for _, fact in sorted(facts)]


def shape(element):
    # Localizable labels and alt text may change. Styling classes and fragment IDs stay in place.
    classes = tuple(sorted((element.attrs.get("class") or "").split()))
    return element.tag, classes, element.attrs.get("id"), sum(isinstance(child, Element)
                                                               for child in element.children)


def issue_links(elements):
    return [(element.tag, key, normalized_url(element.attrs[key]))
            for element in elements for key in ("href", "src", "poster")
            if element.attrs.get(key)]


def source_refs(elements):
    return [element.text().strip() for element in elements
            if element.tag == "span" and "n" in (element.attrs.get("class") or "").split()]


def compare(tr, en):
    errors = []
    if tr.attrs["data-tarih"] != en.attrs["data-tarih"]:
        errors.append(f"Sayı tarihleri farklı: {tr.attrs['data-tarih']} / {en.attrs['data-tarih']}")
    tr_nodes, en_nodes = list(tr.walk()), list(en.walk())
    ids = [[element.attrs["id"] for element in nodes if "id" in element.attrs] for nodes in (tr_nodes, en_nodes)]
    for language, values in zip(("TR", "EN"), ids, strict=True):
        repeated = [value for value, count in Counter(values).items() if count > 1]
        if repeated:
            errors.append(f"{language} yinelenen kimlikler: {', '.join(repeated)}")
    for title, a, b in (
        ("Bölüm ve etiket yapısı", list(map(shape, tr_nodes)), list(map(shape, en_nodes))),
        ("Sıralı bağlantılar ve görseller", issue_links(tr_nodes), issue_links(en_nodes)),
        ("Sıralı kaynak numaraları", source_refs(tr_nodes), source_refs(en_nodes)),
    ):
        for index, (left, right) in enumerate(zip_longest(a, b), 1):
            if left != right:
                errors.append(f"{title} ({index}): TR {left!r} / EN {right!r}")
                break
    if errors:
        return errors
    section = "açılış"
    for old, new in zip(tr.editorial_nodes(), en.editorial_nodes(), strict=True):
        if old.tag in {"h2", "h3", "h4"}:
            section = old.attrs.get("id") or " ".join(old.text().split())
        if old.tag == "img" and old.attrs.get("alt") and not new.attrs.get("alt", "").strip():
            errors.append(f"{section}: İngilizce görsel açıklaması eksik")
        if old.tag not in TEXT_BLOCKS:
            continue
        left, right = old.text(skip_sources=True), new.text(skip_sources=True)
        if left.strip() and not any(char.isalnum() for char in right):
            errors.append(f"{section}: İngilizce <{old.tag}> metni eksik")
        try:
            tr_facts, en_facts = numeric_facts(left, "tr"), numeric_facts(right, "en")
        except (ArithmeticError, KeyError):
            errors.append(f"{section} <{old.tag}>: okunamayan sayı biçimi")
            continue
        if Counter(tr_facts) != Counter(en_facts):
            errors.append(f"{section} <{old.tag}>: TR {tr_facts} / EN {en_facts}")
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("turkce", type=Path)
    parser.add_argument("ingilizce", type=Path)
    args = parser.parse_args()
    try:
        tr, en = read_issue(args.turkce), read_issue(args.ingilizce)
        errors = compare(tr, en)
    except (OSError, ValueError, ArithmeticError) as error:
        parser.exit(1, f"Çeviri denetimi: {error}\n")
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print("Sayı tarihi, bölüm yapısı, bağlantılar, kaynak numaraları ve yazılı rakamlar eşleşiyor.")
    print("Anlam, özel adlar, yazıyla verilen sayılar ve belirsizlik ifadeleri editoryal karşılaştırma gerektirir.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
