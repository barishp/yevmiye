/* Date-specific editorial photographs. The published issue text and audio SHA are untouched.
   Image sources link to Wikimedia Commons descriptions; each image retains its own licence. */
(function () {
  "use strict";
  const issueImages = {
    "2026-12-24": [
  [
    "İstanbul’da Noel arifesi ayinleri",
    [
      "istanbul-noel"
    ],
    "compact"
  ],
  [
    "Anadolu’da Noel arifesi",
    [
      "anadolu-noel"
    ],
    "compact"
  ],
  [
    "Rum ve Bulgar Ortodoks takvimlerinde arife",
    [
      "ortodoks"
    ],
    "compact"
  ],
  [
    "Süryani Ortodoks ve Ermeni Apostolik takvimleri",
    [
      "suryani"
    ],
    "compact"
  ],
  [
    "Hava ve deniz",
    [
      "hava"
    ],
    "compact"
  ],
  [
    "Deniz ulaşımı",
    [
      "vapur"
    ],
    "compact"
  ],
  [
    "Kruvaziyer",
    [
      "kruvaziyer"
    ],
    "compact"
  ],
  [
    "Kara ulaşımı",
    [
      "kara"
    ],
    "compact"
  ],
  [
    "Müzeler ve ören yerleri",
    [
      "muze"
    ],
    "compact"
  ],
  [
    "Törenler ve organizasyonlar",
    [
      "toren"
    ],
    "compact"
  ],
  [
    "Noel arifesinde Selanik metrosu gece boyu çalışacak",
    [
      "metro"
    ],
    "medium"
  ],
  [
    "TÜRSAB, acenta POS koşullarını yayımladı",
    [
      "pos"
    ],
    "medium"
  ],
  [
    "Ayasofya’nın kubbesi çökünce",
    [
      "dome"
    ],
    "feature"
  ],
  [
    "Bir arşiv fişi tur anlatısına nasıl girer?",
    [
      "arsiv"
    ],
    "feature"
  ],
  [
    "Ayasofya’da iki açılış",
    [
      "ayasofya"
    ],
    "compact"
  ],
  [
    "Aksaray’dan Âşiyan’a",
    [
      "fikret",
      "asiyan"
    ],
    "compact"
  ],
  [
    "Cibali’de bir kupür",
    [
      "cibali"
    ],
    "compact"
  ]
]
  };
  const sources = {
  "istanbul-noel": {
    "title": "Sent Antuan Kilisesi 6743.jpg",
    "artist": "Dosseman",
    "license": "CC BY-SA 4.0",
    "caption": "Sent Antuan Kilisesi’nin içi (arşiv fotoğrafı)",
    "page": "https://commons.wikimedia.org/wiki/File:Sent_Antuan_Kilisesi_6743.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/Sent_Antuan_Kilisesi_6743.jpg/500px-Sent_Antuan_Kilisesi_6743.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/a/a0/Sent_Antuan_Kilisesi_6743.jpg",
    "status": "200"
  },
  "anadolu-noel": {
    "title": "Aziz Pavlus kilisesi - Konya.jpg",
    "artist": "Alexjes98",
    "license": "CC0",
    "caption": "Konya Aziz Pavlus Kilisesi (arşiv fotoğrafı)",
    "page": "https://commons.wikimedia.org/wiki/File:Aziz_Pavlus_kilisesi_-_Konya.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Aziz_Pavlus_kilisesi_-_Konya.jpg/500px-Aziz_Pavlus_kilisesi_-_Konya.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/1/15/Aziz_Pavlus_kilisesi_-_Konya.jpg",
    "status": "200"
  },
  "ortodoks": {
    "title": "Bulgarian St. Stephen Church (2020).jpg",
    "artist": "Antoloji",
    "license": "CC BY-SA 4.0",
    "caption": "İstanbul Bulgar Sveti Stefan Kilisesi, 2020",
    "page": "https://commons.wikimedia.org/wiki/File:Bulgarian_St._Stephen_Church_%282020%29.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Bulgarian_St._Stephen_Church_%282020%29.jpg/500px-Bulgarian_St._Stephen_Church_%282020%29.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/2/2a/Bulgarian_St._Stephen_Church_%282020%29.jpg",
    "status": "200"
  },
  "suryani": {
    "title": "St Ephrem Syriac Orthodox Church In Yeşilköy, Istanbul.jpg",
    "artist": "Alessandro57",
    "license": "CC BY-SA 4.0",
    "caption": "Yeşilköy Süryani Ortodoks Mor Efrem Kilisesi (arşiv fotoğrafı)",
    "page": "https://commons.wikimedia.org/wiki/File:St_Ephrem_Syriac_Orthodox_Church_In_Ye%C5%9Filk%C3%B6y%2C_Istanbul.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/St_Ephrem_Syriac_Orthodox_Church_In_Ye%C5%9Filk%C3%B6y%2C_Istanbul.jpg/500px-St_Ephrem_Syriac_Orthodox_Church_In_Ye%C5%9Filk%C3%B6y%2C_Istanbul.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/3/3f/St_Ephrem_Syriac_Orthodox_Church_In_Ye%C5%9Filk%C3%B6y%2C_Istanbul.jpg",
    "status": "200"
  },
  "hava": {
    "title": "İstanbul boğazında sis.jpg",
    "artist": "Furkan Tunç",
    "license": "CC BY-SA 4.0",
    "caption": "Boğaz’da sis, 2018 (bugünün fotoğrafı değil)",
    "page": "https://commons.wikimedia.org/wiki/File:%C4%B0stanbul_bo%C4%9Faz%C4%B1nda_sis.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/%C4%B0stanbul_bo%C4%9Faz%C4%B1nda_sis.jpg/500px-%C4%B0stanbul_bo%C4%9Faz%C4%B1nda_sis.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/8/89/%C4%B0stanbul_bo%C4%9Faz%C4%B1nda_sis.jpg",
    "status": "200"
  },
  "vapur": {
    "title": "Sehir Hatlari ferry Kadikoy on the Bosphorus, Istanbul - Tarik Kaan Muslu.jpg",
    "artist": "Tarikkaanmuslu",
    "license": "CC BY-SA 4.0",
    "caption": "Şehir Hatları Kadıköy vapuru (arşiv fotoğrafı)",
    "page": "https://commons.wikimedia.org/wiki/File:Sehir_Hatlari_ferry_Kadikoy_on_the_Bosphorus%2C_Istanbul_-_Tarik_Kaan_Muslu.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Sehir_Hatlari_ferry_Kadikoy_on_the_Bosphorus%2C_Istanbul_-_Tarik_Kaan_Muslu.jpg/500px-Sehir_Hatlari_ferry_Kadikoy_on_the_Bosphorus%2C_Istanbul_-_Tarik_Kaan_Muslu.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/7/79/Sehir_Hatlari_ferry_Kadikoy_on_the_Bosphorus%2C_Istanbul_-_Tarik_Kaan_Muslu.jpg",
    "status": "200"
  },
  "kruvaziyer": {
    "title": "Mscorchestra.jpg",
    "artist": "Ömür Tanyel",
    "license": "PD",
    "caption": "MSC Orchestra İstanbul’da, 2007",
    "page": "https://commons.wikimedia.org/wiki/File:Mscorchestra.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Mscorchestra.jpg/500px-Mscorchestra.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/6/6b/Mscorchestra.jpg",
    "status": "200"
  },
  "kara": {
    "title": "Vodafone Park, Istanbul (from outside).jpg",
    "artist": "Olos88",
    "license": "CC0",
    "caption": "Beşiktaş Park çevresi, 2020",
    "page": "https://commons.wikimedia.org/wiki/File:Vodafone_Park%2C_Istanbul_%28from_outside%29.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Vodafone_Park%2C_Istanbul_%28from_outside%29.jpg/500px-Vodafone_Park%2C_Istanbul_%28from_outside%29.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/a/a7/Vodafone_Park%2C_Istanbul_%28from_outside%29.jpg",
    "status": "200"
  },
  "muze": {
    "title": "İstanbul Modern 2023.jpg",
    "artist": "Antoloji",
    "license": "CC0",
    "caption": "İstanbul Modern, 2023",
    "page": "https://commons.wikimedia.org/wiki/File:%C4%B0stanbul_Modern_2023.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/%C4%B0stanbul_Modern_2023.jpg/500px-%C4%B0stanbul_Modern_2023.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/e/e4/%C4%B0stanbul_Modern_2023.jpg",
    "status": "200"
  },
  "toren": {
    "title": "KadirHasUniversity.JPG",
    "artist": "CeeGee",
    "license": "CC BY-SA 4.0",
    "caption": "Kadir Has Üniversitesi Cibali Kampüsü (arşiv fotoğrafı)",
    "page": "https://commons.wikimedia.org/wiki/File:KadirHasUniversity.JPG",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/KadirHasUniversity.JPG/500px-KadirHasUniversity.JPG",
    "original": "https://upload.wikimedia.org/wikipedia/commons/b/bb/KadirHasUniversity.JPG",
    "status": "200"
  },
  "metro": {
    "title": "Neaelvetia.jpg",
    "artist": "GreatBernard",
    "license": "PD",
    "caption": "Selanik metrosu Nea Elvetia istasyonu, 2024",
    "page": "https://commons.wikimedia.org/wiki/File:Neaelvetia.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Neaelvetia.jpg/500px-Neaelvetia.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/d/d9/Neaelvetia.jpg",
    "status": "200"
  },
  "pos": {
    "title": "Market kasası 2.jpg",
    "artist": "Vikiçizer",
    "license": "CC BY-SA 4.0",
    "caption": "Halkbank ve Garanti POS cihazları, 2015 (temsili kullanım)",
    "page": "https://commons.wikimedia.org/wiki/File:Market_kasas%C4%B1_2.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/Market_kasas%C4%B1_2.jpg/500px-Market_kasas%C4%B1_2.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/f/f9/Market_kasas%C4%B1_2.jpg",
    "status": "200"
  },
  "dome": {
    "title": "Dome Interior Hagia Sophia, Ayasofya Camii (52366541965).jpg",
    "artist": "Sonse",
    "license": "CC BY 2.0",
    "caption": "Ayasofya’nın bugünkü kubbesi, 2021",
    "page": "https://commons.wikimedia.org/wiki/File:Dome_Interior_Hagia_Sophia%2C_Ayasofya_Camii_%2852366541965%29.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Dome_Interior_Hagia_Sophia%2C_Ayasofya_Camii_%2852366541965%29.jpg/960px-Dome_Interior_Hagia_Sophia%2C_Ayasofya_Camii_%2852366541965%29.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/4/4c/Dome_Interior_Hagia_Sophia%2C_Ayasofya_Camii_%2852366541965%29.jpg",
    "status": "200"
  },
  "arsiv": {
    "title": "1927 03 17 Serveti Funun Cibali Tutun Fabrikasi Kadinlar.jpg",
    "artist": "Servet-i Fünun / Ankara Üniversitesi",
    "license": "PD",
    "caption": "Cibali Tütün Fabrikası kadın işçileri, 17 Mart 1927",
    "page": "https://commons.wikimedia.org/wiki/File:1927_03_17_Serveti_Funun_Cibali_Tutun_Fabrikasi_Kadinlar.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/1927_03_17_Serveti_Funun_Cibali_Tutun_Fabrikasi_Kadinlar.jpg/960px-1927_03_17_Serveti_Funun_Cibali_Tutun_Fabrikasi_Kadinlar.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/0/02/1927_03_17_Serveti_Funun_Cibali_Tutun_Fabrikasi_Kadinlar.jpg",
    "status": "200"
  },
  "ayasofya": {
    "title": "Hagia Sophia exterior 2007 006.jpg",
    "artist": "Gryffindor",
    "license": "PD",
    "caption": "Ayasofya dış görünüşü, 2007",
    "page": "https://commons.wikimedia.org/wiki/File:Hagia_Sophia_exterior_2007_006.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Hagia_Sophia_exterior_2007_006.jpg/500px-Hagia_Sophia_exterior_2007_006.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/0/04/Hagia_Sophia_exterior_2007_006.jpg",
    "status": "200"
  },
  "fikret": {
    "title": "1920 08 26 Serveti Funun Tevfik Fikret.jpg",
    "artist": "Servet-i Fünun / Ankara Üniversitesi",
    "license": "PD",
    "caption": "Tevfik Fikret, Servet-i Fünun, 26 Ağustos 1920",
    "page": "https://commons.wikimedia.org/wiki/File:1920_08_26_Serveti_Funun_Tevfik_Fikret.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/1920_08_26_Serveti_Funun_Tevfik_Fikret.jpg/500px-1920_08_26_Serveti_Funun_Tevfik_Fikret.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/d/d9/1920_08_26_Serveti_Funun_Tevfik_Fikret.jpg",
    "status": "200"
  },
  "asiyan": {
    "title": "Asiyan Museum.JPG",
    "artist": "Hbasak",
    "license": "CC BY-SA 4.0",
    "caption": "Âşiyan Müzesi (arşiv fotoğrafı)",
    "page": "https://commons.wikimedia.org/wiki/File:Asiyan_Museum.JPG",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Asiyan_Museum.JPG/500px-Asiyan_Museum.JPG",
    "original": "https://upload.wikimedia.org/wikipedia/commons/9/9a/Asiyan_Museum.JPG",
    "status": "200"
  },
  "cibali": {
    "title": "Cibali Kapısı.jpg",
    "artist": "Özgür Arda BAYRAM",
    "license": "CC BY-SA 4.0",
    "caption": "Cibali Kapısı, 2026",
    "page": "https://commons.wikimedia.org/wiki/File:Cibali_Kap%C4%B1s%C4%B1.jpg",
    "thumb": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Cibali_Kap%C4%B1s%C4%B1.jpg/500px-Cibali_Kap%C4%B1s%C4%B1.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/c/c0/Cibali_Kap%C4%B1s%C4%B1.jpg",
    "status": "200"
  }
};
  const licenseLinks = {
    "CC BY-SA 4.0":"https://creativecommons.org/licenses/by-sa/4.0/",
    "CC BY 2.0":"https://creativecommons.org/licenses/by/2.0/",
    "CC0":"https://creativecommons.org/publicdomain/zero/1.0/",
    "PD":"https://creativecommons.org/publicdomain/mark/1.0/"
  };
  function photo(id) {
    const source = sources[id], figure = document.createElement("figure");
    figure.className = "yv-photo";
    const a = document.createElement("a"); a.href = source.page; a.target="_blank"; a.rel="noopener noreferrer";
    const img = document.createElement("img"); img.src = source.thumb; img.alt=source.caption; img.loading="lazy"; img.decoding="async"; img.referrerPolicy="no-referrer";
    img.addEventListener("error", function () {
      const group=figure.closest(".yv-news-visual"); figure.remove();
      if(group && !group.querySelector(".yv-photo")) {group.closest(".yv-photo-card")?.classList.remove("yv-photo-card"); group.remove();}
    }, {once:true});
    a.append(img); figure.append(a);
    const cap=document.createElement("figcaption");
    cap.append(document.createTextNode(source.caption+" · "));
    const credit=document.createElement("a"); credit.href=source.page; credit.target="_blank";credit.rel="noopener noreferrer";credit.textContent=source.artist;
    cap.append(credit,document.createTextNode(" · "));
    const lic=document.createElement("a"); lic.href=licenseLinks[source.license]; lic.target="_blank";lic.rel="noopener noreferrer";lic.textContent=source.license==="PD"?"Kamu malı":source.license; cap.append(lic);
    figure.append(cap);
    return figure;
  }
  function apply() {
    const article=document.querySelector("#yv-box article[data-tarih]");
    if(!article || article.dataset.yvPhotosApplied) return;
    const list=issueImages[article.dataset.tarih];
    if(!list) return;
    article.dataset.yvPhotosApplied="1";
    const headings=Array.from(article.querySelectorAll("h2,h3,h4"));
    list.forEach(([title,ids,size])=>{
      const h=headings.find(el=>el.textContent.trim()===title);
      if(!h)return;
      const container=h.closest(".yv-item,.yv-inanc-gun,.birlesik-kart,.birlesik-kose");
      if(!container)return;
      const group=document.createElement("div");group.className="yv-news-visual yv-news-"+size+(ids.length>1?" yv-news-duo":"");
      ids.forEach(id=>group.append(photo(id)));
      container.classList.add("yv-photo-card"); h.after(group);
    });
  }
  const box=document.getElementById("yv-box");
  if(box){new MutationObserver(apply).observe(box,{childList:true,subtree:true});apply();}
}());
