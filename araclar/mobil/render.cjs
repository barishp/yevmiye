const { readFile, mkdir, writeFile } = require("node:fs/promises");
const path = require("node:path");
const { parseArgs } = require("node:util");

const WIDTH = 1080;
const HEIGHT = 1350;
const summaryCards = [
  { slug: "02-rehberligin-gundemi", min: 1, max: 3 },
  { slug: "03-manset-ve-saha", min: 1, max: 3, hasLead: true },
  { slug: "04-nostalji", min: 1, max: 2, hasLead: true },
  { slug: "05-eski-gazete-arsivi", min: 1, max: 3 },
];
const mimeTypes = new Map([
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
  [".avif", "image/avif"],
]);

function requireField(condition, field, description) {
  if (!condition) throw new Error(field + ": " + description);
}

function object(value, field) {
  requireField(value !== null && typeof value === "object" && !Array.isArray(value), field, "nesne olmalı.");
  return value;
}

function array(value, field, minLength = 0) {
  requireField(Array.isArray(value) && value.length >= minLength, field, minLength ? "boş olmayan dizi olmalı." : "dizi olmalı.");
  return value;
}

function text(value, field) {
  requireField(typeof value === "string" && value.trim().length > 0, field, "boş olmayan metin olmalı.");
  return value;
}

function httpsUrl(value, field) {
  const address = text(value, field);
  const url = URL.canParse(address) ? new URL(address) : null;
  requireField(url?.protocol === "https:" && /^https:\/\/[^/?#]/i.test(address) &&
    !/[\s\\\p{Cc}]/u.test(address) && !url.username && !url.password, field, "geçerli bir HTTPS adresi olmalı.");
  return url;
}

function slug(value, field) {
  requireField(typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), field,
    "dosya adı için küçük harf, rakam ve sözcük aralarında tire kullanın.");
  return value;
}

function photoKey(value, field, photos) {
  const key = text(value, field);
  requireField(Object.hasOwn(photos, key), field, "girilen anahtar photos içinde bulunamadı.");
  return key;
}

function validateSummaryCards(cards, photos) {
  requireField(cards.length === summaryCards.length, "cards", "günlük özette dört bölüm kartı olmalı.");
  for (const [index, spec] of summaryCards.entries()) {
    const field = "cards[" + index + "]";
    const card = object(cards[index], field);
    requireField(card.slug === spec.slug, field + ".slug", spec.slug + " olmalı.");
    text(card.section, field + ".section");
    requireField((card.lead !== undefined) === Boolean(spec.hasLead), field + ".lead",
      spec.hasLead ? "ana haber gerekli." : "bu bölüm satırlardan oluşur.");
    const items = array(card.items, field + ".items");
    requireField(items.length >= spec.min && items.length <= spec.max, field + ".items",
      (spec.min === spec.max ? spec.min : spec.min + "–" + spec.max) + " satır olmalı.");

    const entries = items.map((item, offset) => ({ item, field: field + ".items[" + offset + "]" }));
    if (spec.hasLead) entries.unshift({ item: card.lead, field: field + ".lead", hasLead: true });
    let images = 0;
    for (const entry of entries) {
      const item = object(entry.item, entry.field);
      text(item.title, entry.field + ".title");
      text(item.summary, entry.field + ".summary");
      if (item.label !== undefined) text(item.label, entry.field + ".label");
      if (item.photo === undefined && !entry.hasLead) continue;
      photoKey(item.photo, entry.field + ".photo", photos);
      images++;
    }
    requireField(images > 0, field, "en az bir fotoğraf veya özgün belge görseli gerekli.");
  }
}

