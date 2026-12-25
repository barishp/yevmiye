const { readFile, mkdir, writeFile } = require("node:fs/promises");
const path = require("node:path");
const { parseArgs } = require("node:util");

const WIDTH = 1080;
const HEIGHT = 1350;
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

function slug(value, field) {
  requireField(typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), field,
    "dosya adı için küçük harf, rakam ve sözcük aralarında tire kullanın.");
  return value;
}

function validateManifest(data) {
  object(data, "girdi");
  const issue = object(data.issue, "issue");
  text(issue.date, "issue.date");
  text(issue.weekday, "issue.weekday");
  const cta = text(issue.cta ?? "yevmiye.org", "issue.cta");

  const leaf = object(data.leaf, "leaf");
  const leafSlug = slug(leaf.slug ?? "00-ilk-yaprak", "leaf.slug");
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
  const seen = new Set([leafSlug]);
  for (const [index, card] of array(data.cards, "cards").entries()) {
    const field = "cards[" + index + "]";
    object(card, field);
    const name = slug(card.slug, field + ".slug");
    requireField(!seen.has(name), field + ".slug", "aynı dosya adı birden fazla kez kullanılmış.");
    seen.add(name);
    text(card.section, field + ".section");
    text(card.title, field + ".title");
    if (card.summary !== undefined) text(card.summary, field + ".summary");
    requireField(card.cover === undefined || typeof card.cover === "boolean", field + ".cover", "true veya false olmalı.");
    if (card.photo != null) {
      const key = text(card.photo, field + ".photo");
      requireField(Object.hasOwn(photos, key), field + ".photo", "girilen anahtar photos içinde bulunamadı.");
    }
  }
  return { issue: { ...issue, cta }, leaf: { ...leaf, slug: leafSlug }, cards: data.cards, photos };
}

async function loadPhoto(entry, key, directory) {
  const field = "photos." + key;
  const photo = object(entry, field);
  const file = path.resolve(directory, text(photo.file, field + ".file"));
  const mime = mimeTypes.get(path.extname(file).toLowerCase());
  requireField(mime, field + ".file", "yerel JPG, PNG, WebP veya AVIF olmalı.");
  const caption = text(photo.caption, field + ".caption");
  const artist = text(photo.artist, field + ".artist");
  const license = text(photo.license, field + ".license");
  if (photo.alt !== undefined) text(photo.alt, field + ".alt");

  let source = photo.source;
  if (photo.page !== undefined) {
    const url = new URL(text(photo.page, field + ".page"));
    requireField(["https:", "http:"].includes(url.protocol), field + ".page", "HTTP veya HTTPS olmalı.");
    source ??= url.hostname === "commons.wikimedia.org" ? "Wikimedia Commons" : url.hostname;
  }
  text(source, field + ".source");
  const bytes = await readFile(file);
  return { caption, artist, license, source, alt: photo.alt, data: "data:" + mime + ";base64," + bytes.toString("base64") };
}

async function loadInputs(manifest) {
  const directory = path.dirname(path.resolve(manifest));
  const data = validateManifest(JSON.parse(await readFile(manifest, "utf8")));
  const usedPhotos = new Map();
  for (const card of data.cards) {
    if (card.photo != null && !usedPhotos.has(card.photo)) {
      usedPhotos.set(card.photo, await loadPhoto(data.photos[card.photo], card.photo, directory));
    }
  }
  return [
    { issue: data.issue, leaf: data.leaf, slug: data.leaf.slug },
    ...data.cards.map(story => ({
      issue: data.issue,
      story: { ...story, photo: usedPhotos.get(story.photo) },
      slug: story.slug,
    })),
  ];
}

async function render(options) {
  const { chromium } = require("playwright");
  const [inputs, template, font] = await Promise.all([
    loadInputs(options.manifest),
    readFile(path.join(__dirname, "sablon.html"), "utf8"),
    readFile(path.resolve(__dirname, "../../docs/css/maarif-serif.ttf")),
  ]);
  const browser = await chromium.launch({ executablePath: options.chromium || process.env.YEVMIYE_CHROMIUM });
  const outputs = [];
  try {
    const page = await browser.newPage({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
    });
    await page.setContent(template.replace("__MAARIF_FONT__", "data:font/ttf;base64," + font.toString("base64")), {
      waitUntil: "domcontentloaded",
    });

    for (const input of inputs) {
      try {
        const geometry = await page.evaluate(data => window.renderMobil(data), input);
        if (input.leaf) {
          const leaf = input.leaf;
          const headings = leaf.toc.reduce((count, group) => count + group.items.length, 0);
          requireField(geometry.tocEntries === headings && geometry.calendarEntries === leaf.calendars.length &&
            geometry.skyEntries === leaf.sky.length, input.slug, "ilk yaprağın bütün girdileri ekrana yerleşmedi.");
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
