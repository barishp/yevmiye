(function () {
  "use strict";

  const archive = document.getElementById("front-archive");
  const archiveUrl = new URL(archive.querySelector(".front-archive-link").href);
  const selections = archive.querySelector(".front-archive-selections");
  const archiveStatus = archive.querySelector(".front-archive-status");
  const promo = document.getElementById("paper-promo");
  let archiveRequest;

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
  };

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  async function readSelection(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Gazete Arşivi açılmadı.");
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const cards = page.querySelectorAll(".archive-grid .press-card");
    if (!cards.length) throw new Error("Gazete Arşivi kartları yüklenemedi.");
    return { page, url, cards };
  }

  async function readArchive() {
    const primary = await readSelection(archiveUrl);
    const pages = new Set();
    primary.page.querySelectorAll(".dates a[href]:not([aria-current='page'])").forEach(link => {
      const url = new URL(link.getAttribute("href"), archiveUrl);
      if (url.origin === archiveUrl.origin && url.pathname.startsWith(archiveUrl.pathname) &&
          url.pathname !== archiveUrl.pathname) pages.add(url.href);
    });
    const results = await Promise.allSettled(Array.from(pages, url => readSelection(new URL(url))));
    const available = results.filter(result => result.status === "fulfilled").map(result => result.value);
    return { items: [primary, ...available], complete: available.length === pages.size };
  }

  function renderClipping(original, selectionUrl) {
    const card = document.importNode(original, true);
    card.removeAttribute("id");
    card.querySelectorAll("a[href], img[src]").forEach(node => {
      const attribute = node.tagName === "IMG" ? "src" : "href";
      node.setAttribute(attribute, new URL(node.getAttribute(attribute), selectionUrl).href);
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
    const label = selection.page.querySelector(".dates [aria-current='page']");
    if (label) group.append(make("h3", "front-selection-title", label.textContent.trim()));
    const list = make("ul", "front-clippings");
    selection.cards.forEach(card => {
      const item = make("li");
      item.append(renderClipping(card, selection.url));
      list.append(item);
    });
    group.append(list);
    return group;
  }

  function showArchive() {
    archive.hidden = false;
    if (archiveRequest) return archiveRequest;
    archiveStatus.hidden = false;
    archiveStatus.textContent = "Kupürler yükleniyor…";
    archiveRequest = readArchive().then(({ items, complete }) => {
      selections.replaceChildren(...items.map(renderSelection));
      archiveStatus.hidden = complete;
      if (!complete) {
        archiveStatus.textContent = "Bazı seçkiler yüklenemedi. Arşivden açabilirsiniz.";
        archiveRequest = null;
      }
      return items[0];
    }).catch(() => {
      archiveStatus.textContent = "Kupürler yüklenemedi. Arşivden açabilirsiniz.";
      archiveRequest = null;
      return null;
    });
    return archiveRequest;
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

  const issueTarget = /^(nostaljik-baslik|yv-baslik-\d+|yv-saha-ayrinti-\d+|haber-karti-[a-z0-9]+(?:-[a-z0-9]+)*)$/;
  const sentenceBoundary = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("tr", { granularity: "sentence" }) : null;

  async function mobilStories(date) {
    try {
      const response = await fetch("mobil/" + date + "/kartlar.json", { cache: "no-cache" });
      if (!response.ok) return new Map();
      const { date: publishedDate, cards } = await response.json();
      if (publishedDate !== date || !Array.isArray(cards)) return new Map();
      const prefix = "#yevmiye-" + date + "~";
      return new Map(cards.flatMap(card => {
        if (typeof card?.href !== "string" || !URL.canParse(card.href, document.baseURI)) return [];
        const hash = new URL(card.href, document.baseURI).hash;
        const target = hash.slice(prefix.length);
        return hash.startsWith(prefix) && issueTarget.test(target) ? [[target, card]] : [];
      }));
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
      image: image ? new URL(image, selection.url).href : null,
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
  }

  async function showPrintDetails(root, body, lead, jump, selectionsReady) {
    const edition = body.closest("article[data-tarih]");
    const date = edition?.dataset.tarih;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return;
    promo.replaceChildren();
    if (date === december27.date) {
      december27.highlights.forEach(item => addPromo(item, root, date, jump));
      addDigest(december27.briefs, root, date, lead, jump);
      return;
    }

    const current = () => edition.isConnected && !location.hash && document.body.classList.contains("frontpage-on");
    const mobile = await mobilStories(date);
    if (!current()) return;

    const stories = dailyStories(body, mobile);
    const local = stories.find(item => item.event && item.visual) || stories.find(item => item.visual) || stories[0];
    if (local) addPromo({ section: "İstanbul", ...local, ...local.visual }, root, date, jump);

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
    archive.hidden = true;
    promo.hidden = true;
    if (!document.body.classList.contains("frontpage-on")) return false;
    document.body.classList.remove("frontpage-on");
    return true;
  }

  function show(root, jump) {
    const selectionsReady = showArchive();
    const body = root.querySelector(".yv-birlesik > .yv-body");
    const agenda = body?.querySelector(":scope > #gunun-gundemi");
    const cards = agenda?.querySelectorAll(":scope > .birlesik-kart");
    if (!cards?.length) return;

    const contents = body.querySelector(":scope > nav.yv-icindekiler");
    if (contents) foldContents(contents);

    const faith = body.querySelector(":scope > .yv-inanc");
    const field = body.querySelector(":scope > #gunun-sahasi");
    if (faith || field) {
      (faith || field).before(agenda);
      agenda.setAttribute("data-paper-lead", "");
    }
    const [lead, ...support] = cards;
    lead.classList.add("paper-lead");
    if (support.length) {
      const column = make("div", "paper-support");
      column.append(...support);
      agenda.append(column);
    }
    document.body.classList.add("frontpage-on");
    showPrintDetails(root, body, lead, jump, selectionsReady);
  }

  window.YevmiyeOnSayfa = { show, hide };
})();
