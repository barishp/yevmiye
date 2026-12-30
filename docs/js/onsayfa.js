(function () {
  "use strict";

  const archive = document.getElementById("front-archive");
  const archiveUrl = new URL(archive.querySelector(".front-archive-link").href);
  const selections = archive.querySelector(".front-archive-selections");
  const archiveStatus = archive.querySelector(".front-archive-status");
  const promo = document.getElementById("paper-promo");
  let archiveRequest;
  let archiveVersion = 0;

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
      date: /^(\d{4}-\d{2}-\d{2})\/$/.exec(group.dataset.selectionPage)?.[1],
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
    group.dataset.selectionDate = selection.date;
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

  function showArchive(range) {
    if (!range) return Promise.resolve(null);
    const ticket = ++archiveVersion;
    archive.hidden = false;
    archiveStatus.hidden = false;
    archiveStatus.textContent = "Kupürler yükleniyor…";
    selections.replaceChildren();
    if (!archiveRequest) {
      archiveRequest = readArchive().catch(error => {
        archiveRequest = null;
        throw error;
      });
    }
    return archiveRequest.then(items => {
      if (ticket !== archiveVersion) return null;
      const visible = items.filter(item => item.date && item.date >= range[0] && item.date <= range[1])
        .sort((a, b) => b.date.localeCompare(a.date));
      selections.replaceChildren(...visible.map(renderSelection));
      archiveStatus.hidden = visible.length > 0;
      if (!visible.length) archiveStatus.textContent = "Bu hafta için yayımlanmış gazete seçkisi bulunmuyor.";
      return visible[0] || null;
    }).catch(() => {
      if (ticket === archiveVersion) archiveStatus.textContent = "Kupürler yüklenemedi. Arşivden açabilirsiniz.";
      return null;
    });
  }

  function foldContents(contents) {
    const details = make("details", "paper-contents yv-icindekiler");
    details.append(make("summary", "", "İçindekiler"));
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
  const sentenceBoundary = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("tr", { granularity: "sentence" }) : null;
  const seasonalFish = [
    { name: "Hamsi", months: ["11", "12", "01", "02"], source: "https://www.esk.gov.tr/tr/10976/HAMSI" },
    { name: "İstavrit", months: ["11", "12", "01", "02"], source: "https://www.esk.gov.tr/tr/10984/ISTAVRIT" },
    { name: "Lüfer", months: ["10", "11", "12", "01"], source: "https://www.esk.gov.tr/tr/10980/LUFER" },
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

  function firstSentence(text) {
    return sentenceBoundary?.segment(text).containing(0)?.segment.trim() || text.trim();
  }

  function renderFieldPanel(article, date, href) {
    const field = Array.from(article?.querySelectorAll(".yv-h") || [])
      .find(node => node.textContent.includes("bugünün sahası"));
    const cards = Array.from(field?.nextElementSibling?.querySelectorAll(".yv-item h4") || []);
    const weatherHeading = cards.find(node => node.textContent.trim() === "Hava ve deniz");
    const reports = weatherHeading?.parentElement.querySelectorAll(
      ":scope > p:not(.yv-etki, .yv-not), :scope > .yv-detay > p",
    ) || [];
    const weather = firstSentence(textWithoutSources(reports[0]));
    const wind = Array.from(reports).slice(1).map(textWithoutSources)
      .find(text => /rüzg[âa]r|Marmara|dalga/i.test(text));
    const fish = seasonalFish.filter(item => item.months.includes(date.slice(5, 7)));
    const panel = make("section", "paper-field-panel");
    panel.dataset.fieldDate = date;
    panel.setAttribute("aria-label", "Bugünün sahası");
    const header = make("header", "paper-field-heading");
    const title = make("h3", "", "Bugünün sahası");
    const label = new Intl.DateTimeFormat("tr-TR", {
      day: "numeric", month: "long", weekday: "long", timeZone: "UTC",
    }).format(new Date(date + "T12:00:00Z"));
    const time = make("time", "", label);
    time.dateTime = date;
    header.append(title, time);
    panel.append(header);
    if (!field) {
      panel.append(make("p", "paper-field-link", "Bugünün saha bilgileri henüz yayında değil."));
      return panel;
    }
    const grid = make("dl", "paper-field-grid");
    function entry(label, value) {
      const item = make("div");
      const description = make("dd");
      description.append(value);
      item.append(make("dt", "", label), description);
      grid.append(item);
      return description;
    }
    if (weather) entry("Hava tahmini", weather);
    if (wind) entry("Rüzgâr ve deniz", wind);
    for (const label of ["Deniz ulaşımı", "Kara ulaşımı", "Müzeler ve ören yerleri"]) {
      const heading = cards.find(node => node.textContent.trim() === label);
      const text = firstSentence(textWithoutSources(heading?.parentElement.querySelector(".yv-kisa, p")));
      if (text) entry(label, text);
    }
    if (fish.length) {
      const choices = make("span");
      fish.forEach((item, index) => {
        const source = make("a", "", item.name);
        source.href = item.source;
        source.setAttribute("aria-label", item.name + " · Et ve Süt Kurumu");
        if (index) choices.append(", ");
        choices.append(source);
      });
      const description = entry("Mevsim balıkları", choices);
      description.append(make("span", "paper-field-note", "Günün avı ve tezgâhtaki ürün değişebilir."));
      if (fish.some(item => item.name === "Lüfer")) {
        const archive = make("a", "paper-field-note", "Arşivden: Boğaziçi lüferi");
        archive.href = "#haftalik-2026-11-10~hf-i-13";
        description.append(archive);
      }
    }
    panel.append(grid);
    if (href) {
      const more = make("a", "paper-field-link", "Bugünün saha ayrıntılarını aç →");
      more.href = href;
      panel.append(more);
    }
    return panel;
  }

  function showDaily(target, today, skyCopy = false) {
    if (!today) return;
    const job = make("div", "paper-daily-inner");
    target.replaceChildren(job);
    today.article.then(article => {
      if (!job.isConnected) return;
      const sky = skyCopy && article?.querySelector(".yv-sky");
      if (sky) job.append(sky.cloneNode(true));
      job.append(renderFieldPanel(article, today.date, today.href));
    });
  }

  function dailyStories(body, mobile) {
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
      const summary = firstSentence(typeof card?.text === "string" && card.text.trim() ? card.text : textWithoutSources(paragraph));
      if (!summary) return [];
      const title = typeof card?.title === "string" && card.title.trim() ? card.title.trim() : heading.textContent.trim();
      return [{ title, summary, target: heading.id, visual: storyVisual(heading), event: heading.textContent.includes("organizasyon") }];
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

  function archiveHighlight(selection) {
    const card = selection?.cards[0];
    const title = card?.querySelector(".press-copy h2")?.textContent.trim();
    if (!title) return null;
    const href = new URL(selection.url);
    if (card.id) href.hash = card.id;
    const figure = card.querySelector(".press-visual");
    const image = figure?.querySelector("img[src]")?.getAttribute("src");
    return {
      section: "Gazete Arşivi",
      title,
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
      if (target.closest("[hidden]")) return;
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
    copy.append(make("span", "paper-kicker", item.section), make("strong", "", item.title));
    if (item.credit) copy.append(make("small", "", item.credit));
    link.append(copy);
    promo.append(link);
    promo.hidden = false;
  }

  function addDigest(briefs, root, date, lead, jump) {
    const digest = make("nav", "paper-digest");
    digest.setAttribute("aria-labelledby", "paper-digest-title");
    const title = make("h3", "", "Kısa haber dizini");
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

  async function showPrintDetails(root, body, lead, jump, selectionsReady, today) {
    const edition = body.closest("article[data-tarih]");
    const date = edition?.dataset.tarih;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return;
    promo.replaceChildren();
    if (date === december27.date && date === today) {
      december27.highlights.forEach(item => addPromo(item, root, date, jump));
      const digest = addDigest(december27.briefs, root, date, lead, jump);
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
    const mobile = await mobilStories(date);
    if (!current()) return;

    const stories = date === today ? dailyStories(body, mobile) :
      Array.from(body.querySelectorAll("#gunun-gundemi .birlesik-kart h3[id]")).map(heading => ({
        title: heading.textContent.trim(), target: heading.id, visual: storyVisual(heading),
        summary: firstSentence(textWithoutSources(heading.closest(".birlesik-kart").querySelector("p"))),
      }));
    const local = stories.find(item => item.event && item.visual) || stories.find(item => item.visual) || stories[0];
    if (local) addPromo({ section: date === today ? "İstanbul" : "Gündem", ...local, ...local.visual }, root, date, jump);

    const nostalgia = body.querySelector("#nostaljik-baslik");
    if (nostalgia) addPromo({
      section: "Nostalji",
      title: mobile.get(nostalgia.id)?.title || nostalgia.textContent.trim(),
      target: nostalgia.id,
      ...storyVisual(nostalgia),
    }, root, date, jump);

    addDigest(stories.filter(item => item !== local).slice(0, 5), root, date, lead, jump);
    const clipping = archiveHighlight(await selectionsReady);
    if (clipping && current()) addPromo(clipping, root, date, jump);
  }

  function hide() {
    archiveVersion++;
    archive.hidden = true;
    promo.hidden = true;
    if (!document.body.classList.contains("frontpage-on")) return false;
    document.body.classList.remove("frontpage-on");
    return true;
  }

  function show(root, jump, range, today) {
    const selectionsReady = showArchive(range);
    const body = root.querySelector(".yv-birlesik > .yv-body");
    const agenda = body?.querySelector(":scope > #gunun-gundemi");
    const cards = agenda?.querySelectorAll(":scope > .birlesik-kart");
    if (!cards?.length) return;

    const contents = body.querySelector(":scope > nav.yv-icindekiler");
    if (contents) foldContents(contents);

    const faith = body.querySelector(":scope > .yv-inanc");
    const field = body.querySelector(":scope > #gunun-sahasi");
    const dailyMismatch = today && body.closest("article[data-tarih]")?.dataset.tarih !== today.date;
    if (dailyMismatch) {
      [faith, field, field?.nextElementSibling, ...body.querySelectorAll(":scope > .yv-sky, :scope > .yv-intro")]
        .filter(Boolean).forEach(node => { node.hidden = true; });
    } else if (faith) {
      foldFaith(faith);
    }
    if (faith || field) {
      if (field) field.before(agenda);
      else faith.after(agenda);
      agenda.setAttribute("data-paper-lead", "");
    }
    const daily = make("div", "paper-daily");
    agenda.before(daily);
    showDaily(daily, today, dailyMismatch);
    if (dailyMismatch) {
      const calendar = document.getElementById("mast-calendars");
      calendar.hidden = true;
      today.article.then(article => {
        if (!daily.isConnected || !document.body.classList.contains("frontpage-on") || location.hash) return;
        const leaf = article?.querySelector(":scope > .yv-leaf");
        if (leaf) {
          const time = make("time", "mast-today-date", new Intl.DateTimeFormat("tr-TR", {
            day: "numeric", month: "long", timeZone: "UTC",
          }).format(Date.parse(today.date + "T00:00:00Z")) + " takvimi");
          time.dateTime = today.date;
          calendar.replaceChildren(time, leaf.cloneNode(true));
          calendar.hidden = false;
        }
      });
    }
    const [lead, ...support] = cards;
    lead.classList.add("paper-lead");
    if (support.length) {
      const [secondary, ...remaining] = support;
      const column = make("div", "paper-support");
      column.append(secondary);
      if (remaining.length) {
        const stories = make("div", "paper-story-columns");
        stories.append(...remaining);
        column.append(stories);
      }
      agenda.append(column);
    }
    document.body.classList.add("frontpage-on");
    showPrintDetails(root, body, lead, jump, selectionsReady, today?.date);
  }

  window.YevmiyeOnSayfa = { show, hide, showArchive, showDaily };
})();
