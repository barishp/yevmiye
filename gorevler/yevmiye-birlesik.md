# Tek günlük YEVMİYE — etkin otomatik yayın görevi

**Yürürlük:** 9 Aralık 2026 akşamı, 10 Aralık tarihli ilk birleşik sayı. İstanbul saatiyle her gün 16.43’te çalış; ertesi günün sayısını hazırla ve en geç 19.00’a kadar yayımlamayı hedefle. Tek yayın dosyası ve tek yayın işlemi; bağımsız salı Nostaljik ve cuma Gündem sayıları artık üretilmez. Eski sayılar arşivde kalır.

## Önce oku
- AGENTS.md, CLAUDE.md, Rehber_Gundemi_Yevmiye_Tam_Talimat.md, gorevler/YAYIN.md.
- `gorevler/yevmiye-gunluk.md`, `gorevler/nostaljik-sali.md`, `gorevler/gundem-cuma.md` eski biçim ve araştırma standartlarıdır; yalnız içerik ilkelerinden yararlan. Eski zamanlama ve ayrı yayın adımlarını uygulama.
- Güncel `main:docs/yevmiye/liste.json` ve son iki günlük sayıyı, gerekirse eski Gündem ve Nostaljik sayılarının izleme konularını oku. Hedef tarih zaten varsa dur, tekrar sayı üretme.

