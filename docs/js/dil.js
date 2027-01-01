/* YEVMİYE dil menüsü. İngilizce nüshalar tarihli, diğer diller istek üzerine çevrilir. */
(function () {
  "use strict";

  var DILLER = [["en","English"],["de","Deutsch"],["fr","Français"],["es","Español"],["it","Italiano"],["pt","Português"],["nl","Nederlands"],["ru","Русский"],["uk","Українська"],["pl","Polski"],["el","Ελληνικά"],["bg","Български"],["ro","Română"],["hu","Magyar"],["cs","Čeština"],["sv","Svenska"],["da","Dansk"],["no","Norsk"],["fi","Suomi"],["ar","العربية"],["fa","فارسی"],["iw","עברית"],["az","Azərbaycanca"],["ka","ქართული"],["zh-CN","中文（简体）"],["zh-TW","中文（繁體）"],["ja","日本語"],["ko","한국어"],["id","Bahasa Indonesia"],["hi","हिन्दी"]];

  var API = { iw: "he", "zh-CN": "zh", "zh-TW": "zh-Hant" };
  var ANAHTAR = "yevmiye-dil";
  var menu = document.getElementById("dil-menu");
  if (!menu || typeof HTMLDialogElement === "undefined") return;
  menu.setAttribute("aria-haspopup", "dialog");

  function kod(l) {
    l = String(l || "").toLowerCase();
    if (!l) return "en";
    if (/^zh-(tw|hk|mo)|^zh-hant/.test(l)) return "zh-TW";
    if (/^zh/.test(l)) return "zh-CN";
    if (/^(he|iw)/.test(l)) return "iw";
    if (/^(nb|nn|no)/.test(l)) return "no";
    return l.split("-")[0];
  }
  function varMi(k) { for (var i = 0; i < DILLER.length; i++) if (DILLER[i][0] === k) return true; return false; }
  function oku() { try { return localStorage.getItem(ANAHTAR); } catch (e) { return null; } }
  function yaz(v) { try { localStorage.setItem(ANAHTAR, v); } catch (e) {} }
  function destek() { return typeof self !== "undefined" && "Translator" in self; }

  var tarayici = kod((navigator.languages && navigator.languages[0]) || navigator.language);

  // ---------- Stil ----------
  var css = document.createElement("style");
  css.textContent =
    ".ydil{width:min(390px,calc(100% - 28px));max-width:none;margin:auto;padding:22px;border:1px solid #d8cbb4;border-top:4px solid #9c291e;border-radius:8px;box-sizing:border-box;background:#fffaf0;color:#252a29;font:inherit;box-shadow:0 12px 40px rgba(14,28,56,.25)}" +
    ".ydil::backdrop{background:rgba(28,23,14,.38)}" +
    ".ydil h2{margin:0 42px 14px 0;font-size:21px;line-height:1.25}" +
    ".ydil-x{position:absolute;top:8px;right:8px;width:40px;height:40px;padding:0;border:0;background:none;font-size:25px;color:inherit;cursor:pointer}" +
    ".ydil-english{display:block;margin:0 0 18px;padding:10px 0;color:#9c291e;font-weight:700;border-bottom:1px solid #d8cbb4}" +
    ".ydil label{display:block;font-size:14px;font-weight:700}" +
    ".ydil select{display:block;width:100%;min-height:44px;margin:7px 0 10px;padding:5px 8px;border:1px solid #b8a98f;border-radius:5px;background:#fff;color:inherit;font:inherit}" +
    ".ydil-evet,.ydil-asli{min-height:44px;padding:0 13px;border:1px solid #9c291e;border-radius:5px;background:#9c291e;color:#fff;font:inherit;font-weight:700;cursor:pointer}" +
    ".ydil-asli{margin:0 0 10px;background:transparent;color:#9c291e}" +
    ".ydil-evet:disabled{opacity:.65;cursor:progress}" +
    ".ydil-not,.ydil-uyari{font-size:13px;line-height:1.4;margin:9px 0 0}" +
    ".ydil-uyari{color:#8d2016}";
  document.head.appendChild(css);

  // ---------- Çeviri ----------
  var cevirmen = null;
  var asil = new Map();        // metin düğümü -> özgün metin
  var sirada = new WeakSet();  // çevrilmekte ya da çevrilmiş düğümler
  var bellek = new Map();      // özgün metin -> çeviri
  var gozlemci = null, bekleyen = null, calisiyor = false;
  var HARF = /[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû]/;

  function uygun(n) {
    var p = n.parentElement;
    if (!p || sirada.has(n)) return false;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|CODE|PRE|SVG|TITLE)$/i.test(p.tagName)) return false;
    if (p.closest(".ydil,.notranslate,[translate='no']")) return false;
    return HARF.test(n.nodeValue);
  }
  function gorunur(el) {
    var r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
    var h = window.innerHeight || 800;
    return r.bottom > -h && r.top < 2.5 * h;
  }
  function adaylar(max) {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, liste = [];
    while ((n = w.nextNode())) {
      if (!uygun(n)) continue;
      if (!gorunur(n.parentElement)) continue;
      liste.push(n);
      if (liste.length >= max) break;
    }
    return liste;
  }
  function cevirDugum(n) {
    var s = n.nodeValue, bas = s.match(/^\s*/)[0], son = s.match(/\s*$/)[0], cekirdek = s.trim();
    sirada.add(n);
    if (bellek.has(cekirdek)) { asil.set(n, s); n.nodeValue = bas + bellek.get(cekirdek) + son; return Promise.resolve(); }
    var islem = cevirmen;
    return islem.translate(cekirdek).then(function (t) {
      if (cevirmen !== islem) return;
      bellek.set(cekirdek, t);
      if (n.nodeValue === s) { asil.set(n, s); n.nodeValue = bas + t + son; }
    }).catch(function () {});
  }
  function tara() {
    if (!cevirmen || calisiyor) return;
    var liste = adaylar(120);
    if (!liste.length) return;
    calisiyor = true;
    var i = 0;
    function isci() { if (!cevirmen || i >= liste.length) return Promise.resolve(); var n = liste[i++]; return cevirDugum(n).then(isci); }
    Promise.all([isci(), isci(), isci(), isci()]).then(function () { calisiyor = false; if (cevirmen) planla(50); });
  }
  function planla(ms) { if (!cevirmen) return; clearTimeout(bekleyen); bekleyen = setTimeout(tara, ms || 250); }

  function baslat(dil, ilerleme, gecerli) {
    var ayar = { sourceLanguage: "tr", targetLanguage: API[dil] || dil };
    return Translator.availability(ayar).then(function (d) {
      if (d === "unavailable") throw new Error("unavailable");
      if (ilerleme) ayar.monitor = function (m) { m.addEventListener("downloadprogress", function (e) { ilerleme(Math.round((e.loaded || 0) * 100)); }); };
      return Translator.create(ayar);
    }).then(function (t) {
      if (gecerli && !gecerli()) { t.destroy(); return false; }
      cevirmen = t;
      document.documentElement.setAttribute("lang", dil === "iw" ? "he" : (API[dil] || dil));
      gozlemci = new MutationObserver(function () { planla(300); });
      gozlemci.observe(document.body, { childList: true, subtree: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      window.addEventListener("hashchange", onScroll);
      document.addEventListener("click", onScroll, true);
      tara();
      return true;
    });
  }
  function onScroll() { planla(200); }
  function geriAl() {
    if (cevirmen && cevirmen.destroy) { try { cevirmen.destroy(); } catch (e) {} }
    cevirmen = null;
    if (gozlemci) gozlemci.disconnect();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    window.removeEventListener("hashchange", onScroll);
    document.removeEventListener("click", onScroll, true);
    asil.forEach(function (s, n) { if (n.isConnected) n.nodeValue = s; });
    asil = new Map(); sirada = new WeakSet(); bellek.clear();
    document.documentElement.setAttribute("lang", "tr");
    yaz("hayir");
  }

  // Only dated public issue files are eligible for the off-site translation link.
  var tarihDeseni = /^\d{4}-\d{2}-\d{2}$/;
  function acikSayi() {
    var banner = document.getElementById("draft-banner");
    if (banner && !banner.hidden) return Promise.resolve("");
    var article = document.querySelector("#yv-box article.yv-birlesik[data-tarih]");
    if (article && tarihDeseni.test(article.dataset.tarih)) return Promise.resolve(article.dataset.tarih);
    return fetch("yevmiye/liste.json").then(function (response) {
      return response.ok ? response.json() : null;
    }).then(function (index) {
      var issue = index && index.taslak === false && Array.isArray(index.gunler) &&
        index.gunler.find(function (entry) { return entry.birlesik && tarihDeseni.test(entry.tarih); });
      return issue ? issue.tarih : "";
    }).catch(function () { return ""; });
  }
  function sayfaVar(url) {
    return fetch(url, { method: "HEAD" }).then(function (response) { return response.ok; })
      .catch(function () { return false; });
  }
  function disCeviri(day, language) {
    var publicRoot = "https://yevmiye.org/";
    var staticPath = "dil/" + day + "/";
    return sayfaVar(staticPath).then(function (exists) {
      var source = new URL(exists ? staticPath : "yevmiye/" + day + ".html", publicRoot);
      var service = new URL("https://translate.google.com/translate");
      service.search = new URLSearchParams({ sl: "tr", tl: language, u: source.href });
      return service.href;
    });
  }

  var kutu = null;
  function ac() {
    if (kutu) return;
    var panel = document.createElement("dialog");
    kutu = panel;
    panel.className = "ydil notranslate";
    panel.setAttribute("translate", "no");
    panel.setAttribute("aria-labelledby", "ydil-baslik");
    panel.innerHTML = '<button type="button" class="ydil-x" aria-label="Kapat / Close">×</button>' +
      '<h2 id="ydil-baslik">Dil / <span lang="en">Language</span></h2>' +
      '<a class="ydil-english" href="en/" lang="en" hreflang="en">English edition →</a>' +
      '<button class="ydil-asli" type="button" hidden>Türkçe metne dön</button>' +
      '<form><label>Diğer diller / <span lang="en">Other languages</span>' +
      '<select required><option value="">Dil seçin / Choose a language</option></select></label>' +
      '<button type="submit" class="ydil-evet">Otomatik çevir / Translate</button></form>' +
      '<p class="ydil-not">Diğer diller otomatik çevrilir. Tarayıcı desteği yoksa çeviri Google’da açılır.</p>' +
      '<p class="ydil-uyari" role="status" hidden></p>';
    var english = panel.querySelector(".ydil-english");
    var select = panel.querySelector("select");
    var submit = panel.querySelector(".ydil-evet");
    var warning = panel.querySelector(".ydil-uyari");
    var original = panel.querySelector(".ydil-asli");
    DILLER.forEach(function (row) { if (row[0] !== "en") select.add(new Option(row[1], row[0])); });
    if (tarayici !== "en" && varMi(tarayici)) select.value = tarayici;
    original.hidden = !cevirmen;
    var dayPromise = acikSayi();
    dayPromise.then(function (day) {
      if (!day) return;
      var path = "en/" + day + "/";
      var anchor = location.hash.match(/^#yevmiye-\d{4}-\d{2}-\d{2}~([a-z0-9-]+)$/i);
      sayfaVar(path).then(function (exists) {
        if (exists && kutu === panel) english.href = path + (anchor ? "#" + anchor[1] : "");
      });
    });

    panel.querySelector(".ydil-x").addEventListener("click", function () { panel.close(); });
    panel.addEventListener("close", function () {
      panel.remove();
      kutu = null;
      menu.focus();
    }, { once: true });
    original.addEventListener("click", function () { geriAl(); panel.close(); });
    panel.querySelector("form").addEventListener("submit", async function (event) {
      event.preventDefault();
      var language = select.value;
      if (!language || language === "en" || !varMi(language)) return;
      submit.disabled = true;
      warning.hidden = true;
      if (cevirmen) geriAl();
      try {
        if (destek()) {
          try {
            var started = await baslat(language, function (value) {
              submit.textContent = "Çeviri hazırlanıyor… " + value + "%";
            }, function () { return kutu === panel; });
            if (started) { yaz("cevir:" + language); panel.close(); }
            return;
          } catch (error) {
            if (kutu !== panel) return;
          }
        }
        var day = await dayPromise;
        if (!day) throw new Error("issue-unavailable");
        var url = await disCeviri(day, language);
        if (kutu === panel) window.location.assign(url);
      } catch (error) {
        warning.textContent = "Otomatik çeviri açılamadı. / Automatic translation is unavailable.";
        warning.hidden = false;
        submit.disabled = false;
        submit.textContent = "Otomatik çevir / Translate";
      }
    });
    document.body.appendChild(panel);
    panel.showModal();
    english.focus();
  }

  menu.addEventListener("click", function (event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    ac();
  });
  var karar = oku();
  var saved = karar && karar.indexOf("cevir:") === 0 ? karar.slice(6) : "";
  if (saved && saved !== "en" && varMi(saved) && destek()) {
    Translator.availability({ sourceLanguage: "tr", targetLanguage: API[saved] || saved }).then(function (state) {
      if (state === "available") baslat(saved).catch(function () {});
    }).catch(function () {});
  }
})();
