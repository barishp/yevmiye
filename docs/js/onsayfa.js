(function () {
  "use strict";

  const archive = document.getElementById("front-archive");
  const archiveUrl = new URL(archive.querySelector(".front-archive-link").href);
  const selections = archive.querySelector(".front-archive-selections");
  const archiveStatus = archive.querySelector(".front-archive-status");
  let archiveRequest;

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

    const previousHeading = card.querySelector(".press-copy h2");
    if (previousHeading) {
      const title = make("h4");
      const link = make("a", "", previousHeading.textContent.trim());
      const url = new URL(selectionUrl);
      if (original.id) url.hash = original.id;
      link.href = url.href;
      title.append(link);
      previousHeading.parentElement.before(title);
      previousHeading.remove();
    }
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
    if (archiveRequest) return;
    archiveStatus.hidden = false;
    archiveStatus.textContent = "Kupürler yükleniyor…";
    archiveRequest = readArchive().then(({ items, complete }) => {
      selections.replaceChildren(...items.map(renderSelection));
      archiveStatus.hidden = complete;
      if (!complete) {
        archiveStatus.textContent = "Bazı seçkiler yüklenemedi. Arşivden açabilirsiniz.";
        archiveRequest = null;
      }
    }).catch(() => {
      archiveStatus.textContent = "Kupürler yüklenemedi. Arşivden açabilirsiniz.";
      archiveRequest = null;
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

  function hide() {
    archive.hidden = true;
    if (!document.body.classList.contains("frontpage-on")) return false;
    document.body.classList.remove("frontpage-on");
    return true;
  }

  function show(root) {
    showArchive();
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
  }

  window.YevmiyeOnSayfa = { show, hide };
})();