function validateManifest(data) {
  object(data, "girdi");
  requireField(data.format === undefined || data.format === "daily-summary", "format",
    "günlük özet için daily-summary kullanın.");
  const dailySummary = data.format === "daily-summary";
  const issue = object(data.issue, "issue");
  text(issue.date, "issue.date");
  text(issue.weekday, "issue.weekday");
  const cta = text(issue.cta ?? "yevmiye.org", "issue.cta");

  const leaf = object(data.leaf, "leaf");
  const leafSlug = slug(leaf.slug ?? (dailySummary ? "01-ilk-yaprak" : "00-ilk-yaprak"), "leaf.slug");
  if (dailySummary) requireField(leafSlug === "01-ilk-yaprak", "leaf.slug", "01-ilk-yaprak olmalı.");
  text(leaf.intro, "leaf.intro");
  for (const [index, entry] of array(leaf.calendars, "leaf.calendars", 1).entries()) {
    const field = "leaf.calendars[" + index + "]";
    object(entry, field);
    text(entry.label, field + ".label");
    text(entry.value, field + ".value");
  }
  for (const [index, entry] of array(leaf.sky, "leaf.sky", 1).entries()) {
    const field = "leaf.sky[" + index + "]";
    object(entry, field);
    requireField(entry.kind === undefined || ["sun", "prayers", "note"].includes(entry.kind),
      field + ".kind", "sun, prayers veya note olmalı.");
    text(entry.text, field + ".text");
    if (entry.kind !== "prayers" || entry.label !== undefined) text(entry.label, field + ".label");
    requireField(entry.wide === undefined || (entry.kind === "sun" && typeof entry.wide === "boolean"),
      field + ".wide", "yalnız sun girdisinde true veya false olabilir.");
  }
  for (const [index, group] of array(leaf.toc, "leaf.toc", 1).entries()) {
    const field = "leaf.toc[" + index + "]";
    object(group, field);
    text(group.label, field + ".label");
    for (const [itemIndex, item] of array(group.items, field + ".items").entries()) {
      text(item, field + ".items[" + itemIndex + "]");
    }
  }

  const photos = object(data.photos ?? {}, "photos");
  const cards = array(data.cards, "cards");
  if (dailySummary) {
    validateSummaryCards(cards, photos);
    return { issue: { ...issue, cta }, leaf: { ...leaf, slug: leafSlug }, cards, photos, dailySummary };
  }
  const seen = new Set([leafSlug]);
  for (const [index, card] of cards.entries()) {
    const field = "cards[" + index + "]";
    object(card, field);
    const name = slug(card.slug, field + ".slug");
    requireField(!seen.has(name), field + ".slug", "aynı dosya adı birden fazla kez kullanılmış.");
    seen.add(name);
    text(card.section, field + ".section");
    text(card.title, field + ".title");
    if (card.summary !== undefined) text(card.summary, field + ".summary");
    requireField(card.cover === undefined || typeof card.cover === "boolean", field + ".cover", "true veya false olmalı.");
    requireField(card.photo != null, field + ".photo", "haber kartında bir fotoğraf veya özgün belge görseli gerekli.");
    photoKey(card.photo, field + ".photo", photos);
  }
  return { issue: { ...issue, cta }, leaf: { ...leaf, slug: leafSlug }, cards, photos, dailySummary };
}

async function loadPhoto(entry, key, directory) {
  const field = "photos." + key;
  const photo = object(entry, field);
  requireField(photo.kind === undefined || ["editorial", "archive-document"].includes(photo.kind),
    field + ".kind", "editorial veya archive-document olmalı.");
  const monochrome = photo.kind !== "archive-document";
  const file = path.resolve(directory, text(photo.file, field + ".file"));
  const mime = mimeTypes.get(path.extname(file).toLowerCase());
  requireField(mime, field + ".file", "yerel JPG, PNG, WebP veya AVIF olmalı.");
  const caption = text(photo.caption, field + ".caption");
  const artist = text(photo.artist, field + ".artist");
  const license = text(photo.license, field + ".license");
  const page = httpsUrl(photo.page, field + ".page");
  const licenseUrl = httpsUrl(photo.licenseUrl ?? photo.license_url, field + ".licenseUrl");
  const source = text(photo.source ?? (page.hostname === "commons.wikimedia.org" ? "Wikimedia Commons" : page.hostname),
    field + ".source");
  if (photo.alt !== undefined) text(photo.alt, field + ".alt");

  const bytes = await readFile(file);
  return { caption, artist, license, licenseUrl: licenseUrl.href, source, page: page.href, monochrome,
    alt: photo.alt, data: "data:" + mime + ";base64," + bytes.toString("base64") };
}

