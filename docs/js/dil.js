/* Alt bilgideki otomatik çeviri kutusu. İngilizce nüshayı ana menü yönetir. */
(function () {
  "use strict";

  var DILLER = [["de","Deutsch"],["fr","Français"],["es","Español"],["it","Italiano"],["pt","Português"],["nl","Nederlands"],["ru","Русский"],["uk","Українська"],["pl","Polski"],["el","Ελληνικά"],["bg","Български"],["ro","Română"],["hu","Magyar"],["cs","Čeština"],["sv","Svenska"],["da","Dansk"],["no","Norsk"],["fi","Suomi"],["ar","العربية"],["fa","فارسی"],["iw","עברית"],["az","Azərbaycanca"],["ka","ქართული"],["zh-CN","中文（简体）"],["zh-TW","中文（繁體）"],["ja","日本語"],["ko","한국어"],["id","Bahasa Indonesia"],["hi","हिन्दी"]];

  var API = { iw: "he", "zh-CN": "zh", "zh-TW": "zh-Hant" };
  var footer = document.getElementById("dil-alani");
  if (!footer) return;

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
  function destek() { return typeof self !== "undefined" && "Translator" in self; }

  var tarayici = kod((navigator.languages && navigator.languages[0]) || navigator.language);

  // ---------- Stil ----------
  var css = document.createElement("style");
  css.textContent =
    ".ydil{position:relative;width:360px;max-width:100%;margin:12px 0 0;padding:22px;border-top:4px solid #f2a900;border-radius:8px;box-sizing:border-box;background:#fff;color:#1c2430;font:inherit;box-shadow:0 12px 40px rgba(14,28,56,.25)}" +
    ".ydil h2{margin:0 42px 14px 0;font-size:21px;line-height:1.25}" +
    ".ydil-x{position:absolute;top:8px;right:8px;width:40px;height:40px;padding:0;border:0;background:none;font-size:25px;color:inherit;cursor:pointer}" +
    ".ydil-yuzen{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:0;border-radius:999px;background:#fff;color:#0e1c38;font:600 14px/1.3 var(--ui);cursor:pointer}" +
    ".ydil-yuzen:hover,.ydil-yuzen:focus-visible{background:#dce8f6}" +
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
  var gozlemci = null, bekleyen = null, calisiyor = false, istek = 0;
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
    }).then(async function (t) {
      if (!gecerli()) { t.destroy(); return false; }
      await window.YevmiyeEdition?.original();
      if (!gecerli()) { t.destroy(); return false; }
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
    istek++;
    if (!cevirmen) return;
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
  }

  var GLOBE = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>';
  var launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "ydil-yuzen notranslate";
  launcher.setAttribute("translate", "no");
  launcher.setAttribute("aria-expanded", "false");
  launcher.setAttribute("aria-controls", "ydil-kutu");
  launcher.innerHTML = GLOBE + "<span>Siteyi hangi dilde okumak istersiniz? · Language</span>";
  footer.appendChild(launcher);

  var kutu = null;
  function kapat() {
    if (!kutu) return;
    kutu.remove();
    kutu = null;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  }
  function ac() {
    if (kutu) { kapat(); return; }
    var panel = document.createElement("section");
    panel.id = "ydil-kutu";
    kutu = panel;
    panel.className = "ydil notranslate";
    panel.setAttribute("translate", "no");
    panel.setAttribute("aria-labelledby", "ydil-baslik");
    panel.innerHTML = '<button type="button" class="ydil-x" aria-label="Kapat / Close">×</button>' +
      '<h2 id="ydil-baslik">Dil / <span lang="en">Language</span></h2>' +
      '<button class="ydil-asli" type="button" hidden>Türkçe metne dön</button>' +
      '<form><label>Diğer diller / <span lang="en">Other languages</span>' +
      '<select required><option value="">Dil seçin / Choose a language</option></select></label>' +
      '<button type="submit" class="ydil-evet">Otomatik çevir / Translate</button></form>' +
      '<p class="ydil-not">Otomatik çeviri, desteklenen tarayıcılarda cihaz üzerinde çalışır.</p>' +
      '<p class="ydil-uyari" role="status" hidden></p>';
    var select = panel.querySelector("select");
    var submit = panel.querySelector(".ydil-evet");
    var warning = panel.querySelector(".ydil-uyari");
    var original = panel.querySelector(".ydil-asli");
    DILLER.forEach(function (row) { select.add(new Option(row[1], row[0])); });
    if (varMi(tarayici)) select.value = tarayici;
    original.hidden = !cevirmen;
    panel.querySelector(".ydil-x").addEventListener("click", kapat);
    panel.addEventListener("keydown", function (event) { if (event.key === "Escape") kapat(); });
    original.addEventListener("click", function () { geriAl(); kapat(); });
    panel.querySelector("form").addEventListener("submit", async function (event) {
      event.preventDefault();
      var language = select.value;
      if (!language || language === "en" || !varMi(language)) return;
      submit.disabled = true;
      warning.hidden = true;
      if (cevirmen) geriAl();
      var current = ++istek;
      function gecerli() { return kutu === panel && istek === current; }
      try {
        if (!destek()) throw new Error("unavailable");
        var started = await baslat(language, function (value) {
          if (gecerli()) submit.textContent = "Çeviri hazırlanıyor… " + value + "%";
        }, gecerli);
        if (started) kapat();
      } catch (error) {
        if (!gecerli()) return;
        warning.textContent = "Bu dil için cihazda çeviri açılamadı. Tarayıcınızın sayfa çevirisi menüsünü kullanabilirsiniz. / Use your browser’s page translation if available.";
        warning.hidden = false;
        submit.disabled = false;
        submit.textContent = "Otomatik çevir / Translate";
      }
    });
    footer.appendChild(panel);
    launcher.setAttribute("aria-expanded", "true");
    select.focus();
  }

  launcher.addEventListener("click", ac);
  window.YevmiyeAutomaticLanguages = { restore: geriAl };
})();
