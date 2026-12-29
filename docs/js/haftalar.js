(function () {
  "use strict";
  const section = document.getElementById("haftalar");
  const title = document.getElementById("haftalar-baslik");
  const label = section.querySelector(".week-date-range");
  const days = section.querySelector(".week-days");
  const selector = section.querySelector(".week-selector");
  const previous = section.querySelector(".week-previous");
  const all = section.querySelector(".week-all");
  const pinned = document.getElementById("hafta-takipte");
  const start = "2026-11-14";
  const dayMs = 86400000;
  const monthAndDay = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });
  const forDay = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long", timeZone: "UTC" });
  const years = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const calendar = new Intl.DateTimeFormat("sv-SE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Istanbul" });
  const timestamp = day => Date.parse(day + "T00:00:00Z");
  const firstMonday = timestamp("2026-11-09");
  const weekOf = day => Math.floor((timestamp(day) - firstMonday) / (7 * dayMs)) + 1;
  let version = 0;
  let tracking;

  function make(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }

  function link(href, text) {
    const node = make("a", "", text);
    node.href = href;
    return node;
  }

  function datesOf(number) {
    const monday = firstMonday + (number - 1) * 7 * dayMs;
    return [new Date(Math.max(monday, timestamp(start))), new Date(monday + 6 * dayMs)];
  }

  function windowFor(number) {
    return datesOf(number).map(date => date.toISOString().slice(0, 10));
  }

  function range(number, includeYear) {
    const [from, to] = datesOf(number);
    const beginning = from.getUTCFullYear() !== to.getUTCFullYear() ? years.format(from) :
      from.getUTCMonth() === to.getUTCMonth() ? String(from.getUTCDate()) : monthAndDay.format(from);
    return beginning + "–" + (includeYear || from.getUTCFullYear() !== to.getUTCFullYear() ? years : monthAndDay).format(to);
  }

  function storyList(group) {
    const container = make("div", "week-topic");
    container.append(make("h5", "", group.label));
    const list = make("ul", "week-stories");
    for (const story of group.stories) {
      const item = make("li");
      item.append(link(story.href, story.title));
      if (story.excerpt) item.append(make("p", "", story.excerpt));
      list.append(item);
    }
    container.append(list);
    return container;
  }

  function showDay(date, stories) {
    const day = make("article", "week-day");
    day.dataset.date = date;
    const heading = make("h3", "week-day-heading");
    const time = make("time", "", forDay.format(timestamp(date)));
    time.dateTime = date;
    heading.append(time);
    day.append(heading);
    for (const edition of stories) {
      const card = make("section", "week-edition");
      const header = make("div", "week-edition-head");
      header.append(make("h4", "", edition.label), link(edition.href, "Sayının tamamı →"));
      card.append(header);
      if (edition.currentOnFront) {
        card.append(make("p", "week-front-note", "Son sayının haberleri yukarıda."));
      } else if (edition.unavailable) {
        card.append(make("p", "week-front-note", "Başlıklar yüklenemedi. Sayının tamamını açabilirsiniz."));
      } else if (edition.groups.length) {
        const grid = make("div", "week-topics");
        grid.append(...edition.groups.map(storyList));
        card.append(grid);
      }
      day.append(card);
    }
    return day;
  }

  function showTracking(latest, currentVersion) {
    if (!tracking) {
      tracking = fetch("yevmiye/takipte.json", { cache: "no-cache" }).then(response => response.ok ? response.json() : []);
      tracking = tracking.catch(() => []);
    }
    tracking.then(items => {
      if (currentVersion !== version || !Array.isArray(items)) return;
      const today = calendar.format(new Date());
      const valid = items.filter(item => /^#yevmiye-\d{4}-\d{2}-\d{2}~haber-karti-[a-z0-9-]+$/.test(item.hedef) &&
        item.tarih <= latest && item.son >= today && item.baslik);
      if (!valid.length) return;
      const list = make("ul");
      for (const item of valid) {
        const row = make("li");
        row.append(link(item.hedef, item.baslik));
        list.append(row);
      }
      pinned.replaceChildren(make("h3", "", "Takipte"), list);
      pinned.hidden = false;
    });
  }

  function hide() {
    version++;
    section.hidden = true;
    pinned.hidden = true;
    document.getElementById("week-today").replaceChildren();
  }

  function show(editions, latest, requested, dedicated, loadEdition) {
    const currentVersion = ++version;
    const current = weekOf(latest);
    const number = requested && requested <= current ? requested : current;
    const grouped = new Map();
    for (const edition of editions) {
      if (edition.tarih < start || weekOf(edition.tarih) !== number) continue;
      if (!grouped.has(edition.tarih)) grouped.set(edition.tarih, []);
      grouped.get(edition.tarih).push(edition);
    }

    section.hidden = false;
    pinned.hidden = true;
    title.textContent = number === current ? "Bu hafta" : number === current - 1 ? "Geçen hafta" : number + ". hafta";
    label.textContent = (number === current || number === current - 1 ? number + ". hafta · " : "") +
      range(number, true) + " · " + [...grouped.values()].reduce((count, items) => count + items.length, 0) + " sayı";
    all.hidden = dedicated;
    all.href = "#hafta-" + number;
    previous.hidden = current < 2 || number === current - 1;
    previous.href = "#hafta-" + (current - 1);
    selector.replaceChildren();
    for (let value = current; value >= 1; value--) {
      const item = document.createElement("option");
      item.value = value;
      item.textContent = value + ". hafta · " + range(value, false);
      selector.append(item);
    }
    selector.value = number;
    days.replaceChildren(make("p", "week-front-note", grouped.size ? "Haftanın başlıkları yükleniyor…" : "Bu haftada yayımlanmış sayı kaydı yok."));

    if (number === current) showTracking(latest, currentVersion);
    Promise.all([...grouped].sort(([a], [b]) => b.localeCompare(a)).map(async ([date, items]) => {
      const stories = await Promise.all(items.map(edition => {
        if (!dedicated && edition.type === "daily" && date === latest) {
          return { label: "Günlük YEVMİYE", href: "#yevmiye-" + date, currentOnFront: true };
        }
        return loadEdition(edition);
      }));
      return showDay(date, stories);
    })).then(result => {
      if (currentVersion !== version || !result.length) return;
      days.replaceChildren(...result);
    });
    return {active: number === current, range: windowFor(number)};
  }

  selector.addEventListener("change", () => {
    location.hash = "hafta-" + selector.value;
  });
  window.YevmiyeHaftalar = { show, hide, rangeFor: date => windowFor(weekOf(date)) };
})();
