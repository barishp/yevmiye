/* Rehber Gündemi — sayı yükleyici.
   sayilar/liste.json: { "taslak": bool, "sayilar": [ {tarih, baslik, manset, dosya}, ... ] } (en yeni başta)
   arsiv/eski.json: eski Rehber Gündemi (rehbergundemi.com, 2010–2023) yazıları; arşivde yıllara göre gösterilir.
   yevmiye/liste.json: { "taslak": bool, "gunler": [ {tarih, baslik, dosya}, ... ] } (en yeni başta); sürmanşette gösterilir.
   haftalik/liste.json: { "taslak": bool, "haftalar": [ {tarih, baslik, konu, dosya}, ... ] } (en yeni başta); tarih = salı.
   Görünümler: #sayi-YYYY-MM-DD (o sayı), #yevmiye-YYYY-MM-DD (o günün Yevmiye'si), #haftalik-YYYY-MM-DD (o haftanın
   YEVMİYE Nostaljik'i), #arsiv (arşiv), #arsiv-yevmiye, #arsiv-haftalik (arşivde listeler), #arsiv-YYYY (arşivde o yıl açık),
   boş (en yeni sayı, en yeni Yevmiye ve en yeni YEVMİYE Nostaljik). */
(function () {
  "use strict";
  var main = document.getElementById("issue");
  var archive = document.getElementById("archive");
  var archiveList = document.getElementById("archive-list");
  var issueNav = document.getElementById("issue-nav");
  var dateEl = document.getElementById("issue-date");
  var banner = document.getElementById("draft-banner");
  var data = null, current = null, cache = {}, routeVersion = 0;
  var yvSection = document.getElementById("yevmiye");
  var yvBox = document.getElementById("yv-box");
  var frontPage = window.YevmiyeOnSayfa;
  var weekPage = window.YevmiyeHaftalar;
  var yvToggle = document.getElementById("yv-toggle");
  var yvList = document.getElementById("yv-list");
  var yvArch = document.getElementById("yv-arch");
  var yv = { data: null, current: null };
  var hfSection = document.getElementById("haftalik");
  var hfBox = document.getElementById("hf-box");
  var hfToggle = document.getElementById("hf-toggle");
  var hfList = document.getElementById("hf-list");
  var hfArch = document.getElementById("hf-arch");
  var hf = { data: null, current: null };
  var eskiP = null;
  function eskiData() {
    if (!eskiP) eskiP = getJSON("arsiv/eski.json").catch(function (e) { eskiP = null; throw e; });
    return eskiP;
  }
  var monochromeStart = "2026-12-27";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function getJSON(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.json();
    });
  }
  function getText(url) {
    if (cache[url]) return Promise.resolve(cache[url]);
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.text();
    }).then(function (t) { cache[url] = t; return t; });
  }
  function showError(msg) {
    main.innerHTML = '<p class="error">' + esc(msg) + ' <button type="button" id="retry">Yeniden dene</button></p>';
    var b = document.getElementById("retry");
    if (b) b.addEventListener("click", start);
  }
  function renderIssueNav(i) {
    var list = data.sayilar, html = "";
    if (i < list.length - 1) html += '<a href="#sayi-' + list[i + 1].tarih + '">← Önceki sayı · ' + esc(list[i + 1].baslik) + "</a>";
    else html += "<span></span>";
    if (i > 0) html += '<a href="#sayi-' + list[i - 1].tarih + '">Sonraki sayı · ' + esc(list[i - 1].baslik) + " →</a>";
    else html += '<a href="#arsiv">Bütün sayılar →</a>';
    issueNav.innerHTML = html;
  }
  var archivePanels = {saha:document.getElementById("yv-arsiv"),gundem:document.getElementById("gundem-arsiv"),nostaljik:document.getElementById("hf-arsiv")};
  var archiveFilter=document.getElementById("archive-filter-input"),archiveStatus=document.getElementById("archive-filter-status"),archiveColumns=document.getElementById("archive-columns"),archiveOld=document.getElementById("archive-old");
  var archiveMode="all", archiveEntries={}, archiveRun=0, archiveLoading=false;
  function archiveHeadings(root, kind) {
    var selector = kind==="gundem" ? "#gunun-gundemi .birlesik-kart h3" :
      kind==="nostaljik" ? "#gunun-nostaljigi h2, #gunun-nostaljigi h3, .yv-item:has(.yv-nostalji-devam) h4" :
      kind==="weekly-gundem" ? "#s-manset h1, #s-turkiye h3, #s-dunya h3, #s-kuresel h3, #s-dijital h3" : ".hf-sec .hf-item h5";
    return Array.from(root.querySelectorAll(selector));
  }
  function nostalgiaStory(node) {
    return node.closest(".hf-item, .yv-item, .birlesik-kart, #gunun-nostaljigi");
  }
  function archiveTarget(node, kind) {
    if (kind === "weekly-nostaljik" || (kind === "nostaljik" && node.matches("h4"))) return nostalgiaStory(node);
    return node;
  }
  function assignArchiveTargets(root,kind) {
    var prefix=kind==="weekly-gundem"?"haber":kind;
    return archiveHeadings(root,kind).map(function(node,i){
      if(kind==="weekly-nostaljik") return node.closest(".hf-item");
      var target = archiveTarget(node, kind);
      var id="arsiv-"+prefix+"-"+(i+1);
      target.id=target.id||id;
      target.classList.add("yv-icindekiler-hedef");
      return target;
    });
  }
  function indexIssue(g,kind){
    return getText(g.dosya).then(function(html){
      var doc=new DOMParser().parseFromString(html,"text/html");
      var heads=archiveHeadings(doc,kind);
      var route=kind==="weekly-gundem"?"sayi-":kind==="weekly-nostaljik"?"haftalik-":"yevmiye-";
      var base="#"+route+g.tarih;
      var links=heads.map(function(node,i){
        var target=archiveTarget(node,kind);
        var id=target.id||(kind==="weekly-nostaljik"?"hf-i-":"arsiv-"+(kind==="weekly-gundem"?"haber":kind)+"-")+(i+1);
        var link={title:node.textContent.trim(),href:base+"~"+id};
        if (kind==="nostaljik" || kind==="weekly-nostaljik") {
          var story=nostalgiaStory(node);
          link.excerpt=nostalgiaExcerpt(story);
          link.photo=story?.querySelector("figure:has(img):has(figcaption)")||null;
        }
        return link;
      });
      if(!links.length)links=[{title:g.konu||g.manset||g.baslik,href:base}];
      return {date:g.tarih,label:g.baslik,weekly:kind.indexOf("weekly-")===0,links:links};
    }).catch(function(){return {date:g.tarih,label:g.baslik,weekly:kind.indexOf("weekly-")===0,links:[{title:"Başlıklar yüklenemedi · Sayıyı aç",href:"#"+(kind==="weekly-gundem"?"sayi-":kind==="weekly-nostaljik"?"haftalik-":"yevmiye-")+g.tarih}]};});
  }
  function indexWeekEdition(edition) {
    var weekly = edition.type !== "daily";
    var label = edition.type === "weekly-gundem" ? "YEVMİYE Gündem" :
      edition.type === "weekly-nostaljik" ? "YEVMİYE Nostaljik" :
      edition.birlesik ? "Günlük YEVMİYE" : "YEVMİYE · Güncel";
    var prefix = edition.type === "weekly-gundem" ? "sayi-" :
      edition.type === "weekly-nostaljik" ? "haftalik-" : "yevmiye-";
    var base = "#" + prefix + edition.tarih;
    var result = { label: label, href: base, groups: [] };
    return getText(edition.dosya).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      function group(name, headings, findTarget) {
        if (!headings.length) return;
        result.groups.push({label: name, stories: headings.map(function(head, i) {
          var id = findTarget(head, i);
          var story = head.closest(".birlesik-kart, .yv-inanc-gun, .yv-item, .birlesik-kose, .hf-item") || head.parentElement;
          var excerpt = nostalgiaExcerpt(story);
          if (/\d\.$/.test(excerpt)) excerpt = excerpt.slice(0, -1) + "…";
          return {title: head.textContent.trim(), href: id ? base + "~" + id : base, excerpt: excerpt};
        })});
      }
      if (weekly) {
        group("Haber ve yazılar", archiveHeadings(doc, edition.type), function(head, i) {
          var target = archiveTarget(head, edition.type);
          return target.id || (edition.type === "weekly-gundem" ? "arsiv-haber-" : "hf-i-") + (i + 1);
        });
        return result;
      }
      var article = doc.querySelector("article.yv");
      if (!article) return result;
      var field = yvFieldHead(article);
      var dailyCards = field?.nextElementSibling;
      var durable = function(node) {
        return !node.closest(".yv-inanc") && (!dailyCards?.contains(node) || !!node.closest("[data-haftalik]"));
      };
      var exact = function(node) { return node.id; };
      if (!edition.birlesik) {
        group("Haberler ve ziyaretçilerle sohbet", additionalYvHeadings(article).filter(durable), exact);
        return result;
      }
      assignArchiveTargets(article,"gundem");
      assignArchiveTargets(article,"nostaljik");
      var contents = yvContentHeadings(article);
      if (!contents) return result;
      assignYvContentTargets(contents.groups);
      group("Gündem", contents.groups[1][1], exact);
      group("Haberler", contents.groups[0][1].filter(function(node){return node.id!=="tema-baslik" && durable(node);}), exact);
      group("Nostalji ve konu", archiveHeadings(article,"nostaljik")
        .filter(function(node){return node.id;}).concat(contents.groups[0][1].filter(function(node){return node.id==="tema-baslik";})), exact);
      group("Ziyaretçilerle sohbet", additionalYvHeadings(article).filter(function(node){
        return node.id.indexOf("hafta-guncel-") === 0 && durable(node);
      }), exact);
      return result;
    }).catch(function () {
      result.unavailable = true;
      return result;
    });
  }
  function showWeeks(latest, week, dedicated) {
    if (!weekPage) return;
    var daily = yv.data.gunler.map(function(g){return Object.assign({type:"daily"},g);});
    var nostalgia = (hf.data?.haftalar || []).map(function(g){return Object.assign({type:"weekly-nostaljik"},g);});
    var agenda = data.sayilar.map(function(g){return Object.assign({type:"weekly-gundem"},g);});
    var selection = weekPage.show(daily.concat(nostalgia, agenda), latest.tarih, week, dedicated, indexWeekEdition);
    if (dedicated && frontPage) {
      frontPage.showArchive(selection.range);
      if (selection.active) frontPage.showDaily(document.getElementById("week-today"), readTodayField());
    }
  }
  var istanbulDate = new Intl.DateTimeFormat("sv-SE", {timeZone:"Europe/Istanbul", year:"numeric", month:"2-digit", day:"2-digit"});
  function yvFieldHead(root) {
    return Array.from(root?.querySelectorAll(".yv-h") || []).find(function(head){
      return head.textContent.indexOf("bugünün sahası") !== -1;
    });
  }
  function readTodayField() {
    var date = istanbulDate.format(new Date());
    var edition = yv.data?.gunler.find(function(g){return g.tarih===date;});
    if (!edition) return {date:date, article:Promise.resolve(null)};
    var article = getText(edition.dosya).then(function(html){
      var node = new DOMParser().parseFromString(html,"text/html").querySelector("article.yv");
      if (node) groupYvSky(node);
      return node;
    }).catch(function(){return null;});
    return {date:date, article:article, href:"#yevmiye-"+date+(edition.birlesik?"~gunun-sahasi":"")};
  }
  function nostalgiaExcerpt(story) {
    var paragraph=story?.querySelector("p:not(.birlesik-etiket, .yv-not, figcaption p)");
    if (!paragraph) return "";
    var copy=paragraph.cloneNode(true);
    copy.querySelectorAll("a.src, .n").forEach(function(source){source.remove();});
    var text=copy.textContent.replace(/\s+/g," ").trim();
    if (text.length<=176) return text;
    var start=text.slice(0,176);
    var sentence=start.match(/^.{62,}[.!?](?=\s|$)/u);
    return sentence?sentence[0]:start.slice(0,start.lastIndexOf(" "))+"…";
  }
  function nostalgiaCard(row, link) {
    var item=document.createElement("li"), card=document.createElement("article");
    var heading=document.createElement("h3"), title=document.createElement("a");
    title.href=link.href;
    title.textContent=link.title;
    heading.append(title);

    var date=document.createElement("time");
    date.dateTime=row.date;
    date.textContent=row.weekly?row.label:row.label.split(",")[0];
    var meta=document.createElement("p");
    meta.className="nostalgia-meta";
    meta.append(date);
    if(row.weekly)meta.append(" · Haftalık");
    card.append(meta,heading);

    var photo=link.photo?document.importNode(link.photo,true):window.YevmiyeNewsPhotos?.figureFor(row.date,link.title);
    if (photo) {
      photo.classList.add("nostalgia-card-photo");
      if (row.date >= monochromeStart) photo.classList.add("yv-siyah-beyaz");
      var image=photo.querySelector("img");
      image.loading="lazy";
      image.addEventListener("error",function(){photo.remove();},{once:true});
      card.append(photo);
    }
    if (link.excerpt) {
      var excerpt=document.createElement("p");
      excerpt.className="nostalgia-excerpt";
      excerpt.textContent=link.excerpt;
      card.append(excerpt);
    }
    item.append(card);
    return item;
  }
  function paintArchive(){
    if(archiveMode==="old")return;
    var query=fold(archiveFilter.value.trim()),hits=0;
    Object.keys(archivePanels).forEach(function(k){
      var panel=archivePanels[k],list=panel.querySelector("ol"),rows=archiveEntries[k]||[];
      panel.hidden=archiveMode!=="all"&&archiveMode!==k;
      if(panel.hidden)return;
      var filtered=rows.map(function(row){
        var links=row.links.filter(function(link){return !query||fold(row.label+" "+row.date+" "+link.title).indexOf(query)!==-1;});
        return Object.assign({},row,{links:links});
      }).filter(function(row){return row.links.length;});
      filtered.forEach(function(row){hits+=row.links.length;});
      var visible=archiveMode==="all"&&!query?filtered.slice(0,6):filtered;
      var cards=archiveMode==="nostaljik"&&k==="nostaljik";
      panel.classList.toggle("nostalgia-gallery",cards);
      list.replaceChildren();
      if(cards)list.append(...visible.flatMap(function(row){
        return row.links.map(function(link){return nostalgiaCard(row,link);});
      }));
      else visible.forEach(function(row){
        var item=document.createElement("li"), date=document.createElement("p");date.className="archive-date";date.textContent=row.label+(row.weekly?" · Haftalık":"");item.appendChild(date);
        var ul=document.createElement("ul");
        row.links.forEach(function(link){var li=document.createElement("li"),a=document.createElement("a");a.href=link.href;a.textContent=link.title;li.appendChild(a);ul.appendChild(li);});
        item.appendChild(ul);list.appendChild(item);
      });
      if(!visible.length){var li=document.createElement("li");li.className="archive-empty";li.textContent=archiveLoading?"Başlıklar yükleniyor…":"Eşleşen kayıt yok.";list.appendChild(li);}
      var more=panel.querySelector(".archive-more");more.hidden=archiveMode!=="all";
      if(!more.hidden)more.setAttribute("aria-label","Bütün "+k+" kayıtları ("+filtered.length+" sayı)");
    });
    archiveStatus.textContent=archiveLoading?"Başlıklar yükleniyor…":
      archiveMode==="nostaljik"?hits+" yazı":
      hits+" başlık · "+(archiveMode==="all"&&!query?"Her bölümün son altı sayısı gösteriliyor.":"Tüm eşleşen başlıklar gösteriliyor.");
  }
  archiveFilter.addEventListener("input",paintArchive);
  function renderArchive(year, anchor) {
    var mastCal=document.getElementById("mast-calendars"); if(mastCal){mastCal.hidden=true; mastCal.replaceChildren();}
    var modes={"yv-arsiv":"saha","gundem-arsiv":"gundem","hf-arsiv":"nostaljik","archive-old":"old"};
    archiveMode=year?"old":modes[anchor]||"all";
    var nostalgia=archiveMode==="nostaljik";
    archive.classList.toggle("archive-nostalgia",nostalgia);
    archive.querySelector("#archive-title").textContent=nostalgia?"Nostalji":"Yayın arşivi";
    archive.querySelector(".band .s").textContent=nostalgia?"En yeniden en eskiye":"Tarih ve başlıkla üç ayrı bölüm";
    var version=++archiveRun;
    main.hidden=true;yvSection.hidden=true;hfSection.hidden=true;issueNav.innerHTML="";archive.hidden=false;
    archiveColumns.hidden=archiveMode==="old";
    archiveColumns.classList.toggle("archive-single",archiveMode!=="all");
    archiveFilter.parentElement.hidden=archiveMode==="old";
    archiveOld.hidden=archiveMode!=="old"&&archiveMode!=="all";
    var activeHash=archiveMode==="old"?"#arsiv-eski":archiveMode==="saha"?"#arsiv-yevmiye":archiveMode==="gundem"?"#arsiv-gundem":archiveMode==="nostaljik"?"#arsiv-haftalik":"#arsiv";
    archive.querySelectorAll(".archive-tabs a").forEach(function(a){if(a.getAttribute("href")===activeHash)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
    document.title="Rehber Gündemi Yevmiye · "+(anchor&&archivePanels[archiveMode]?archivePanels[archiveMode].querySelector("h2").textContent:"Arşiv");
    archiveFilter.value="";
    if(archiveMode!=="old"){
      var daily=yv.data?yv.data.gunler:[], combined=daily.filter(function(g){return g.birlesik;});
      archiveEntries={saha:daily.map(function(g){return {date:g.tarih,label:g.baslik,links:[{title:"Günün saha bilgileri",href:"#yevmiye-"+g.tarih+(g.birlesik?"~gunun-sahasi":"")}]};}),gundem:[],nostaljik:[]};
      archiveLoading=true;paintArchive();
      var wanted=archiveMode==="all"?["gundem","nostaljik"]:archiveMode==="saha"?[]:[archiveMode];
      var jobs=[];
      wanted.forEach(function(k){
        var weekly=k==="gundem"?data.sayilar:(hf.data?hf.data.haftalar:[]);
        var combinedJobs=combined.map(function(g){return [g,k,k];});
        var weeklyJobs=weekly.map(function(g){return [g,k,k==="gundem"?"weekly-gundem":"weekly-nostaljik"];});
        jobs=jobs.concat(combinedJobs,weeklyJobs);
      });
      // Fetch only when archive is opened; limit concurrent network requests.
      var cursor=0;
      function worker(){
        if(version!==archiveRun||cursor>=jobs.length)return Promise.resolve();
        var job=jobs[cursor++];
        return indexIssue(job[0],job[2]).then(function(row){
          if(version!==archiveRun)return;
          archiveEntries[job[1]].push(row);
          archiveEntries[job[1]].sort(function(a,b){return b.date.localeCompare(a.date);});
          if (archiveMode!=="nostaljik") paintArchive();
          return worker();
        });
      }
      Promise.all(Array.from({length:Math.min(6,jobs.length)},worker)).then(function(){if(version===archiveRun){archiveLoading=false;paintArchive();}});
    }
    if(!year)window.scrollTo(0,0);
    if(!archiveOld.hidden)loadOld().then(function(){
      if(!year||version!==archiveRun)return;
      var match=old.groups.find(function(g){return g.year===year;});
      if(match){match.el.open=true;match.el.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});}
    });
  }

  /* ---------- Eski Rehber Gündemi (rehbergundemi.com, 2010–2023): arsiv/eski.json ---------- */
  var oldYears = document.getElementById("old-years");
  var oldStatus = document.getElementById("old-status");
  var oldSearch = document.getElementById("old-search");
  var oldToggle = document.getElementById("old-toggle");
  var oldPages = document.getElementById("old-pages");
  var old = { promise: null, groups: [], total: 0 };
  var AY = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
  var KISMI = { ozet: "Arşivde başlık ve özet", baslik: "Arşivde yalnız başlık", rss: "RSS kaydı" };

  function fold(s) {
    s = String(s).toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
      .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c");
    if (s.normalize) s = s.normalize("NFD").replace(/[̀-ͯ]/g, "");
    return s.replace(/[’'`´]/g, "");
  }
  function oldItem(y) {
    var p = y.t.split("-");
    return '<li><span class="od">' + parseInt(p[2], 10) + " " + AY[parseInt(p[1], 10) - 1] + "</span>" +
      '<span class="ob"><a href="' + esc(y.u) + '" target="_blank" rel="noopener">' + esc(y.b) + "</a>" +
      (y.k ? ' <span class="ot">' + KISMI[y.k] + "</span>" : "") +
      (y.v ? ' <span class="ot ov">Farklı kayıtlı tarihler: ' + esc(y.v) + "</span>" : "") + "</span></li>";
  }
  function oldSummary() {
    var nYears = old.groups.length;
    oldStatus.textContent = old.total + " yazı ve haber · " + nYears + " yıl (" +
      old.groups[nYears - 1].year + "–" + old.groups[0].year + ")";
  }
  function loadOld() {
    if (old.promise) return old.promise;
    old.promise = eskiData().then(function (d) {
      var byYear = {}, years = [];
      d.yazilar.forEach(function (y) {
        var yr = y.t.slice(0, 4);
        if (!byYear[yr]) { byYear[yr] = []; years.push(yr); }
        byYear[yr].push(y);
      });
      years.sort(function (a, b) { return b - a; });
      oldYears.innerHTML = years.map(function (yr) {
        return '<details class="yr" data-year="' + yr + '"><summary><span class="yn">' + yr + '</span><span class="yc">' +
          byYear[yr].length + ' yazı</span></summary><ol class="old-list">' + byYear[yr].map(oldItem).join("") + "</ol></details>";
      }).join("");
      old.total = d.yazilar.length;
      old.groups = Array.prototype.map.call(oldYears.querySelectorAll("details.yr"), function (el) {
        var yr = el.getAttribute("data-year");
        var lis = el.querySelectorAll(".old-list li");
        return {
          year: yr, el: el, count: el.querySelector(".yc"), n: byYear[yr].length,
          items: byYear[yr].map(function (y, i) { return { li: lis[i], q: fold(y.b) }; })
        };
      });
      if (d.sayfalar && d.sayfalar.length) {
        oldPages.innerHTML = "<b>Eski sitenin tanıtım sayfaları:</b> " + d.sayfalar.map(function (s) {
          return '<a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.b) + "</a>";
        }).join(" · ");
      }
      oldSummary();
      if (oldSearch.value) filterOld();
    }).catch(function () {
      old.promise = null;
      oldYears.innerHTML = '<p class="error">Eski yazılar yüklenemedi. <button type="button" id="old-retry">Yeniden dene</button></p>';
      var b = document.getElementById("old-retry");
      if (b) b.addEventListener("click", function () { oldYears.innerHTML = '<p class="loading">Eski yazılar yükleniyor…</p>'; loadOld(); });
    });
    return old.promise;
  }
  function filterOld() {
    if (!old.groups.length) return;
    var words = fold(oldSearch.value).split(/\s+/).filter(Boolean);
    var found = 0;
    old.groups.forEach(function (g) {
      var m = 0;
      g.items.forEach(function (it) {
        var ok = words.every(function (w) { return it.q.indexOf(w) !== -1; });
        it.li.hidden = !ok;
        if (ok) m++;
      });
      g.el.hidden = words.length > 0 && m === 0;
      g.count.textContent = words.length ? m + " / " + g.n + " yazı" : g.n + " yazı";
      g.el.open = words.length > 0 && m > 0;
      found += m;
    });
    if (!words.length) { oldSummary(); oldToggle.textContent = "Bütün yılları aç"; return; }
    oldStatus.textContent = found ? found + " yazı bulundu" : "Bu aramayla eşleşen yazı yok.";
  }
  oldSearch.addEventListener("input", filterOld);
  oldYears.addEventListener("toggle", function () {
    var anyClosed = old.groups.some(function (g) { return !g.el.hidden && !g.el.open; });
    oldToggle.textContent = anyClosed ? "Bütün yılları aç" : "Bütün yılları kapat";
  }, true);
  oldToggle.addEventListener("click", function () {
    var anyClosed = old.groups.some(function (g) { return !g.el.hidden && !g.el.open; });
    old.groups.forEach(function (g) { if (!g.el.hidden) g.el.open = anyClosed; });
    oldToggle.textContent = anyClosed ? "Bütün yılları kapat" : "Bütün yılları aç";
  });
  /* Başlıktaki tarih: ziyaret günü (İstanbul saati). Sayının kendi tarihi manşetin üstündeki etikette durur. */
  function todayLabel() {
    try {
      var d = new Date();
      var f = function (o) { o.timeZone = "Europe/Istanbul"; return new Intl.DateTimeFormat("tr-TR", o).format(d); };
      var wd = f({ weekday: "long" });
      return f({ day: "numeric" }) + " " + f({ month: "long" }) + " " + f({ year: "numeric" }) + ", " + wd.charAt(0).toLocaleUpperCase("tr-TR") + wd.slice(1);
    } catch (e) { return ""; }
  }

  function showIssue(idx, scrollTarget, keepScroll) {
    var s = data.sayilar[idx], version = routeVersion;
    archive.hidden = true; main.hidden = false;
    if (yv.data) yvSection.hidden = false;
    if (hf.data) hfSection.hidden = false;
    if (current === s.tarih && main.querySelector("#s-manset")) {
      dateEl.textContent = todayLabel();
      document.title = "Rehber Gündemi Yevmiye · " + s.baslik.replace(/,.*$/, "");
      renderIssueNav(idx); jump(scrollTarget); return;
    }
    main.innerHTML = '<p class="loading">Sayı yükleniyor…</p>';
    getText(s.dosya).then(function (html) {
      if (version !== routeVersion) return;
      main.innerHTML = html;
      assignArchiveTargets(main,"weekly-gundem");
      insertArchiveStrip();
      current = s.tarih;
      dateEl.textContent = todayLabel();
      var lead = main.querySelector("#s-manset");
      if (lead) {
        var tag = document.createElement("p");
        tag.className = "issue-tag";
        tag.textContent = "YEVMİYE Gündem · " + s.baslik;
        lead.parentNode.insertBefore(tag, lead);
      }
      document.title = "Rehber Gündemi Yevmiye · " + s.baslik.replace(/,.*$/, "");
      renderIssueNav(idx);
      if (scrollTarget) jump(scrollTarget); else if (!keepScroll) window.scrollTo(0, 0);
    }).catch(function () { showError("Bu sayı yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin."); });
  }
  function jump(id) {
    if (!id) return;
    var el = document.getElementById(id);
    if (el) {
      var fold = el.closest(".yv-nostalji-devam, .paper-faith-details");
      if (fold) fold.open = true;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }
  function unifiedMode(on) {
    document.querySelectorAll(".secnav button").forEach(function(b) {
      var go=b.getAttribute("data-go");
      if (b.classList.contains("unified-nav")) b.hidden=!on;
      else if (go !== "yevmiye" && go !== "arsiv") b.hidden=on;
    });
  }
  function showUnified(g, scrollTarget) {
    unifiedMode(true); archive.hidden=true; main.hidden=true; hfSection.hidden=true; issueNav.innerHTML="";
    showYevmiye(g.tarih, false, scrollTarget);
    if (!scrollTarget) window.scrollTo(0, 0);
    dateEl.textContent=g.baslik;
    document.title="Rehber Gündemi Yevmiye · "+g.baslik;
  }
  function route(scrollTarget) {
    if (!data) return;
    routeVersion++;archiveRun++;
    if (frontPage && frontPage.hide()) yv.current = null;
    if (weekPage) weekPage.hide();
    document.body.classList.remove("week-view");
    var h = (location.hash || "").slice(1), parts=h.split("~");
    var nostalgiaTab=document.querySelector('.secnav a[href="#arsiv-haftalik"]');
    if (h==="arsiv-haftalik") nostalgiaTab.setAttribute("aria-current","page");
    else nostalgiaTab.removeAttribute("aria-current");
    var archiveTarget = /^(arsiv-(gundem|nostaljik|haber)-\d+|hf-i-\d+|gunun-(sahasi|gundemi|nostaljigi)|nostaljik-baslik)$/;
    var mobileTarget = /^(yv-baslik-\d+|yv-saha-ayrinti-\d+|haber-karti-[a-z0-9]+(?:-[a-z0-9]+)*|tema-baslik|hafta-guncel-\d+)$/;
    if(parts.length===2 && /^(yevmiye|haftalik|sayi)-\d{4}-\d{2}-\d{2}$/.test(parts[0]) && (archiveTarget.test(parts[1]) || (parts[0].startsWith("yevmiye-") && mobileTarget.test(parts[1])))){
      h=parts[0];scrollTarget=parts[1];
    }
    var selected=yv.data && yv.data.gunler.find(function(g){return h==="yevmiye-"+g.tarih;});
    var latest=yv.data && yv.data.gunler[0];
    var weekLink = document.querySelector('.secnav a[href="#bu-hafta"]');
    var weekMatch = /^hafta-([1-9]\d*)$/.exec(h);
    if (weekLink) weekLink.removeAttribute("aria-current");
    if (weekPage && latest && (h === "bu-hafta" || weekMatch)) {
      unifiedMode(true);
      document.body.classList.add("week-view");
      if (weekLink) weekLink.setAttribute("aria-current", "page");
      archive.hidden = main.hidden = hfSection.hidden = yvSection.hidden = true;
      document.getElementById("mast-calendars").hidden = true;
      issueNav.replaceChildren();
      showWeeks(latest, weekMatch ? Number(weekMatch[1]) : 0, true);
      dateEl.textContent = latest.baslik;
      document.title = "Haftalar · Rehber Gündemi YEVMİYE";
      jump("haftalar");
      return;
    }
    if ((selected && selected.birlesik) || (!h && latest && latest.birlesik)) {
      showUnified(selected||latest, scrollTarget);
      if (!h) showWeeks(latest, 0, false);
      return;
    }
    unifiedMode(false);
    if (h === "arsiv") { renderArchive(); return; }
    if (h === "arsiv-gundem") { renderArchive(null, "gundem-arsiv"); return; }
    if (h === "arsiv-eski") { renderArchive(null, "archive-old"); return; }
    if (h === "arsiv-yevmiye") { renderArchive(null, "yv-arsiv"); return; }
    if (h === "arsiv-haftalik") { renderArchive(null, "hf-arsiv"); return; }
    if (/^arsiv-\d{4}$/.test(h)) { renderArchive(h.slice(6)); return; }
    if (/^yevmiye-\d{4}-\d{2}-\d{2}$/.test(h)) {
      showYevmiye(h.slice(8), true, scrollTarget);
      if (hf.data && hf.current !== hf.data.haftalar[0].tarih) showHaftalik(hf.data.haftalar[0].tarih, false);
      showIssue(0, null, true);
      return;
    }
    if (/^haftalik-\d{4}-\d{2}-\d{2}$/.test(h)) {
      if (yv.data && yv.current !== yv.data.gunler[0].tarih) showYevmiye(yv.data.gunler[0].tarih, false);
      showHaftalik(h.slice(9), true, scrollTarget);
      showIssue(0, null, true);
      return;
    }
    if (yv.data && yv.current !== yv.data.gunler[0].tarih) showYevmiye(yv.data.gunler[0].tarih, false);
    if (hf.data && hf.current !== hf.data.haftalar[0].tarih) showHaftalik(hf.data.haftalar[0].tarih, false);
    var idx = 0;
    if (h.indexOf("sayi-") === 0) {
      var t = h.slice(5);
      for (var i = 0; i < data.sayilar.length; i++) if (data.sayilar[i].tarih === t) { idx = i; break; }
    }
    showIssue(idx, scrollTarget);
  }
  /* ---------- Yevmiye (sürmanşet, her gün) ---------- */
  function setYvOpen(open) {
    yvSection.classList.toggle("yv-open", open);
    yvToggle.setAttribute("aria-expanded", open ? "true" : "false");
    yvToggle.textContent = open ? "Kısalt" : (yvBox.querySelector("#gunun-gundemi") ? "Günün saha ayrıntılarını oku" : "Yevmiye’nin tamamını oku · 4–5 dk");
  }
  function yvContentHeadings(article) {
    var saha=yvFieldHead(article);
    if (!saha) return null;
    var fieldCards = saha.nextElementSibling ? Array.from(saha.nextElementSibling.querySelectorAll(".yv-item")) : [];
    var all=function(q){return Array.from(article.querySelectorAll(q));};
    return {saha:saha, fieldCards:fieldCards, groups:[
      ["GÜNCEL",all(".yv-inanc h4").concat(fieldCards.map(function(card){return card.querySelector("h4");}).filter(Boolean), all("#tema-baslik, .yv-detay > .yv-items .yv-item h4"))],
      ["GÜNDEM",all("#gunun-gundemi .birlesik-kart h3")],
      ["NOSTALJİ",all("#nostaljik-baslik")]
    ]};
  }
  function assignYvContentTargets(groups) {
    var count=0;
    groups.forEach(function(pair){
      pair[1].forEach(function(node){
        if(!node.id) node.id="yv-baslik-"+(++count);
        node.classList.add("yv-icindekiler-hedef");
      });
    });
  }
  function additionalYvHeadings(article) {
    if (!article) return [];
    var headings = Array.from(article.querySelectorAll(".yv-item h4"));
    headings.forEach(function(node, i){
      if(!node.id) node.id = "hafta-guncel-" + (i+1);
    });
    return headings;
  }
  // İçindekiler: yalnız birleşik sayının gerçek başlıklarından üretilir.
  function buildYvContents() {
    var article=yvBox.querySelector(".yv-birlesik");
    if (!article) return;
    var content=yvContentHeadings(article);
    if (!content) return;
    var saha=content.saha;
    var nav=document.createElement("nav"); nav.className="yv-icindekiler"; nav.setAttribute("aria-label","Bu sayıda");
    var title=document.createElement("h3"); title.textContent="İçindekiler · Bu sayıda"; nav.appendChild(title);
    var groups=document.createElement("div");groups.className="yv-icindekiler-grid";nav.appendChild(groups);
    assignYvContentTargets(content.groups);
    function group(label, nodes) {
      if (!nodes.length) return;
      var block=document.createElement("div"), heading=document.createElement("p"), list=document.createElement("ul");
      heading.className="yv-icindekiler-grup"; heading.textContent=label; block.appendChild(heading);block.appendChild(list);
      nodes.forEach(function(node){
        var li=document.createElement("li"),a=document.createElement("a");a.href="#"+node.id;a.textContent=(node.id==="tema-baslik"?"KONU · ":"")+node.textContent.trim();
        a.addEventListener("click",function(e){
          e.preventDefault();
          if(node.closest("[hidden]")) {
            window.location.hash="yevmiye-"+article.dataset.tarih+"~"+node.id;
            return;
          }
          if(node.closest(".yv-detay"))setYvOpen(true);
          if(!node.hasAttribute("tabindex"))node.setAttribute("tabindex","-1");
          jump(node.id);node.focus({preventScroll:true});
        });
        li.appendChild(a);list.appendChild(li);
      });groups.appendChild(block);
    }
    content.fieldCards.forEach(function(card,index){
      var detail = card.querySelector(".yv-detay > p");
      if(detail && !detail.id){detail.id="yv-saha-ayrinti-"+(index+1);detail.classList.add("yv-icindekiler-hedef");}
    });
    content.groups.forEach(function(pair){group(pair[0],pair[1]);});
    // Keep both navigation and the faith calendar near the beginning of the issue.
    // Move existing nodes, preserving sources, IDs and the article's content.
    var parent=saha.parentNode;
    var faith=parent.querySelector(":scope > .yv-inanc");
    // After the opening sky information, then contents, faith, and field reports.
    parent.insertBefore(nav,saha);
    if(faith)parent.insertBefore(faith,saha);
  }
  // Long historical articles keep their full text and sources; fold at a paragraph boundary.
  function foldNostalji() {
    var section=yvBox.querySelector("#gunun-nostaljigi");
    yvBox.querySelectorAll(".yv-nostalji-devam").forEach(function(d){
      var s=d.querySelector("summary");
      if(s)d.addEventListener("toggle",function(){s.textContent=d.open?"Daha az göster":"Devamını oku";});
    });
    if(!section || section.querySelector(".yv-nostalji-devam"))return;
    var children=Array.from(section.children);
    var paragraphs=children.filter(function(node){return node.tagName==="P" && !node.classList.contains("birlesik-etiket") && !node.classList.contains("yv-not");});
    function words(node){
      var copy=node.cloneNode(true);
      copy.querySelectorAll("a.src").forEach(function(a){a.remove();});
      return copy.textContent.trim().split(/\s+/).filter(Boolean).length;
    }
    var counts=paragraphs.map(words), total=counts.reduce(function(a,b){return a+b;},0);
    if(total<240 || paragraphs.length<2)return;
    var running=0, best=Infinity, split=1;
    for(var i=0;i<paragraphs.length-1;i++){
      running+=counts[i];var distance=Math.abs(total/2-running);
      if(distance<best){best=distance;split=i+1;}
    }
    var firstHidden=paragraphs[split];
    var details=document.createElement("details");details.className="yv-nostalji-devam";
    var summary=document.createElement("summary");
    summary.textContent="Devamını oku";details.appendChild(summary);
    details.addEventListener("toggle",function(){summary.textContent=details.open?"Daha az göster":"Devamını oku";});
    section.insertBefore(details,firstHidden);
    var next=details.nextElementSibling;
    while(next){var following=next.nextElementSibling;details.appendChild(next);next=following;}
  }
  function groupYvSky(root) {
    // Gündüzde doğuş / batış ve süreyi tek görsel kutuda birleştir.
    var sky=root.querySelector(".yv-sky");
    if(sky){
      var items=Array.from(sky.children);
      function byName(name){return items.find(function(li){var b=li.querySelector("b");return b&&b.textContent.trim().toLocaleLowerCase("tr-TR")===name;});}
      var rise=byName("gün doğumu"),set=byName("gün batımı"),day=byName("gündüz");
      if(rise&&set&&day){
        var times=document.createElement("div");times.className="yv-gunes-saatleri";
        [rise,set].forEach(function(li){var part=document.createElement("div");while(li.firstChild)part.appendChild(li.firstChild);times.appendChild(part);li.remove();});
        day.insertBefore(times,day.firstChild);day.classList.add("yv-gunduz");
        sky.classList.add("yv-sky-grouped");
      }
      items.forEach(function(li){if(/meteor/i.test((li.querySelector("b")||{}).textContent||""))li.classList.add("yv-meteor");});
    }
  }
  function showYevmiye(tarih, scrollTo, scrollTarget) {
    if (!yv.data) { yvSection.hidden = true; return; }
    var list = yv.data.gunler, g = list[0], version = routeVersion;
    for (var i = 0; i < list.length; i++) if (list[i].tarih === tarih) { g = list[i]; break; }
    yvSection.hidden = false;
    getText(g.dosya).then(function (html) {
      if (version !== routeVersion) return;
      yvBox.innerHTML = html;
      if (g.tarih >= monochromeStart) yvBox.querySelector(".yv-birlesik")?.classList.add("yv-siyah-beyaz");
      if (g.birlesik) groupYvSky(yvBox);

      // Takvim yaprağını sayı metninde sakla (arşiv ve ses işlevleri için),
      // görünür eşini yalnız birleşik sayı görünümünde logo altına al.
      var mastCal=document.getElementById("mast-calendars");
      if(mastCal){
        mastCal.replaceChildren();mastCal.hidden=true;
        var leaf=yvBox.querySelector(".yv-birlesik > .yv-leaf");
        if(g.birlesik && leaf && !yvSection.hidden){
          mastCal.appendChild(leaf.cloneNode(true));mastCal.hidden=false;leaf.hidden=true;
        }
      }

      yvBox.querySelectorAll(".yv-credit").forEach(function(el){el.remove();});
      if (g.birlesik) {
        // Bölüm adları güncel yayın kimliğidir; geçmiş sayı metnini değiştirmeden göster.
        [[".birlesik-gun-baslik h2","GÜNCEL"],["#gunun-gundemi > .birlesik-etiket","GÜNDEM"],["#gunun-nostaljigi > .birlesik-etiket","NOSTALJİ"]].forEach(function(pair){
          var heading=yvBox.querySelector(pair[0]); if(heading)heading.textContent=pair[1];
        });
        var topicLabel=yvBox.querySelector("#gunun-temasi > .birlesik-etiket");
        if(topicLabel){
          var theme=topicLabel.textContent.split("·")[1]?.trim();
          topicLabel.textContent=theme?"KONU · "+theme:"KONU";
        }
        var sahaHeading=Array.from(yvBox.querySelectorAll(".yv-h")).find(function(h){return h.textContent.indexOf("bugünün sahası")!==-1;});
        if(sahaHeading){sahaHeading.id="gunun-sahasi";sahaHeading.classList.add("yv-icindekiler-hedef");}
        assignArchiveTargets(yvBox,"gundem");assignArchiveTargets(yvBox,"nostaljik");
        buildYvContents();
        foldNostalji();
      }
      additionalYvHeadings(yvBox.querySelector("article.yv"));
      yv.current = g.tarih;
      renderYvArch();
      yvSection.classList.toggle("yv-eski", g.tarih !== list[0].tarih);
      setYvOpen(!!g.birlesik || g.tarih !== list[0].tarih);
      if (frontPage && g.birlesik && g === list[0] && !location.hash) {
        requestAnimationFrame(function () {
          if (version === routeVersion && !location.hash) frontPage.show(yvBox, jump, weekPage?.rangeFor(g.tarih), readTodayField());
        });
      }
      if (scrollTarget) {
        // Let the photo observer update the article before measuring the link target.
        requestAnimationFrame(function () {
          if (version !== routeVersion) return;
          var target = document.getElementById(scrollTarget);
          if (target) target.classList.add("yv-icindekiler-hedef");
          jump(scrollTarget);
        });
      } else if (scrollTo) jump("yevmiye");
    }).catch(function () {
      if (version !== routeVersion) return;
      yvBox.innerHTML = '<p class="error">Yevmiye yüklenemedi.</p>';
    });
  }
  function renderYvList() {
    if (!yv.data) { yvList.innerHTML = '<li class="empty">Henüz Yevmiye yok.</li>'; return; }
    yvList.innerHTML = yv.data.gunler.map(function (g, i) {
      return '<li><a href="#yevmiye-' + g.tarih + '"><span class="ad">' + esc(g.baslik) +
        (i === 0 ? ' <span class="cur">· en yeni</span>' : "") + '</span><span class="am">Yevmiye · günlük İstanbul rehber bülteni</span></a></li>';
    }).join("");
  }
  /* Sürmanşetin altında: önceki günlere kısa yollar ve Yevmiye arşivi bağlantısı */
  var GUN = { "Pazartesi": "Pzt", "Salı": "Sal", "Çarşamba": "Çar", "Perşembe": "Per", "Cuma": "Cum", "Cumartesi": "Cmt", "Pazar": "Paz" };
  function kisaTarih(g) {
    var p = g.tarih.split("-"), wd = (String(g.baslik).split(",")[1] || "").trim();
    return parseInt(p[2], 10) + " " + AY[parseInt(p[1], 10) - 1] + (GUN[wd] ? " " + GUN[wd] : "");
  }
  function renderYvArch() {
    if (!yvArch || !yv.data) return;
    var list = yv.data.gunler, html = "";
    if (yv.current && yv.current !== list[0].tarih) {
      html += '<a class="yv-arch-now" href="#yevmiye-' + list[0].tarih + '">← En yeni Yevmiye</a>';
    }
    var prev = list.filter(function (g) { return g.tarih !== yv.current && g.tarih !== list[0].tarih; }).slice(0, 5);
    if (prev.length) {
      html += '<span class="yv-arch-l">Önceki günler</span>' + prev.map(function (g) {
        return '<a href="#yevmiye-' + g.tarih + '" title="' + esc(g.baslik) + '">' + esc(kisaTarih(g)) + "</a>";
      }).join("");
    }
    html += '<a class="yv-arch-go" href="#arsiv-yevmiye" title="Arşivde ' + list.length + ' günlük Yevmiye">Güncel arşivi →</a>';
    if(list[0].birlesik)html += '<a class="yv-arch-go" href="#arsiv-gundem">Gündem arşivi →</a> <a class="yv-arch-go" href="#arsiv-haftalik">Nostalji arşivi →</a>';
    yvArch.innerHTML = html;
  }
  yvToggle.addEventListener("click", function () { setYvOpen(!yvSection.classList.contains("yv-open")); });

  /* ---------- YEVMİYE Nostaljik (her salı; gelecek yedi gün) ---------- */
  function setHfOpen(open) {
    hfSection.classList.toggle("hf-open", open);
    hfToggle.setAttribute("aria-expanded", open ? "true" : "false");
    hfToggle.textContent = open ? "Kısalt" : "YEVMİYE Nostaljik’in tamamını oku · 12–15 dk";
  }
  /* Kısa görünüm: her bölümün başlığı ve maddelerinin başlıkları; tıklanınca tam metin açılır ve maddeye gidilir */
  function buildHfOzet() {
    var art = hfBox.querySelector(".hf");
    if (!art || art.querySelector(".hf-ozet")) return;
    var secs = art.querySelectorAll(".hf-sec"), n = 0, html = "";
    Array.prototype.forEach.call(secs, function (sec) {
      var h = sec.querySelector(".hf-h"), items = sec.querySelectorAll(".hf-item h5");
      if (!h) return;
      html += '<div class="hf-oz"><p class="hf-oz-h">' + esc(h.textContent) + "</p><ul>";
      Array.prototype.forEach.call(items, function (h5) {
        var it = h5.closest(".hf-item"); n++;
        if (!it.id) it.id = "hf-i-" + n;
        html += '<li><a href="#' + it.id + '" data-hf="' + it.id + '">' + esc(h5.textContent) + "</a></li>";
      });
      html += "</ul></div>";
    });
    var box = document.createElement("div");
    box.className = "hf-ozet";
    box.innerHTML = html;
    var body = art.querySelector(".hf-body"), first = body && body.querySelector(".hf-sec");
    if (first) body.insertBefore(box, first); else if (body) body.appendChild(box);
    box.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-hf]");
      if (!a) return;
      e.preventDefault();
      setHfOpen(true);
      setTimeout(function () { jump(a.getAttribute("data-hf")); }, 30);
    });
  }
  function showHaftalik(tarih, scrollTo, scrollTarget) {
    if (!hf.data) { hfSection.hidden = true; return; }
    var list = hf.data.haftalar, w = list[0];
    for (var i = 0; i < list.length; i++) if (list[i].tarih === tarih) { w = list[i]; break; }
    hfSection.hidden = false;
    getText(w.dosya).then(function (html) {
      hfBox.innerHTML = html;
      hf.current = w.tarih;
      buildHfOzet();
      renderHfArch();
      hfSection.classList.toggle("hf-eski", w.tarih !== list[0].tarih);
      setHfOpen(!!scrollTarget || w.tarih !== list[0].tarih);
      if(scrollTarget)jump(scrollTarget);else if (scrollTo) jump("haftalik");
    }).catch(function () {
      hfBox.innerHTML = '<p class="error">YEVMİYE Nostaljik yüklenemedi.</p>';
    });
  }
  function renderHfList() {
    if (!hf.data) { hfList.innerHTML = '<li class="empty">Henüz YEVMİYE Nostaljik yok.</li>'; return; }
    hfList.innerHTML = hf.data.haftalar.map(function (w, i) {
      return '<li><a href="#haftalik-' + w.tarih + '"><span class="ad">' + esc(w.baslik) +
        (i === 0 ? ' <span class="cur">· en yeni</span>' : "") + '</span><span class="am">' +
        esc(w.konu ? "Dosya: " + w.konu : "Haftalık İstanbul tarih, mevsim ve araştırma bülteni") + "</span></a></li>";
    }).join("");
  }
  function renderHfArch() {
    if (!hfArch || !hf.data) return;
    var list = hf.data.haftalar, html = "";
    if (hf.current && hf.current !== list[0].tarih) {
      html += '<a class="hf-arch-now" href="#haftalik-' + list[0].tarih + '">← En yeni hafta</a>';
    }
    var prev = list.filter(function (w) { return w.tarih !== hf.current && w.tarih !== list[0].tarih; }).slice(0, 3);
    if (prev.length) {
      html += '<span class="hf-arch-l">Önceki haftalar</span>' + prev.map(function (w) {
        return '<a href="#haftalik-' + w.tarih + '" title="' + esc(w.baslik) + '">' + esc(String(w.baslik).replace(/ \d{4}$/, "")) + "</a>";
      }).join("");
    }
    html += '<a class="hf-arch-go" href="#arsiv-haftalik" title="Arşivde ' + list.length + ' YEVMİYE Nostaljik">Nostalji arşivi →</a>';
    hfArch.innerHTML = html;
  }
  hfToggle.addEventListener("click", function () { setHfOpen(!hfSection.classList.contains("hf-open")); });

  /* ---------- Ön sayfadan arşive bağlantı (manşetin hemen altında) ---------- */
  function insertArchiveStrip() {
    var lead = main.querySelector("#s-manset");
    if (!lead || main.querySelector(".arsiv-seridi")) return;
    var box = document.createElement("aside");
    box.className = "arsiv-seridi";
    box.setAttribute("aria-label", "Rehber Gündemi arşivi");
    box.innerHTML = '<div class="as-text"><p class="as-k">Arşiv</p><p class="as-t">Rehber Gündemi 2010’dan bu yana</p>' +
      '<p class="as-d" id="as-d">rehbergundemi.com’da 2010–2023 arasında yayımlanan yazı ve haberler, yıllara göre.</p></div>' +
      '<div class="as-years" id="as-years"><a class="as-go" href="#arsiv">Arşive git →</a></div>';
    lead.insertAdjacentElement("afterend", box);
    eskiData().then(function (d) {
      var c = {}, ys = [];
      d.yazilar.forEach(function (y) { var k = y.t.slice(0, 4); if (!c[k]) { c[k] = 0; ys.push(k); } c[k]++; });
      ys.sort(function (a, b) { return b - a; });
      var el = document.getElementById("as-years"), dd = document.getElementById("as-d");
      if (dd) dd.textContent = "rehbergundemi.com’da " + ys[ys.length - 1] + "–" + ys[0] + " arasında yayımlanan " +
        d.yazilar.length + " yazı ve haber, yıllara göre.";
      if (el) el.innerHTML = ys.map(function (k) {
        return '<a class="as-y" href="#arsiv-' + k + '" title="' + c[k] + ' yazı">' + k + "</a>";
      }).join("") + '<a class="as-go" href="#arsiv">Arşive git →</a>';
    }).catch(function () {});
  }

  function start() {
    main.innerHTML = '<p class="loading">Sayı yükleniyor…</p>';
    var yvP = getJSON("yevmiye/liste.json").then(function (d) {
      if (d && d.gunler && d.gunler.length) yv.data = d;
    }).catch(function () { yv.data = null; });
    var hfP = getJSON("haftalik/liste.json").then(function (d) {
      if (d && d.haftalar && d.haftalar.length) hf.data = d;
    }).catch(function () { hf.data = null; });
    Promise.all([getJSON("sayilar/liste.json"), yvP, hfP]).then(function (r) {
      data = r[0];
      if (!data.sayilar || !data.sayilar.length) { showError("Henüz yayımlanmış sayı yok."); return; }
      banner.hidden = !(data.taslak || (yv.data && yv.data.taslak) || (hf.data && hf.data.taslak));
      route();
    }).catch(function () { showError("Sayı listesi yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin."); });
  }

  document.querySelectorAll(".secnav button").forEach(function (b) {
    b.addEventListener("click", function () {
      var go = b.getAttribute("data-go");
      if (go === "arsiv") { if (location.hash === "#arsiv") renderArchive(); else location.hash = "arsiv"; return; }
      if (go === "yevmiye" && !yv.data) return;
      if (go === "yevmiye" && location.hash && yv.data && yv.data.gunler[0].birlesik) {location.hash="";return;}
      if (!archive.hidden) {
        var target = current ? "sayi-" + current : "";
        if (target && location.hash !== "#" + target) { location.hash = target; setTimeout(function () { jump(go); }, 350); }
        else { route(go); }
        return;
      }
      jump(go);
    });
  });
  window.addEventListener("hashchange", function () { route(); });
  start();
})();
