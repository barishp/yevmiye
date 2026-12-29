# YEVMİYE mobil görselleri

## Günlük beş kart

`node araclar/mobil/render.cjs --manifest /hazirlik/mobil.json --out docs/mobil/YYYY-MM-DD/paylasim --chromium /usr/bin/chromium` komutunu günlük özet girdisiyle çalıştır. Girdide `format: "daily-summary"` yaz ve aşağıdaki `issue`, `leaf` ve `photos` yapısını kullan. `leaf.slug` yazılırsa `01-ilk-yaprak` olmalı. `cards` dizisinde şu dört girdiyi sırala:

| `slug` | `section` | İçerik |
|---|---|---|
| `02-rehberligin-gundemi` | Rehberliğin Gündemi | `items` içinde 1–3 kısa haber |
| `03-manset-ve-saha` | Manşet ve Saha | `lead` içinde ana haber, `items` içinde 1–3 saha notu |
| `04-nostalji` | Nostalji | `lead` içinde ana anlatı, `items` içinde 1–2 ayrıntı |
| `05-eski-gazete-arsivi` | Eski Gazete Arşivi | `items` içinde aynı tarihli seçkiden 1–3 kupür özeti |

`lead` ve `items` girdilerinde `title` ve `summary` bulunur. `label` kısa konu veya nüsha künyesidir. `photo`, `photos` içindeki bir görsel anahtarıdır ve `lead` için gereklidir. İlk Yaprak hariç her kartta en az bir doğrulanmış fotoğraf veya belge bulunur. Özgün kupür, serlevha veya arşiv belgesinde `kind: "archive-document"` rengini ve oranını korur. İzinli destek fotoğrafı siyah-beyaz görünür.

Tarihli `kartlar.json` dosyasına `format: "daily-summary"` ekle. `cards` listesinde yukarıdaki sırayı ve unvanları kullan. İlk ögenin `title` değeri `İlk Yaprak` olur. Her `image` değeri `paylasim/` öneki ve üretilen PNG dosya adından oluşur. `href` kartın ana bağlantısıdır. Son kartın `href` değeri `https://yevmiye.org/gazete-arsivi/YYYY-MM-DD/` olmalı. `links` dizisindeki `title` ve `href` çiftleri karttaki her habere veya aynı tarihli özgün kupür kaydına yönlendirir. Görsellerin kaynak, hazırlayan ve lisans bilgilerini `paylasim/paylasim-metinleri.txt` dosyasında da yaz. `python3 araclar/mobil-arsiv.py` son sayı sayfasında, tarihli galeride ve `paylasim.html` sayfasında aynı beş görseli kullanır.

## Önceki ayrı haber kartları

Araç, yerel JSON girdisinden bir **ilk yaprak** ve seçilen her manşet için ayrı **1080 × 1350 PNG** üretir. İlk yaprak site kimliği, takvimler, giriş, gökyüzü bilgileri ve İçindekiler ile biter. Her manşet kartında konusuna uygun, kullanım hakkı doğrulanmış fotoğraf veya özgün belge bulunur. Görsel özgün oranını korur, açıklama ve künye altında görünür.

Manşetler Atlas Manşet, ara başlıklar EB Garamond, açıklama, tarih, etiket ve fotoğraf künyeleri Source Sans 3 ile üretilir. Özgün YEVMİYE logosunda Maarif kullanılır. Yazı karakterleri deponun yerel font dosyalarından yüklenir.

## Çalıştırma

Node.js ve Playwright erişimi gerekir. Playwright’ın kurulu Chromium sürümü varsayılandır. Sistemdeki Chromium’u kullanmak için yolunu belirtin.

    node araclar/mobil/render.cjs --manifest /hazirlik/mobil.json --out /hazirlik/mobil-png --chromium /usr/bin/chromium

Playwright başka bir dizinde kuruluysa çağrıdaki Node modül arama yolunu o dizine yönlendirin. Chromium yolu için `YEVMIYE_CHROMIUM` ortam değişkeni de kullanılabilir.

## JSON biçimi

Aşağıdaki örnek bir ilk yaprak ve bir haber kartı üretir. Metinler ve görsel seçimi sayı hazırlanırken yapılır.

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
    {"slug": "01-fener", "section": "İnanç takvimi", "title": "Fener’den Noel mesajı", "photo": "fener"}
  ]
}
```

- **İlk yaprak.** `leaf.slug` istenirse dosya adını belirler, varsayılanı `00-ilk-yaprak`. İlk `toc` grubu sol, kalan gruplar sağ sütuna yerleşir. Tek grup varsa bütün alanı kullanır. `sun` girdileri üst sıraya alınır ve `wide` uzun gündüz açıklamasına alan açar. `prayers` tam satırdır. Diğer gökyüzü satırlarında etiket ile metin yan yana durur.
- **Manşet.** `cards` dizisinde benzersiz `slug`, bölüm, başlık ve `photos` içindeki görselin anahtarı `photo` verilir. Onaylı kısa tanıtım için `summary`, büyük fotoğraflı başlık için `cover: true` kullanılabilir. Görselin dosyası ve künyesi tamamlanana kadar ilgili kartı beklemeye al.
- **Fotoğraf veya belge.** `file` yolu manifestin bulunduğu dizine göre çözülür. JPG, PNG, WebP ve AVIF kullanılır. Görsel için `caption`, üretici ya da kurum `artist`, özgün kaynak `page`, `license` ve `licenseUrl` gerekir. `source` kaynak adını belirler. Fotoğrafın yerini ve tarihini, arşiv niteliğini ve varsa yapılan değişikliği belirt. Kullanım hakkını asıl kaynakta doğrula ve kaynak ile lisans bağlantılarını paylaşım açıklamasına ekle.
- **Görselin rengi.** Yeni PNG’lerde görseller siyah-beyaz üretilir. Özgün arşiv belgesi, gazete sayfası, serlevha ya da kupürün rengini korumak için yalnız üretim girdisindeki `photos` kaydında `"kind": "archive-document"` kullan. Fotoğraf ve diğer editoryal görsellerde `kind` alanı boş kalabilir veya `"editorial"` olabilir. Siyah-beyaz sunum notu PNG’nin künyesinde görünür.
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
    {
      "image": "02-fener-noel.png",
      "title": "Fener’den Noel mesajı",
      "href": "https://yevmiye.org/#yevmiye-2026-12-25~yv-baslik-1",
      "photo": {
        "caption": "Fener Aya Yorgi Kilisesi, 2010",
        "artist": "Klearchos Kapoutsis",
        "source": "https://commons.wikimedia.org/wiki/File:Church_of_St._George,_Istanbul_(August_2010).jpg",
        "license": "CC BY 2.0",
        "license_url": "https://creativecommons.org/licenses/by/2.0/"
      }
    }
  ]
}
```

Kartta kısa açıklama için `text` kullanılabilir. 27 Aralık 2026 sayısından itibaren her haber kartında `photo` künyesi bulunur. Künye alanları `artist`, `source`, `license`, `license_url` ve `caption` değerleridir. Yeni günlük sayılarda haber bağlantısının `~haber-karti-...` hedefi onaylı HTML’deki kimlikle eşleşir.

`python3 araclar/mobil-arsiv.py` komutu kart ve tarih kayıtlarını doğrulayıp galeri sayfalarını üretir. Yerel tarayıcıda kart bağlantılarının doğru habere ulaştığını kontrol et ve günlük dağıtım için `gorevler/YAYIN.md` usulünü uygula.