## Günlük iskelet
- Mevcut `<article class="yv yv-birlesik" data-tarih="YYYY-MM-DD">` yapısı, takvim yaprağı ve astronomik hesap/çapraz kontrol (Skyfield DE421 + PyEphem, Diyanet ve İbrânî takvim) korunur. Günlük sayıda `yv-credit` veya ayrı Lala kredi satırı eklenmez; masthead yayın tanımı Lala’yı belirtir.
- Gökyüzü bölümünü hazırlarken sayının tarihini ve önceki akşamı [Uluslararası Meteor Örgütü takviminden](https://www.imo.net/calendar/) ve [NASA’nın aylık gözlem rehberinden](https://science.nasa.gov/skywatching/whats-up/) kontrol et. Gözleme değer meteor yağmuru, tutulma veya başka bir gök olayı varsa zirve tahminini ve İstanbul’dan izlenebilecek saatleri ayrı ver. Yerel gökyüzü ve Ay saatlerini Timeanddate İstanbul tablolarıyla, bulutluluğu MGM saatlik tahminiyle karşılaştır.
- Sayının tarihine karşılık gelen İstanbul satırını [Diyanet’in namaz vakitleri tablosundan](https://namazvakitleri.diyanet.gov.tr/tr-TR/9541/istanbul-icin-namaz-vakti) doğrula. GÜNCEL bölümündeki `ul.yv-sky` listesinde imsak, öğle, ikindi ve yatsı saatlerini (TSİ) Gündüz maddesinin sonuna, aynı madde içinde ekle. Diyanet bağlantısını daha önce kullandıysan aynı kaynak numarasını koru. Vakitleri sesli sayının takvim bölümüne al ve doğrulayamadığın saati tahmin etme.
- `yv-body` başında `<header class="birlesik-gun-baslik"><h2>GÜNCEL</h2><p>Günlük takvim ve saha rehberi</p></header>` safran bandı kullanılır.
- Her gün İstanbul ve Anadolu’da yaşayan veya tarihsel olarak var olan inanç geleneklerinin dinî bayram, kandil, yortu, kutsal gün, oruç, anma ve kutlamalarını araştır. Sünni İslam, Alevi-Bektaşi, Yahudilik, Rum Ortodoks, Ermeni Apostolik, Ermeni Katolik, Süryani, Latin Katolik, Protestan, Bulgar Ortodoks ve Ezidi gelenekleriyle birlikte ilgili diğer yerel cemaatleri de kapsa. Aşağıdaki kaynak önceliğini uygula. Günün doğrulanmış kayıtlarını ve ziyaretçilere etkisini gökyüzü altında `section.yv-inanc`, `h3#inanc-baslik` ve her gelenek için `div.yv-inanc-gun > h4` yapısıyla, kaynak numarası ekleyerek göster. Teyit edilemeyen ayrıntıyı erişim notunda belirt. Gösterilecek kayıt yoksa kutuyu çıkar. Kişisel inançlara saygılı, kapsayıcı ve tarafsız dil kullan.
- Saha başlığının hemen üstüne kabuk otomatik olarak gerçek sayı başlıklarından tıklanabilir **İçindekiler · Bu sayıda** dizinini üretir; el ile ikinci dizin ekleme. Haber kartlarının h3 ve saha/sohbet maddelerinin h4 başlıklarını koru. Arşiv de aynı başlıklardan otomatik olarak ayrı GÜNCEL, GÜNDEM ve NOSTALJİ dizinlerini üretir; günlük görev arşiv kabuğuna veya eski dosyalara dokunmaz.
- Giriş, takvim/gökyüzü, İçindekiler ve İnanç Takvimi (varsa) sırasından hemen sonra **Denizden, havadan — bugünün sahası** (yedi başlık, SVG ikonlar, kısa özet, ayrıntı ve tura etkisi). Hava, deniz, liman, ulaşım, müze ve etkinlik koşullarını yayın öncesi güncelle.
- Saha bölümünün ardından **GÜNDEM**: `<section class="birlesik-kose" id="gunun-gundemi" aria-labelledby="gundem-baslik">`. Bölüm içinde lacivert tam genişlikte `p.birlesik-etiket` metni “GÜNDEM”, `h2#gundem-baslik`, her haber için `div.birlesik-kart`, `span.birlesik-rozet` (konu), `h3` başlık, kısa kaynaklı metin ve rehbere etkisi. 2–4 güncel haber; yoksa açıkça belirt, uydurma.
- **NOSTALJİ**: `section.birlesik-kose#gunun-nostaljigi` içinde açık mavi tam genişlikte `p.birlesik-etiket` metni “NOSTALJİ”, `h2#nostaljik-baslik`, yaklaşık 350–500 kelimelik (konuya göre değişebilir) tarih/kültür, meslek tarihi ya da mevsim hikâyesi; olgu, olay, mekân, insan ve 5N1K, kaynaklı anlatı. 24 Aralık güncel standardındaki tarihî kesişimler ve hikâye yaklaşımını uygula. Eski haftalık Nostaljik başlıklarını (İstanbul tarihi, şehir hayatı, mevsim, gastronomi, araştırma dosyası) günlere dağıt; daha uzun dosyaları ardışık günlere böl; aynı konuyu gereksiz tekrarlama. Gündem’de de Türkiye, dünya, mevzuat, eğitim, dijital dönüşüm ve analiz başlıklarını hafta boyunca dengeli izle.
- **Günün teması**: `section.birlesik-kose.birlesik-tema#gunun-temasi` içinde günün niteliğine uygun kısa dosya veya değerlendirme; Gündem/Nostaljik haberini tekrarlamak yerine tamamla.
- Günün temasından sonra ziyaretçilerle konuşulacak 2–3 konu ve doğrulama notu gelir.
- **Rehberin işine etkisi:** Sayının herhangi bir bölümünde bir bilgi sahadaki kararı etkiliyorsa kutuyu ilgili maddenin hemen ardından kullan. Aynı sayıda gerektiği kadar kutu yer alabilir. 2–3 kısa cümleyle ne değiştiğini, rehberin hangi kararı vereceğini ve gerekiyorsa neyi teyit edeceğini kaynaklara dayanarak belirt. Kutuyu kullandığında ilgili maddenin pratik önerisini burada topla. Mevcut `.why` kutu biçimini kullan ve başlığı `strong.lbl` olarak işaretle. Böylece İçindekiler ana madde başlıklarından oluşur.
- **Sesli sayı:** Yeni HTML tamamlandıktan sonra, yayın için onaylı ve kamusal metinden `araclar/SES.md` ve `araclar/yevmiye-ses.py` ile yerel Türkçe Canora Emre sentetik erkek anlatıcı MP3 bölümlerini ve aynı bölümlerden tek dosyalık tam kaydı üret; noktalama, anlamlı duraklama ve doğal konuşma hızını gözet. Başka cihaz sesi otomatik kullanılmaz. Yalnız Miladî tarih ve değişen metin; Rûmî/Hicrî/İbrânî takvim yaprağı, İçindekiler, sabit künye, tekrar eden teknik doğrulama künyesi ve kaynak bağlantıları okunmaz. Tüm bölüm MP3’lerini, tek dosyalık tam MP3’ü ve tarihli manifesti doğrula; yeni sayı ile birlikte yalnız o sayının doğrulanmış ses dosyalarını yayımla. Ses üretimi başarısızsa HTML yayını geciktirme, sesin hazır olmadığını bildir.
- Uzun haftalık metinleri topluca ekleme. Okunabilir günlük hacim hedefle (yaklaşık 7–10 dakika; haber yoksa kısalt). Sırf kotayı doldurmak için haber yazma. Önemli/acil haber tematik günü beklemez.

| Sayı tarihi | Günün esnek ağırlığı |
|---|---|
| Pazartesi | Türkiye'de rehberlik gündemi |
| Salı | İstanbul tarihi ve kültürü |
| Çarşamba | Dünyada rehberlik |
| Perşembe | Teknoloji, yapay zekâ, sürdürülebilirlik |
| Cuma | Meslek mevzuatı ve analiz |
| Cumartesi | Mevsim, gastronomi ve İstanbul yaşamı |
| Pazar | Haftanın değerlendirmesi ve gelecek hafta |

## İnanç takvimi kaynakları

Önce ilgili yerel cemaatin yayımladığı takvimi ve tarihli duyuruları kontrol et. Yerel takvim erişilemiyorsa aynı geleneğin yetkili üst kurumundan günün anlamını teyit et ve kaynak kurumunu açıkça adlandır. Takvimdeki yortu, oruç veya anma ile belirli bir kilise, sinagog, cemevi veya başka bir ibadet yerindeki duyuruyu ayrı ver. Olağan programı olağan program olarak yaz. Özel ayinin saatini, yerini ve ziyaret koşulunu yerel duyurudan teyit et. Ayin arifesini, gün batımında başlayan dinî günü ve farklı takvimle izlenen tarihleri belirt.

| Gelenek | Başlangıç kaynakları |
|---|---|
| Rum Ortodoks | Fener Rum Ortodoks Patrikhanesi’nin [kilise takvimi](https://ec-patr.org/oikoymeniko-patriarxeio/ekklisiastiko-imerologio/), [duyuruları](https://ec-patr.org/category/anakoinoseis-k/) ve [Aya Yorgi’nin olağan ayin programı](https://ec-patr.org/tr/ibadet-mekanlari/patriklik-kilisesi/dua-ve-ayin-programi/). Günün anması için ek kaynak [Amerika Rum Ortodoks Başpiskoposluğu’nun litürji dizini](https://digitalchantstand.goarch.org/goa/dcs/). |
| Ermeni Apostolik | Türkiye Ermenileri Patrikliği ve ilgili İstanbul kilisesinin kamuya açık duyuruları. Genel litürjik tarihler için [Eçmiadzin kilise takvimi](https://www.armenianchurch.org/en/Liturgical-Calendar/). |
| Ermeni Katolik | [İstanbul Ermeni Katolik Arşeparşisi](https://armeniancatholic.org/temer/%D5%BA%D5%B8%D5%AC%D5%AB%D5%BD-%D5%A9%D5%B8%D6%82%D6%80%D6%84%D5%AB%D5%A1/) ve [Ermeni Katolik Patrikhanesi’nin duyuruları](https://armeniancatholic.org/). Litürjik takvim belgesinin yılını kontrol et. |
| Süryani | [İstanbul ve Ankara Süryani Kadim Metropolitliği](https://www.suryanikadim.org/takvim.php) ve ilgili cemaatin yerel duyuruları. |
| Latin Katolik | [Türkiye Katolik Ruhani Reisler Kurulu](https://www.katolik-kilisesi.org/) ve ilgili kilisenin duyuruları. [Sent Antuan’ın olağan ayin saatleri](https://www.sentantuan.com/ayin/ayin-saatleri/) bir İstanbul kaynağıdır. |
| Yahudi | [Türk Yahudi Toplumu’nun dinî bayramlar ve kutsal günler dizini](https://www.turkyahudileri.com/content-page.php?lang=tr&page=dini-bayramlar-ve-kutsal-gunler&category=), Hahambaşılık duyuruları ve ilgili sinagogun yayınları. İbrânî tarih dönüşümünü İstanbul’a göre çapraz kontrol et. |
| Sünni İslam | [Diyanet’in İstanbul takvimi](https://namazvakitleri.diyanet.gov.tr/tr-TR/9541/istanbul-icin-namaz-vakti) ve yerel müftülüklerin tarihli duyuruları. |
| Alevi-Bektaşi | [Cem Vakfı](https://www.cemvakfi.org/) ve ilgili cemevinin tarihli duyuruları. |
| Ezidi | Anadolu’daki toplulukların kamuya açık duyuruları ve [Ezidi İşleri Kuruluşu](https://jesiden.org/) gibi cemaat kaynakları. Takvim hesabı ve yerel kutlama duyurusunu ayrı ver. |
| Protestan | [Protestan Kiliseler Derneği’nin duyuruları](https://protestankiliseler.org/duyurular-ve-haberler/) ve ilgili kilise programı. |
| Bulgar Ortodoks | Yortular için [Bulgar Patrikhanesi’nin takvimi](https://bg-patriarshia.bg/calendar), İstanbul ayini için ilgili kilisenin duyurusu. |

## Kaynak ve onay
- Kamuya açık her olgusal bilgi için gerçekten okunmuş, doğrulanmış URL ve tutarlı sayı numarası: `<a class="src" href="https://...">Kurum<span class="n">[N]</span></a>`. Sayı genelinde numaralar tek sıra; aynı kaynak aynı numara. Kaynak uydurma; doğrulanamadığını yaz. Tahmin/plan/öneri ile gerçekleşmiş olayı ayır.
- Yalnızca bağlı TKTC/Cemiyet, Barış HP ve Hasan Barış Partal Gmail hesaplarından gelen mesleki haber adaylarını değerlendir. Kullanıcıya özel olarak gönderen kurum, tarih, konu ve önerilen bilgi özeti sun; her yeni e-posta haberi için açık onay iste. Onaysız bilgi, alıntı veya ek yayımlama. Diğer kamusal içerikle görevi zamanında tamamla.
- Açıkça onaylanmış e-posta kaynakları kamuya açık bağlantı varsa o bağlantıyla, yoksa kurum, duyuru/belge niteliği ve tarihiyle kaynak gösterilir; `<span class="src">Kurum, tarih ve duyuru<span class="n">[N]</span></span>`. Özel adres, mesaj bağlantısı, erişim bilgisi, gizli yazışma veya belge paylaşma. İletiyi değiştirme, gönderme veya silme.
- **Kaynak hafızası:** Her araştırmada gerçekten açıp okuduğun kamuya açık kaynakların tamamını (sayıda kullanılmayanlar dahil) erişim tarihi, özgün başlık, URL, konu etiketleri ve kendi kısa doğrulama notunla kaydet. Şema: `docs/kaynaklar/YYYY-MM-DD.json`: `{"tarih":"YYYY-MM-DD","kaynaklar":[{"url":"https://...","baslik":"...","erisim_tarihi":"YYYY-MM-DD","gorunurluk":"kamu","konular":["..."],"not":"Kısa özgün doğrulama notu"}]}`; `docs/kaynaklar/liste.json` içindeki `dosyalar` dizisine dosya adını ekle. Ham dış sayfa metni, lisanslı tam metin, özel e-posta/ek ve kimlik bilgisi ekleme. Erişilemeyen kaynağa okundu deme; arama kaydında bilgi uydurma. Böylece zaman kapsamı genişler.
- Önceden onaylanmış haber adaylarını yeni formatın ilgili günlerine dağıt; daha önce yayımlanan içeriği tekrar etme ve gelişmeleri güncelle. Kurum içi/gizli bilgilerin yayımlanmaya uygunluğunu ayrıca gözet.

## Yayın
1. Yeni sayı `docs/yevmiye/YYYY-MM-DD.html` ve doğrulanmış tarihli `docs/audio/` MP3/manifest dosyaları; listeye en başta `{"tarih":"YYYY-MM-DD","baslik":"D Ay YYYY, Gün","dosya":"yevmiye/YYYY-MM-DD.html","birlesik":true}` ekle. Önceki kayıtları ve `taslak:false` değerini koru.
2. HTML etiket dengesi, bölüm kimlikleri, numaralı kaynaklar, tarih, tüm liste bağlantıları ve benzersiz kayıtları denetle. Statik sunucuda masaüstü ve mobilde yeni sayı, Gündem/Nostaljik/tema ve arşiv bağlantılarını test et; JS hatası olmamalı.
3. `gorevler/YAYIN.md` usulüyle yalnızca ilgili dosyaları tek commit ve normal push ile yayımla. Aynı commit’e o araştırmanın kamuya açık kaynak notu ve kaynak listesini, ayrıca aşağıdaki doğrulanmış Mobil paketini ekle. Önce JSON şemasını ve gizlilik kurallarını denetle. Eski arşiv, haftalık listeler, CNAME ve tasarım dosyaları değiştirilmez.
4. Türkçe kısa bildirim: tarih, ana başlıklar, kaynak belirsizlikleri, varsa onay bekleyen e-posta haberleri, canlı adres. Yayın doğrulanmadıysa yayımlandı deme.


## Yeni görsellerin rengi · 27 Aralık 2026

- 27 Aralık sayısından başlayarak web, Nostalji, Mobil ve paylaşım için yeni editoryal görselleri siyah-beyaz sun. Özgün arşiv belgeleri, gazete kupürleri, sayfaları ve serlevha kesitleri kendi renk ve görünümleriyle kalır. Arşiv fotoğrafı bu istisnaya girmez. Kaynak ve lisansı koru, gerektiğinde renk dönüşümüne izin veren bir görsel seç.
- Sayının HTML’inde görseli `figure` içinde kullan. Yalnız özgün arşiv belgesinin `figure` etiketine `data-gorsel-turu="arsiv-belgesi"` ekle. Görsel `news-photos.js` üzerinden ekleniyorsa arşiv belgesi girdisinde `kind: "archive-document"` kullan. Web görünümü siyah-beyaz sunumu künyede gösterir.
- Mobil üretici girdisinde yalnız bu belgelere `photos.*.kind: "archive-document"` ver. Görsel türü girilmezse üretici siyah-beyaz sunar. İndirilen PNG’de fotoğraf alanını, belge renklerini ve kaynak künyesini denetle. Daha önce yayımlanan dosyaları yeniden üretme.

## Gazete ön sayfası · 27 Aralık 2026

- Site, son sayının üst tanıtım bandını ve Kısa haber dizinini otomatik oluşturur. Aynı tarihli Mobil listesinde ilgili haberin özeti bulunuyorsa onu kullanır. Mobil liste gecikirse onaylı günlük HTML’deki başlık ve özetle devam eder. Gazete Arşivi tanıtımı yayımdaki arşivden gelir. Günlük HTML’e ikinci bir liste yazma.
- Canlı kontrolde üst bandın ve kısa dizinin o sayının gerçek hedeflerine ulaştığını, geniş ekranda ana manşetin fotoğrafına alan açıldığını ve telefonda yatay taşma olmadığını denetle.

## Günlük Gazete Arşivi seçkisi

- Her sayının tarihine ayrıca [Gazete Arşivi seçkisi](gazete-arsivi.md) hazırla. Aynı yayın işleminde tarihli seçkiyi, izinli kupürleri, arşiv dizinini ve gerçekten okuduğun açık kaynak notlarını ekle. Sayı zaten varsa eksik seçkiyi o tarihe ekleyebilirsin. Ana sayfanın altındaki sıra, tarihli seçki ve özgün nüsha bağlantılarını iki adreste denetle.
- Günlük sayı kabuğundaki bölüm düğmesinde, dinleme seçicisinde ve İçindekiler’de tema bölümü **KONU** adıyla görünür. Gelecek sayılarda `#gunun-temasi` bölüm etiketini `KONU` yaz. Bölümün kimliği arşiv bağlantıları için korunur.

## Beş görselli Mobil paketi

- Günlük sayı için 1080 × 1350 boyutunda **toplam beş** PNG üret ve aynı beş kartı tarihli Mobil galeri ile paylaşım sayfasında kullan. Sıra sabittir: **İlk Yaprak**, **Rehberliğin Gündemi**, **Manşet ve Saha**, **Nostalji**, **Eski Gazete Arşivi**. Ayrıntıları her haberin kendi bağlantısı üzerinden aç.
- İlk Yaprak’ta tarih, takvimler, gökyüzü ve giriş bulunur. Rehberliğin Gündemi en çok üç kısa meslek haberini, Manşet ve Saha ana haber ile pratik saha notlarını taşır. Nostalji günün tarih yazısını bir fotoğraf veya özgün belgeyle özetler. Eski Gazete Arşivi, aynı tarihli seçkinin öne çıkan kupürlerini tek kartta birleştirir. Gazetenin basım tarihi ile seçki tarihini ayır.
- Yalnız doğrulanmış içeriği ve kullanım hakkı teyit edilmiş fotoğraf veya belgeyi kullan. Özgün arşiv belgelerinin rengi korunur, fotoğraflar siyah-beyazdır. Görsellerde tarih ve yevmiye.org adresi bulunur. Kiremit–krem şablonda manşetler Atlas Manşet, ara başlıklar EB Garamond, açıklama ve künyeler Source Sans 3, özgün logo Maarif ile gösterilir. Fotoğrafın arşiv niteliğini, üreticiyi ve lisansı belirt.
- `araclar/mobil/README.md` biçimini izle. `araclar/mobil/render.cjs` için `format: "daily-summary"` girdisini kullan. `docs/mobil/YYYY-MM-DD/paylasim/` altında `01-ilk-yaprak.png`, `02-rehberligin-gundemi.png`, `03-manset-ve-saha.png`, `04-nostalji.png`, `05-eski-gazete-arsivi.png` ve `paylasim-metinleri.txt` bulunur. Metin dosyası doğrudan haber, seçki, görsel kaynağı ve lisans bağlantılarını taşır.
- Tarihli `kartlar.json` dosyasında `format: "daily-summary"` ile aynı beş görseli sırala. İlk Yaprak tam sayıya, Nostalji ilgili yazıya, son kart aynı tarihli Gazete Arşivi seçkisine gider. Gündem ve Manşet kartlarında içindeki haberlerden her biri için `links` alanında doğrudan sayı hedefi, arşiv kartında her kupür için doğrudan seçki hedefi bulunur. Mevcut haber kimliklerini koru. Yeni sayıda bağlantı hedeflerini sesli nüshanın HTML özeti alınmadan önce koy.
- `python3 araclar/mobil-arsiv.py` ile tarihli galeri, `paylasim.html`, Mobil son sayı sayfası ve arşiv dizinini üret. İki canlı adreste beş görseli, bütün haber/kupür ve indirme bağlantılarını telefon ve masaüstünde denetle. Önceden yayımlanan tarihli paketler ve eski doğrudan dosya adresleri korunur.
- Günlük paketi olağan 16.43 hazırlığında aynı dağıtıma ekle. Doğrulanabilir içerik veya görsel eksikse yazılı sayıyı geciktirme ve eksik özeti bildir. Doğrulanmış kamusal paket Mobil’de ayrıca onaya sunulmaz. Özel bilgi ve e-posta kaynakları mevcut onay usulüne tabidir. Sosyal ağ gönderisi paylaşma.

## 24 Aralık 2026 — Güncel yayın ve devir standardı

Bu bölüm 24 Aralık'ta Barış ile şekillenen geçerli kararların birleşik kaydıdır; eski biçim, yerleşim ve Nostalji uzunluğu kurallarına göre önceliklidir. Yayının bağımsız, Türkçe, kaynaklı meslek yayını olması; kişisel/gizli içerik ve e-posta haberlerine ilişkin onay sınırları; tek günlük sayı, arşiv ve iki adresin korunması değişmez.

### Kimlik ve görünüm
- Yayının adı Rehber Gündemi YEVMİYE, hazırlayan **Lala** (eski Lâlâ yazımı yeni yayında kullanılmaz). Açıklama: “Profesyonel rehberler için Türkiye’de ve dünyada rehberlikteki gelişmeleri kapsayan İstanbul merkezli, kaynaklı, yapay zekâ aracı Lala tarafından hazırlanan mesleki yayın”.
- Özgün logo; i harfi kiremit, renk ailesi kiremit–krem; çağdaş klasik gazete dili, kompakt kutular (içeriği eksiltmeden, kısa kart gereksiz uzamasın). Tepede barispartal.com, Instagram ve YouTube için @barisinsesiradyosu bağlantıları; ayrı radyo rozeti kaldırılmıştır. Lala’ya Sor ile mikrofon simgeli **Lala’dan Dinle** aynı satırda.
- Açılış sırası kesin: Takvim/tarih yaprağı → gün doğumu ve batımı, gündüz bilgisi, Ay ve meteorlar → **İçindekiler** → **İnanç Takvimi** → Denizden, Havadan / Bugünün Sahası → GÜNDEM → NOSTALJİ → Günün Teması → Ziyaretçilerle Sohbet → Kaynaklar. Hicrî ve İbrânî tarihler görünür, satır içi kaynak bağlantıları gösterilmez; doğrulama kaynakları numaralı listede ve kaynak hafızasında kalır. Gün doğumu ve batımı Gündüz kutusundadır. Ana sayfada Gündüz, Ay ve Meteorlar masaüstünde eşit genişlikte üç sütunda yan yana görünür. Kutuların üst ve alt kenarları hizalanır, satırın yüksekliği en uzun kutunun içeriğine göre oluşur. Telefonda üç kutu aynı sırayla ve yan kenarları hizalı biçimde alt alta yerleşir. Metinler ve kaynak bağlantıları eksiksiz görünür. Bu bölümün adı “Takvim”dir. İçindekiler tek, tıklanabilir ve kompakt.
- Site içi gerçek, lisanslı fotoğraflar sağda yaklaşık 1/3; ana görsel en fazla %40 ve mobilde gerektiğinde tam genişlik. Normal hedef 4:3, ana görsel 16:9; tarihî belge/portre anlam kaybettirecek biçimde kırpılmaz. İnce nötr çerçeve, okunur küçük altyazı, sanatçı/kurum, kaynak ve lisans. Yapay tarihî fotoğraf kullanma. Görsel yoksa simge; yayın gecikmesin.
- Sosyal medya: ilk yaprak girişten ilk manşete kadar; her manşet ayrı 1080×1350 görsel, gerçek fotoğraf, ortak logo/renk/başlık düzeni ve kısa merak uyandıran, siteye yönlendiren metin; kaynak küçük fakat okunabilir. Yayına alma sosyal medya gönderisi anlamına gelmez. Ziyaretçiye ulaşacak tam haber/bölüm bağlantısını doğrula.

### Hikâye ve araştırma
- Esas hikâyedir, yıldönümü yalnızca başlangıç noktasıdır. Rehberin bir mekânda ziyaretçisine anlatabileceği, başlık, tur konusu, bağımsız yazı ya da makale olabilecek malzemeyi ara. Kitap, makale, tez, eski gazete, mektup, arşiv fişi, hatırat ve kurum koleksiyonlarından somut ayrıntılar bul; bağlam içinde olgu, olay, mekân, insan ve 5N1K. Kaynağın kendisini, mümkünse sayfayı göster; gerçek alıntı, yorum ve çıkarım ayrımı; AI derlemeleri kaynak değildir. Tarihi günle örtüşmeyen iyi hikâyeyi eleme. Rehbere konuşma, tartışma veya yerinde gözlem konusu sun.
- Nostalji ana tarih anlatısı yaklaşık 350–500 kelime, konuya göre değişebilir; ikincil tarih hikâyeleri daha kısa fakat doyurucu. Aynı gün veya yakın tarihlerde farklı yıllara ait anlamlı kesişimleri ara; bilinçli anma ile rastlantıyı ayır. Örnek: 24 Aralık 1867 Tevfik Fikret’in doğumu ve 24 Aralık 1961 mezar nakli; ertesi günkü Cumhuriyet ve İBB müze kaydı teyit eder; TDV’de 1962 farkı belirtilir. 24 Aralık 562’deki Ayasofya yeniden açılışı ve 558 çöküşü diğer örnek. Uygunsa “Aynı gün, başka yıl” vurgusu. Yaklaşan günleri önceden tara. Tarihler üzerinden ilişki uydurma.
- Uzun yazılar ve kaynaklar eksiksiz kalır. Ana Nostalji 240+ kelimelik çok paragraflıysa site doğal paragraf sınırından yaklaşık yarısını gösterir; ikinci yarı **Devamını oku**, açıldığında **Daha az göster**. Âşiyan örneğinde olduğu gibi diğer uzun tarih kartlarında aynı düzen, kısa kartlarda gereksiz düğme yok. Ana gövde, arşiv başlığı ve İçindekiler çalışır; görsel ve bağlantı kaybı olmaz.
- Doğada seyredilebilir göç, gök, mevsim olayları ve kültürel/inanç festivalleri dahil dünya çapında karşılaştırmalar; yerel gelenekleri kendi adlarıyla, tarih kesişimlerini kaynaklarla ver. İnanç ve mevsim araştırması ayrı katalogda korunur.

### Sesli nüsha ve üretim
- Girişte örnek kayıtta okunan değişken bilgiler, Denizden Havadan, Mesleğin Gündemi ve Nostalji sesli kapsamdır; diğer yazılar yazılı kalır. Sesli metin yazının ayrı, doğal konuşma Türkçesine uyarlanmış karşılığıdır; fiil zamanı anlamına göre, virgül kısa es, nokta uzun es; vurgu sonrası gereksiz durma yok, hafif uptalk yalnız devam duygusunda, kritik yerde sesi kısma, tarih ve rakamlar soru gibi duyulmasın.
- 21 Aralık'ta beğenilen 1,20× hız (perde korunarak) referanstır. Ham kullanıcı kaydı, beğenilen örnek ve ayarlar ayrı korunur; hazır ses kendi kendine değiştirilmez. Kişisel sesin kamuya açılması ayrıca yetki gerektirir. Kullanılan anlatıcıyı doğru tanımla. Ses üretimi mümkün değilse yazılı sayı gecikmez; önceki ses yeni genişletilmiş metni içermiyorsa farkı görünür biçimde belirt.
- Tek günlük hazırlık 16.43, İstanbul saati; hedef 19.00'a kadar ertesi günün sayısı. Ana yayın https://yevmiye.org/; eski https://yevmiye.barispartal.com/ da aynı içerikle korunur. Ana yayın ve günlük görev, her çalıştırmada bu standardı okur. Mevcut içerik, arşiv, ses ve kaynak geçmişi korunur; kaynak hafızasına doğrulanmış erişim notları eklenir. Onaylı düzeltmede iki canlı adresi ve yeni görünümü doğrula.

## Öğrenim arşivi

- Rehberlik kurslarını, uygulamalı eğitim gezilerini, uzmanlaşma eğitimlerini, mesleki seminerleri ve eğitici eğitimi haberlerini birinci derece mesleki içerik olarak değerlendir. İlgili kamusal haber yayımlandığında `araclar/ogrenim.json` kataloğuna sayının tarihi, haberin sayfa içi bağlantısı, kısa özeti, türü ve gerçekleşme durumuyla ekle. İlan edilen takvimi, açık kayıt durumunu ve doğrulanmış gerçekleşmeyi ayır.
- Tarihî meslek eğitimlerini aynı sayfanın Mesleğin hafızası bölümüne özgün nüsha tarihi ve yayımdaki Gazete Arşivi bağlantısıyla ekle. Varsa sayıda kullanılan izinli görseli kaynak ve lisans künyesiyle kullan. Bir bağlantıyı iki kez ekleme.
- `python3 araclar/ogrenim.py` ile `docs/ogrenim/index.html` sayfasını üret. Yalnız yeni veya güncellenen Öğrenim kaydı varsa katalog ve sayfayı normal günlük commit’e ekle, iki canlı adreste başlık bağlantılarını kontrol et.

## Ana sayfadaki hafta düzeni

- Ana sayfadaki Bu hafta görünümü, 14 Kasım 2026’dan itibaren yayın kayıtlarını pazartesi–pazar gruplarına ayırır. 14–15 Kasım ilk haftadır. En yeni günlük sayı ve aynı haftanın önceki günleri en yeniden eskiye gösterilir. Bu haftanın tamamı, Geçen hafta ve hafta seçici, günlük sayıların yanı sıra o dönemde yayımlanmış ayrı Gündem ve Nostaljik sayılarını açar.
- Haftalar mevcut yayın listelerinden hesaplanır. Günlük sayı dışında ayrı bir haftalık nüsha, yeni ses dosyası ya da ikinci bir yayın işi üretme.
- Gerektiğinde sahada önemini koruyan yayımlanmış haberleri `docs/yevmiye/takipte.json` içinde haberin özgün bağlantısı ve görünür kalacağı son tarihle işle. Duyuru kapanmış veya bilgi güncellenmişse kartı tarihinden önce gözden geçir. Uygun gündem yoksa Takipte kartı eklemek gerekmez.
