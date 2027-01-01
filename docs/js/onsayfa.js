(function () {
  "use strict";

  const archive = document.getElementById("front-archive");
  const archiveUrl = new URL(archive.querySelector(".front-archive-link").href);
  const selections = archive.querySelector(".front-archive-selections");
  const archiveStatus = archive.querySelector(".front-archive-status");
  const promo = document.getElementById("paper-promo");
  const week = document.getElementById("front-week");
  const weekDays = week.querySelector(".front-week-days");
  let archiveRequest;
  let weekRun = 0;

  const frontCopy = {
    tr: {
      highlights: "Bu sayıdan seçmeler",
      archive: "Gazete Arşivi",
      loadingClippings: "Kupürler yükleniyor…",
      clippingsUnavailable: "Kupürler yüklenemedi. Arşivden açabilirsiniz.",
      headlinesUnavailable: "Haber başlıkları yüklenemedi. Sayının tamamını tarih bağlantısından açabilirsiniz.",
      contents: "İçindekiler",
      guideNews: "Gündem",
      nostalgia: "Nostalji",
      topic: "Konu",
      field: "Saha ve takvim",
      weatherTitle: "Hava ve deniz",
      weather: "Hava tahmini",
      marine: "Rüzgâr ve deniz",
      marineReport: /rüzg[âa]r|Marmara|dalga/i,
      fieldLink: "Hava ve deniz ayrıntıları ↓",
      fish: "Mevsim balıkları",
      fishSource: "Et ve Süt Kurumu",
      fishNote: "Günün avı ve tezgâhtaki ürün değişebilir.",
      fishArchive: "Arşivden: Boğaziçi lüferi",
      events: /organizasyon/,
      digest: "Kısa haber dizini",
    },
    en: {
      highlights: "Highlights from this issue",
      archive: "Newspaper archive",
      loadingClippings: "Loading newspaper clippings…",
      clippingsUnavailable: "The clippings could not be loaded. You can open them in the archive.",
      headlinesUnavailable: "The headlines could not be loaded. Select the date to open the full issue.",
      contents: "Contents",
      guideNews: "Guide news",
      nostalgia: "From the archive",
      topic: "Topic",
      field: "Field briefing and calendar",
      weatherTitle: "Weather and sea conditions",
      weather: "Weather forecast",
      marine: "Wind and sea conditions",
      marineReport: /wind|Marmara|waves?/i,
      fieldLink: "Weather and sea conditions in detail ↓",
      fish: "Seasonal fish",
      fishSource: "Meat and Milk Board",
      fishNote: "The catch and what is on sale can vary from day to day.",
      fishArchive: "From the archive: Bluefish in the Bosphorus",
      events: /\bevents?\b/i,
      digest: "News in brief",
    },
  };

  const december27 = {
    date: "2026-12-27",
    highlights: [
      { section: "İstanbul’da bugün", title: "AKM’de klarnetle pazar akşamı", target: "haber-karti-akm-klarnet",
        image: "img/2026-12-27/akm.jpg", credit: "Karakalem · CC BY-SA 4.0" },
      { section: "Nostalji", title: "Ay ufkundan görünen Dünya", target: "nostaljik-baslik",
        image: "img/2026-12-27/earthrise-orig.jpg", credit: "William Anders · NASA" },
      { section: "Gazete Arşivi", title: "1934’ün seyyah tercümanları", href: "gazete-arsivi/#kupur-kurun-1934-12-29-s3",
        image: "gazete-arsivi/kupurler/kurun-1934.png", credit: "Kurun · İÜ Kütüphanesi", archive: true },
    ],
    briefs: [
      { title: "M12 ücretsiz", summary: "60. Yıl Parkı–Kazım Karabekir arasında ücretsiz hizmet 2 Ocak’a kadar sürüyor.", target: "haber-karti-m12-ucretsiz" },
      { title: "Yoko Ono sergisinde son gün", summary: "Sakıp Sabancı Müzesi’nde son bilet 17.30’a kadar.", target: "haber-karti-yoko-ono-son-gun" },
      { title: "Kadıköy’de yapay zekâ", summary: "TESAK’taki sorumlu yapay zekâ söyleşisi saat 14.00’te.", target: "haber-karti-tesak-sorumlu-yapay-zeka" },
      { title: "Aroya İstanbul’da", summary: "Gemi takibi, 26 Aralık saat 05.28’de İstanbul’a ulaştığını gösteriyor.", target: "haber-karti-aroya-istanbul-varis" },
      { title: "Sent Antuan’da Türkçe ayin", summary: "Kilisenin olağan pazar programında Türkçe ayin 18.00’de.", target: "haber-karti-kutsal-aile-pazari" },
    ],
    marginPhotos: {
      digest: {
        target: "yv-baslik-1",
        image: "img/2026-12-25/galata.webp",
        alt: "Kaptan İlyas Mert vapuru Galata Köprüsü önünde",
        caption: "Galata Köprüsü önünde Kaptan İlyas Mert vapuru, 25 Mart 2024.",
        source: "https://commons.wikimedia.org/wiki/File:Ferry_Kaptan_Ilyas_Mert_in_front_of_the_Galata_Bridge_and_tower,_March_2024_01.jpg",
        credit: "Calistemon",
        licence: "CC BY-SA 4.0",
        terms: "https://creativecommons.org/licenses/by-sa/4.0/",
      },
      lead: {
        target: "haber-karti-topkapi-yilbasi",
        image: "img/2026-12-27/fotograf-sutunu/topkapi-bab-i-humayun.jpg",
        alt: "Topkapı Sarayı’nın Bâb-ı Hümâyun kapısı ve önündeki meydan",
        caption: "Bâb-ı Hümâyun, Topkapı Sarayı. 1890 tarihli fotokrom baskı.",
        source: "https://commons.wikimedia.org/wiki/File:Imperial_gate,_Topkapi_Palace,_Constantinople,_Turkey_LCCN2003653108.tif",
        credit: "Library of Congress · ppmsca.03036",
        licence: "Kamu malı",
        terms: "https://commons.wikimedia.org/wiki/File:Imperial_gate,_Topkapi_Palace,_Constantinople,_Turkey_LCCN2003653108.tif#Licensing",
      },
      theme: {
        target: "nostaljik-baslik",
        image: "img/2026-12-27/fotograf-sutunu/apollo-8-donus.jpg",
        alt: "Apollo 8 kapsülü USS Yorktown’un yanındaki vinçle kaldırılırken",
        caption: "Pasifik’e inen Apollo 8 kapsülü USS Yorktown’a alınıyor, 27 Aralık 1968.",
        source: "https://images-api.nasa.gov/search?nasa_id=S68-56304",
        credit: "NASA · S68-56304",
        licence: "NASA kullanım koşulları",
        terms: "https://www.nasa.gov/nasa-brand-center/images-and-media/",
      },
    },
  };

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  async function readArchive() {
    const response = await fetch(archiveUrl, { cache: "no-cache" });
    if (!response.ok) throw new Error("Gazete Arşivi açılmadı.");
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const selections = Array.from(page.querySelectorAll(".archive-selection[data-selection-page]"), group => ({
      label: group.querySelector(".selection-title").textContent.trim(),
      url: new URL(group.dataset.selectionPage, archiveUrl),
      cards: group.querySelectorAll(".archive-grid .press-card"),
    }));
    if (!selections.length) throw new Error("Gazete Arşivi seçkileri yüklenemedi.");
    return selections;
  }

  function renderClipping(original, selectionUrl) {
    const card = document.importNode(original, true);
    card.removeAttribute("id");
    card.querySelectorAll("a[href], img[src]").forEach(node => {
      const attribute = node.tagName === "IMG" ? "src" : "href";
      node.setAttribute(attribute, new URL(node.getAttribute(attribute), archiveUrl).href);
    });

    const copy = card.querySelector(".press-copy");
    const previousHeading = copy?.querySelector("h2");
    if (previousHeading) {
      const title = make("h4");
      const link = make("a", "", previousHeading.textContent.trim());
      const url = new URL(selectionUrl);
      if (original.id) url.hash = original.id;
      link.href = url.href;
      title.append(link);
      copy.before(title);
      previousHeading.remove();
    }
    const visual = card.querySelector(".press-visual");
    if (copy && visual) copy.after(visual);
    return card;
  }

  function renderSelection(selection) {
    const group = make("section", "front-archive-selection");
    group.append(make("h3", "front-selection-title", selection.label));
    const list = make("ul", "front-clippings");
    selection.cards.forEach(card => {
      const item = make("li");
      item.append(renderClipping(card, selection.url));
      list.append(item);
    });
    group.append(list);
    return group;
  }

  function showArchive(language) {
    archive.hidden = false;
    selections.lang = "tr";
    if (!archiveRequest || !archiveStatus.hidden) archiveStatus.textContent = frontCopy[language].loadingClippings;
    if (archiveRequest) return archiveRequest;
    archiveStatus.hidden = false;
    archiveRequest = readArchive().then(items => {
      selections.replaceChildren(...items.map(renderSelection));
      archiveStatus.hidden = true;
      return items[0];
    }).catch(() => {
      const copy = frontCopy[document.documentElement.lang] || frontCopy.tr;
      archiveStatus.textContent = copy.clippingsUnavailable;
      archiveRequest = null;
      return null;
    });
    return archiveRequest;
  }

  function foldContents(contents, language) {
    const details = make("details", "paper-contents yv-icindekiler");
    details.append(make("summary", "", frontCopy[language].contents));
    contents.replaceWith(details);
    const heading = contents.querySelector(":scope > h3");
    if (heading) heading.remove();
    contents.classList.remove("yv-icindekiler");
    details.append(contents);
  }

  function foldFaith(faith) {
    const heading = faith.querySelector(":scope > h3");
    if (!heading) return;
    const details = make("details", "paper-faith-details");
    const summary = make("summary");
    summary.append(heading);
    const grid = make("div", "paper-faith-grid");
    grid.append(...faith.children);
    details.append(summary, grid);
    faith.classList.add("paper-faith");
    faith.append(details);
  }

  const issueTarget = /^(nostaljik-baslik|yv-baslik-\d+|yv-saha-ayrinti-\d+|haber-karti-[a-z0-9]+(?:-[a-z0-9]+)*)$/;
  const sentenceBoundaries = typeof Intl.Segmenter === "function" ? {
    tr: new Intl.Segmenter("tr", { granularity: "sentence" }),
    en: new Intl.Segmenter("en", { granularity: "sentence" }),
  } : {};
  const seasonalFish = [
    { tr: "Hamsi", en: "Anchovy", months: ["11", "12", "01", "02"], source: "https://www.esk.gov.tr/tr/10976/HAMSI" },
    { tr: "İstavrit", en: "Horse mackerel", months: ["11", "12", "01", "02"], source: "https://www.esk.gov.tr/tr/10984/ISTAVRIT" },
    { tr: "Lüfer", en: "Bluefish", months: ["10", "11", "12", "01"], source: "https://www.esk.gov.tr/tr/10980/LUFER" },
  ];

  async function mobilStories(date) {
    try {
      const response = await fetch("mobil/" + date + "/kartlar.json", { cache: "no-cache" });
      if (!response.ok) return new Map();
      const { date: publishedDate, cards, format } = await response.json();
      if (publishedDate !== date || !Array.isArray(cards)) return new Map();
      const prefix = "#yevmiye-" + date + "~";
      const summary = format === "daily-summary";
      const stories = summary ? cards.flatMap(card => Array.isArray(card?.links) ? card.links : []) : cards;
      const targets = new Map();
      for (const card of stories) {
        if (typeof card?.href !== "string" || !URL.canParse(card.href, document.baseURI)) continue;
        const hash = new URL(card.href, document.baseURI).hash;
        const target = hash.slice(prefix.length);
        if (hash.startsWith(prefix) && issueTarget.test(target) && (!summary || !targets.has(target))) {
          targets.set(target, card);
        }
      }
      return targets;
    } catch {
      return new Map();
    }
  }

  function textWithoutSources(paragraph) {
    if (!paragraph) return "";
    const copy = paragraph.cloneNode(true);
    copy.querySelectorAll(".src, .n").forEach(link => link.remove());
    return copy.textContent.replace(/\s+/g, " ").trim();
  }

  function firstSentence(text, language) {
    // The full stop in names such as "60. Yıl Parkı" marks an ordinal.
    const forSegmentation = text.replace(/(\d)\.(?=\s+Yıl\b)/g, "$1·");
    const first = sentenceBoundaries[language]?.segment(forSegmentation).containing(0);
    return (first ? text.slice(0, first.segment.length) : text).trim();
  }

  function displayDate(date, language, includeYear = false) {
    const formatter = new Intl.DateTimeFormat(language === "en" ? "en-GB" : "tr-TR", {
      day: "numeric", month: "long", weekday: "long", timeZone: "UTC",
      ...(includeYear && { year: "numeric" }),
    });
    return formatter.format(new Date(date + "T12:00:00Z"));
  }

  function weekDay(issue, article, language) {
    const copy = frontCopy[language];
    const group = make("section", "front-week-day");
    const issueLink = make("a");
    const route = "#yevmiye-" + issue.tarih;
    issueLink.href = route;
    const date = make("time", "", language === "en" ? displayDate(issue.tarih, language, true) : issue.baslik.replace(", ", " "));
    date.dateTime = issue.tarih;
    issueLink.append(date);
    const heading = make("h3", "front-selection-title");
    heading.append(issueLink);
    group.append(heading);

    if (!article) {
      group.append(make("p", "front-archive-status", copy.headlinesUnavailable));
      return group;
    }

    const list = make("ul", "front-week-stories");
    const sections = [
      [copy.guideNews, "#gunun-gundemi .birlesik-kart h3"],
      [copy.nostalgia, "#gunun-nostaljigi h2, #gunun-nostaljigi h3, .yv-item:has(.yv-nostalji-devam) h4"],
      [copy.topic, "#tema-baslik"],
    ];
    const articleLanguage = article.lang === "en" ? "en" : "tr";
    for (const [label, selector] of sections) {
      for (const title of article.querySelectorAll(selector)) {
        const story = title.closest(".birlesik-kart, .yv-item, .birlesik-kose");
        const target = title.id === "tema-baslik" ? "gunun-temasi" : title.matches("h4") ? story?.id : title.id;
        const link = make("a", "", title.textContent.trim());
        link.href = target ? route + "~" + target : route;
        link.lang = articleLanguage;
        const item = make("li");
        const newsHeading = make("h4");
        newsHeading.append(link);
        item.append(make("p", "front-week-label", label), newsHeading);
        const paragraph = story?.querySelector(":scope > p:not(.birlesik-etiket, .yv-not)");
        let summary = firstSentence(textWithoutSources(paragraph), articleLanguage);
        if (summary.length > 200) summary = summary.slice(0, 200).replace(/\s+\S*$/, "") + "…";
        if (summary) {
          const excerpt = make("p", "front-week-summary", summary);
          excerpt.lang = articleLanguage;
          item.append(excerpt);
        }
        list.append(item);
      }
    }
    if (list.childElementCount) group.append(list);
    return group;
  }

  async function showWeek(issues, readIssue, language) {
    const run = ++weekRun;
    const latest = issues[0].tarih;
    // Nüsha akşamdan çıkabilir. Haftayı ziyaretçinin saati yerine nüshanın tarihi belirler.
    const monday = new Date(latest + "T00:00:00Z");
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
    const start = monday.toISOString().slice(0, 10);
    const earlier = issues.filter(issue => issue.birlesik && issue.tarih >= start && issue.tarih < latest)
      .sort((a, b) => b.tarih.localeCompare(a.tarih));
    if (!earlier.length) return;

    const days = await Promise.all(earlier.map(async issue => {
      const article = await readIssue(issue).catch(() => null);
      return weekDay(issue, article, language);
    }));
    if (run !== weekRun || location.hash) return;
    weekDays.replaceChildren(...days);
    week.hidden = false;
  }

  function addFieldPanel(root, body, field, before, jump, language) {
    const date = body.closest("article[data-tarih]")?.dataset.tarih;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return;

    const copy = frontCopy[language];
    const cards = field?.nextElementSibling?.querySelectorAll(":scope > .yv-item h4") || [];
    const weatherHeading = Array.from(cards).find(node => node.textContent.trim() === copy.weatherTitle ||
      (language === "en" && node.id.includes("-hava-")));
    const reports = weatherHeading?.parentElement.querySelectorAll(
      ":scope > p:not(.yv-etki, .yv-not), :scope > .yv-detay > p",
    ) || [];
    const weather = firstSentence(textWithoutSources(reports[0]), language);
    const wind = Array.from(reports).slice(1).map(textWithoutSources)
      .find(text => copy.marineReport.test(text));
    const fish = seasonalFish.filter(item => item.months.includes(date.slice(5, 7)));
    if (!weather && !wind && !fish.length) return;

    const panel = make("nav", "paper-field-panel");
    panel.setAttribute("aria-labelledby", "paper-field-title");
    const header = make("header", "paper-field-heading");
    const title = make("h3", "", copy.field);
    title.id = "paper-field-title";
    const time = make("time", "", displayDate(date, language));
    time.dateTime = date;
    header.append(title, time);
    const grid = make("dl", "paper-field-grid");
    function entry(label, value) {
      const item = make("div");
      const description = make("dd");
      description.append(value);
      item.append(make("dt", "", label), description);
      grid.append(item);
      return description;
    }
    if (weather) entry(copy.weather, weather);
    if (wind) entry(copy.marine, wind);
    if (fish.length) {
      const choices = make("span");
      fish.forEach((item, index) => {
        const source = make("a", "", item[language]);
        source.href = item.source;
        source.setAttribute("aria-label", item[language] + " · " + copy.fishSource);
        if (index) choices.append(", ");
        choices.append(source);
      });
      const description = entry(copy.fish, choices);
      description.append(make("span", "paper-field-note", copy.fishNote));
      if (fish.some(item => item.tr === "Lüfer")) {
        const archive = make("a", "paper-field-note", copy.fishArchive);
        archive.href = "#haftalik-2026-11-10~hf-i-13";
        description.append(archive);
      }
    }
    panel.append(header, grid);
    if (weatherHeading?.id) {
      const more = issueLink({ target: weatherHeading.id }, root, date, jump);
      if (more) {
        more.classList.add("paper-field-link");
        more.textContent = copy.fieldLink;
        panel.append(more);
      }
    }
    before.before(panel);
  }

  function dailyStories(body, mobile, language) {
    const field = body.querySelector("#gunun-sahasi")?.nextElementSibling;
    const items = [
      ...(field?.querySelectorAll(":scope > .yv-item") || []),
      ...body.querySelectorAll(".yv-inanc .yv-inanc-gun"),
    ];
    return items.flatMap(item => {
      const heading = item.querySelector("h4[id]");
      if (!heading || !issueTarget.test(heading.id)) return [];
      const card = mobile.get(heading.id);
      const paragraph = item.querySelector(".yv-kisa") || item.querySelector("p:not(.yv-not)");
      const summary = firstSentence(typeof card?.text === "string" && card.text.trim() ? card.text : textWithoutSources(paragraph), language);
      if (!summary) return [];
      const title = typeof card?.title === "string" && card.title.trim() ? card.title.trim() : heading.textContent.trim();
      return [{ title, summary, target: heading.id, visual: storyVisual(heading), event: frontCopy[language].events.test(heading.textContent) }];
    });
  }

  function storyVisual(heading) {
    const next = heading.nextElementSibling;
    const figure = next?.matches("figure:has(img)") ? next :
      next?.querySelector("figure:has(img)") || heading.closest("#gunun-nostaljigi")?.querySelector("figure:has(img)");
    const image = figure?.querySelector("img[src]")?.src;
    if (!image) return null;
    const credit = Array.from(figure.querySelectorAll("figcaption a"), link => link.textContent.trim()).join(" · ");
    return { image, credit, archive: figure.dataset.gorselTuru === "arsiv-belgesi" };
  }

  function archiveHighlight(selection, language) {
    const card = selection?.cards[0];
    const title = card?.querySelector(".press-copy h2")?.textContent.trim();
    if (!title) return null;
    const href = new URL(selection.url);
    if (card.id) href.hash = card.id;
    const figure = card.querySelector(".press-visual");
    const image = figure?.querySelector("img[src]")?.getAttribute("src");
    return {
      section: frontCopy[language].archive,
      title,
      titleLanguage: "tr",
      href: href.href,
      image: image ? new URL(image, archiveUrl).href : null,
      credit: [card.querySelector(".press-name"), figure?.querySelector("figcaption a")].filter(Boolean)
        .map(node => node.textContent.trim()).join(" · "),
      archive: figure?.dataset.gorselTuru !== "editorial",
    };
  }

  function issueLink(item, root, date, jump) {
    const link = make("a");
    if (item.href) {
      link.href = item.href;
      return link;
    }
    if (!issueTarget.test(item.target)) return null;
    const target = root.querySelector("#" + item.target);
    if (!target) return null;
    link.href = "#yevmiye-" + date + "~" + item.target;
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey) return;
      event.preventDefault();
      const details = target.closest("details");
      if (details) details.open = true;
      target.setAttribute("tabindex", "-1");
      target.classList.add("yv-icindekiler-hedef");
      target.focus({ preventScroll: true });
      jump(item.target);
    });
    return link;
  }

  function addPromo(item, root, date, jump) {
    const link = issueLink(item, root, date, jump);
    if (!link) return;
    if (item.image) {
      const image = make("img", "paper-promo-photo");
      image.src = item.image;
      image.alt = "";
      image.classList.toggle("paper-promo-document", Boolean(item.archive));
      image.addEventListener("error", () => {
        image.remove();
        link.classList.add("paper-promo-text");
      }, { once: true });
      link.append(image);
    } else {
      link.classList.add("paper-promo-text");
    }
    const copy = make("span", "paper-promo-copy");
    const title = make("strong", "", item.title);
    if (item.titleLanguage) title.lang = item.titleLanguage;
    copy.append(make("span", "paper-kicker", item.section), title);
    if (item.credit) copy.append(make("small", "", item.credit));
    link.append(copy);
    promo.append(link);
    promo.hidden = false;
  }

  function addDigest(briefs, root, date, lead, jump, language) {
    const digest = make("nav", "paper-digest");
    digest.setAttribute("aria-labelledby", "paper-digest-title");
    const title = make("h3", "", frontCopy[language].digest);
    title.id = "paper-digest-title";
    const list = make("ul");
    briefs.forEach(item => {
      const link = issueLink(item, root, date, jump);
      if (!link) return;
      const entry = make("li");
      link.append(make("strong", "", item.title), make("span", "", item.summary));
      entry.append(link);
      list.append(entry);
    });
    if (!list.childElementCount) return;
    digest.append(title, list);
    lead.before(digest);
    lead.parentElement.classList.add("paper-with-digest");
    return digest;
  }

  function addMarginPhoto(container, item, root, date, jump) {
    if (!container) return;
    const link = issueLink(item, root, date, jump);
    if (!link) return;

    const slot = make("div", "paper-margin-photo");
    const figure = make("figure");
    figure.dataset.gorselTuru = "editorial";
    const picture = make("picture");
    const source = make("source");
    source.media = "(min-width: 1041px)";
    source.srcset = item.image;
    const image = make("img");
    image.alt = item.alt;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => slot.remove(), { once: true });
    picture.append(source, image);
    link.append(picture);

    const caption = make("figcaption");
    const record = make("a", "", item.credit);
    record.href = item.source;
    const licence = make("a", "", item.licence);
    licence.href = item.terms;
    caption.append(make("span", "", item.caption), record, " · ", licence);
    figure.append(link, caption);
    slot.append(figure);
    container.append(slot);
  }

  async function showPrintDetails(root, body, lead, jump, selectionsReady, language) {
    const edition = body.closest("article[data-tarih]");
    const date = edition?.dataset.tarih;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return;
    promo.replaceChildren();
    if (language === "tr" && date === december27.date) {
      december27.highlights.forEach(item => addPromo(item, root, date, jump));
      const digest = addDigest(december27.briefs, root, date, lead, jump, language);
      const photos = december27.marginPhotos;
      if (digest) {
        const column = make("div", "paper-digest-column");
        digest.before(column);
        column.append(digest);
        addMarginPhoto(column, photos.digest, root, date, jump);
      }
      addMarginPhoto(lead, photos.lead, root, date, jump);
      addMarginPhoto(body.querySelector("#gunun-temasi"), photos.theme, root, date, jump);
      return;
    }

    const current = () => edition.isConnected && !location.hash && document.body.classList.contains("frontpage-on");
    const mobile = language === "en" ? new Map() : await mobilStories(date);
    if (!current()) return;

    const stories = dailyStories(body, mobile, language);
    const local = stories.find(item => item.event && item.visual) || stories.find(item => item.visual) || stories[0];
    if (local) addPromo({ section: language === "en" ? "Istanbul" : "İstanbul", ...local, ...local.visual }, root, date, jump);

    const nostalgia = body.querySelector("#nostaljik-baslik");
    if (nostalgia) addPromo({
      section: frontCopy[language].nostalgia,
      title: mobile.get(nostalgia.id)?.title || nostalgia.textContent.trim(),
      target: nostalgia.id,
      ...storyVisual(nostalgia),
    }, root, date, jump);

    addDigest(stories.filter(item => item !== local).slice(0, 5), root, date, lead, jump, language);
    const clipping = archiveHighlight(await selectionsReady, language);
    if (clipping && current()) addPromo(clipping, root, date, jump);
  }

  function hide() {
    archive.hidden = true;
    promo.hidden = true;
    weekRun++;
    week.hidden = true;
    weekDays.replaceChildren();
    if (!document.body.classList.contains("frontpage-on")) return false;
    document.body.classList.remove("frontpage-on");
    return true;
  }

  function show(root, jump, issues, readIssue, english = false) {
    const language = english ? "en" : "tr";
    promo.setAttribute("aria-label", frontCopy[language].highlights);
    const selectionsReady = showArchive(language);
    showWeek(issues, readIssue, language);
    const body = root.querySelector(".yv-birlesik > .yv-body");
    const agenda = body?.querySelector(":scope > #gunun-gundemi");
    const cards = agenda?.querySelectorAll(":scope > .birlesik-kart");
    if (!cards?.length) return;

    const contents = body.querySelector(":scope > nav.yv-icindekiler");
    if (contents) foldContents(contents, language);

    const faith = body.querySelector(":scope > .yv-inanc");
    const field = body.querySelector(":scope > #gunun-sahasi");
    if (faith) foldFaith(faith);
    if (faith || field) {
      if (field) field.before(agenda);
      else faith.after(agenda);
      agenda.setAttribute("data-paper-lead", "");
    }
    addFieldPanel(root, body, field, agenda, jump, language);
    const [lead, ...support] = cards;
    lead.classList.add("paper-lead");
    if (support.length) {
      const column = make("div", "paper-support");
      column.append(...support);
      agenda.append(column);
    }
    document.body.classList.add("frontpage-on");
    showPrintDetails(root, body, lead, jump, selectionsReady, language);
  }

  window.YevmiyeOnSayfa = { show, hide };
})();