async function loadInputs(manifest) {
  const directory = path.dirname(path.resolve(manifest));
  const data = validateManifest(JSON.parse(await readFile(manifest, "utf8")));
  const usedPhotos = new Map();
  const photoKeys = data.dailySummary ? data.cards.flatMap(card => [card.lead?.photo, ...card.items.map(item => item.photo)])
    : data.cards.map(card => card.photo);
  for (const key of new Set(photoKeys.filter(Boolean))) {
    usedPhotos.set(key, await loadPhoto(data.photos[key], key, directory));
  }
  const first = { issue: data.issue, leaf: data.leaf, slug: data.leaf.slug, dailySummary: data.dailySummary };
  if (data.dailySummary) {
    const withPhoto = item => ({ ...item, photo: usedPhotos.get(item.photo) });
    return [first, ...data.cards.map(card => ({
      issue: data.issue,
      slug: card.slug,
      summaryCard: { ...card, lead: card.lead && withPhoto(card.lead), items: card.items.map(withPhoto) },
    }))];
  }
  return [
    first,
    ...data.cards.map(story => ({
      issue: data.issue,
      story: { ...story, photo: usedPhotos.get(story.photo) },
      slug: story.slug,
    })),
  ];
}

async function loadTemplate() {
  const publicDirectory = path.resolve(__dirname, "../../docs");
  const fontsDirectory = path.join(publicDirectory, "fonts");
  const [template, atlasCss, maarif] = await Promise.all([
    readFile(path.join(__dirname, "sablon.html"), "utf8"),
    readFile(path.join(fontsDirectory, "atlas.css"), "utf8"),
    readFile(path.join(publicDirectory, "css/maarif-serif.ttf")),
  ]);
  const assets = await Promise.all([...atlasCss.matchAll(/url\("\.\/([a-zA-Z0-9_-]+\.woff2)"\)/g)]
    .map(async ([original, filename]) => {
      const font = await readFile(path.join(fontsDirectory, filename));
      return [original, 'url("data:font/woff2;base64,' + font.toString("base64") + '")'];
    }));
  const localFontCss = assets.reduce((css, [original, replacement]) => css.replaceAll(original, replacement), atlasCss);
  return template.replace("__ATLAS_FONTS__", localFontCss)
    .replace("__MAARIF_FONT__", "data:font/ttf;base64," + maarif.toString("base64"));
}

async function render(options) {
  const { chromium } = require("playwright");
  const [inputs, template] = await Promise.all([loadInputs(options.manifest), loadTemplate()]);
  const browser = await chromium.launch({ executablePath: options.chromium || process.env.YEVMIYE_CHROMIUM });
  const outputs = [];
  try {
    const page = await browser.newPage({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
    });
    await page.setContent(template, { waitUntil: "domcontentloaded" });

    for (const input of inputs) {
      try {
        const geometry = await page.evaluate(data => window.renderMobil(data), input);
        if (input.leaf) {
          const leaf = input.leaf;
          const headings = leaf.toc.reduce((count, group) => count + group.items.length, 0);
          requireField(geometry.tocEntries === headings && geometry.calendarEntries === leaf.calendars.length &&
            geometry.skyEntries === leaf.sky.length, input.slug, "ilk yaprağın bütün girdileri ekrana yerleşmedi.");
        }
        if (input.summaryCard) {
          const { items, lead } = input.summaryCard;
          const images = items.filter(item => item.photo).length + Number(Boolean(lead?.photo));
          requireField(geometry.summaryEntries === items.length + Number(Boolean(lead)) &&
            geometry.summaryImages === images, input.slug, "özetin bütün satırları ve görselleri ekrana yerleşmedi.");
        }
        const png = await page.screenshot({ type: "png" });
        requireField(png.readUInt32BE(16) === WIDTH && png.readUInt32BE(20) === HEIGHT, input.slug, "PNG boyutu beklenenden farklı.");
        outputs.push({ filename: input.slug + ".png", png });
      } catch (error) {
        throw new Error(input.slug + ": " + error.message);
      }
    }
  } finally {
    await browser.close();
  }

  // Render the set successfully before putting any output into the caller's folder.
  const directory = path.resolve(options.out);
  await mkdir(directory, { recursive: true });
  for (const { filename, png } of outputs) {
    const file = path.join(directory, filename);
    await writeFile(file, png);
    console.log(file);
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      manifest: { type: "string" },
      out: { type: "string" },
      chromium: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log("Kullanım: node araclar/mobil/render.cjs --manifest <girdi.json> --out <klasör> [--chromium <dosya>]");
    return;
  }
  requireField(values.manifest && values.out, "komut", "--manifest ve --out gerekli. --help ile kullanımı görün.");
  await render(values);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
