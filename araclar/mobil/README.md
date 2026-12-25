# YEVMİYE mobil görselleri

Araç, yerel JSON girdisinden bir **ilk yaprak** ve seçilen her manşet için ayrı **1080 × 1350 PNG** üretir. İlk yaprak site kimliği, takvimler, giriş, gökyüzü bilgileri ve İçindekiler ile biter. Manşet kartında uygun, yerel fotoğraf varsa oranı korunur ve altında açıklama ile künye görünür.

## Çalıştırma

Node.js ve Playwright erişimi gerekir. Playwright’ın kurulu Chromium sürümü varsayılandır. Sistemdeki Chromium’u kullanmak için yolunu belirtin.

    node araclar/mobil/render.cjs --manifest /hazirlik/mobil.json --out /hazirlik/mobil-png --chromium /usr/bin/chromium

Playwright başka bir dizinde kuruluysa çağrıdaki Node modül arama yolunu o dizine yönlendirin. Chromium yolu için `YEVMIYE_CHROMIUM` ortam değişkeni de kullanılabilir.

## JSON biçimi

Aşağıdaki örnek bir ilk yaprak, fotoğraflı bir başlık ve metin kartı üretir. Metinler ve dosya seçimi sayı hazırlanırken yapılır.

```json
{
  "issue": {
    "date": "25 Aralık 2026",
    "weekday": "Cuma",
    "cta": "yevmiye.org"
  },
  "leaf": {
    "calendars": [
      {"label": "Rûmî", "value": "12 Kânunuevvel 1442"},
      {"label": "Hicrî", "value": "16 Recep 1448"},
      {"label": "İbrânî", "value": "15 Tevet 5787"}
    ],
    "intro": "Kasım günlerinin kırk sekizincisi. İstanbul’da yağmur bekleniyor.",
    "sky": [
      {"kind": "sun", "label": "Gün doğumu", "text": "08.27"},
      {"kind": "sun", "label": "Gün batımı", "text": "17.41"},
      {"kind": "sun", "label": "Gündüz", "text": "Yaklaşık 9 saat 14 dakika.", "wide": true},
      {"kind": "prayers", "text": "İmsak 06.48, öğle 13.09, ikindi 15.27 ve yatsı 19.14."},
      {"label": "Ay", "text": "09.53’te batar, akşam 19.20’de doğar."}
    ],
    "toc": [
      {"label": "GÜNCEL", "items": ["Fener’den Noel mesajı"]},
      {"label": "GÜNDEM", "items": ["Topkapı’da özel tur"]},
      {"label": "NOSTALJİ", "items": ["Sirkeci’de eski bilet, yeni işletme"]}
    ]
  },
  "photos": {
    "fener": {
      "file": "foto/fener.jpg",
      "caption": "Fener Aya Yorgi Kilisesi, 2010",
      "artist": "Klearchos Kapoutsis",
      "source": "Wikimedia Commons",
      "license": "CC BY 2.0",
      "page": "https://commons.wikimedia.org/wiki/File:Church_of_St._George,_Istanbul_(August_2010).jpg",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0/"
    }
  },
  "cards": [
    {"slug": "01-fener", "section": "İnanç takvimi", "title": "Fener’den Noel mesajı", "photo": "fener"},
    {"slug": "02-sirkeci", "section": "Nostalji", "title": "Sirkeci’de eski bilet, yeni işletme"}
  ]
}
```

- **İlk yaprak.** `leaf.slug` istenirse dosya adını belirler, varsayılanı `00-ilk-yaprak`. İlk `toc` grubu sol, kalan gruplar sağ sütuna yerleşir. Tek grup varsa bütün alanı kullanır. `sun` girdileri üst sıraya alınır ve `wide` uzun gündüz açıklamasına alan açar. `prayers` tam satırdır. Diğer gökyüzü satırlarında etiket ile metin yan yana durur.
- **Manşet.** `cards` dizisinde benzersiz `slug`, bölüm ve başlık verilir. Onaylı kısa tanıtım için `summary`, fotoğraflı kapakta büyük başlık için `cover: true` kullanılabilir. `photo` alanı yoksa veya `null` ise sade metin kartı çıkar. Fotoğraf anahtarı verildiğinde dosyanın okunabilmesi ve künyesinin tamamlanmış olması gerekir.
- **Fotoğraf.** `file` yolu manifestin bulunduğu dizine göre çözülür. JPG, PNG, WebP ve AVIF kullanılır. Fotoğraf için `caption`, `artist`, `license` ile `source` veya `page` gerekir. `page` verilirse kaynak adı alan adından türetilebilir. Görselin kullanım hakkı, arşiv niteliği ve paylaşım açıklamasındaki kaynak ve lisans bağlantıları yayını hazırlayanın sorumluluğundadır. `licenseUrl` gibi yayın metadatası manifestte saklanabilir.
- **Sığdırma.** Araç, giriş ve İçindekiler dâhil tüm girdileri kullanır ve yazıları okunabilir sınırlar içinde küçültür. İçerik bu boyutta sığmazsa ilgili kartın adıyla hata verir. Dizi sırasını korur ve bütün set başarılı üretildikten sonra hedef klasöre PNG’leri yazar.

Üretilen dosyalar paylaşım hazırlığı içindir. Araç fotoğraf indirme, yayınlama veya sosyal medya gönderisi işlemi yapmaz.

## Tarihli Mobil galerisi

Hazır PNG’leri `docs/mobil/YYYY-MM-DD/` dizinine al ve aynı dizinde `kartlar.json` oluştur. Üretim girdisindeki yerel fotoğraf dosyaları yerine kamuya açık kaynak ve lisans URL’lerini kullan.

```json
{
  "date": "2026-12-25",
  "title": "25 Aralık 2026, Cuma",
  "cards": [
    {"image": "01-kapak.png", "title": "İlk yaprak", "href": "https://yevmiye.org/#yevmiye-2026-12-25"},
    {"image": "02-fener-noel.png", "title": "Fener’den Noel mesajı", "href": "https://yevmiye.org/#yevmiye-2026-12-25~yv-baslik-1"}
  ]
}
```

Kartta kısa açıklama için `text`, görsel künyesi için `photo` kullanılabilir. Künye alanları `artist`, `source`, `license`, `license_url` ve isteğe bağlı `caption` değerleridir. Yeni günlük sayılarda haber bağlantısının `~haber-karti-...` hedefi onaylı HTML’deki kimlikle eşleşir.

`python3 araclar/mobil-arsiv.py` komutu kart ve tarih kayıtlarını doğrulayıp galeri sayfalarını üretir. Yerel tarayıcıda kart bağlantılarının doğru habere ulaştığını kontrol et ve günlük dağıtım için `gorevler/YAYIN.md` usulünü uygula.
