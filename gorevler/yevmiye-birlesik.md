# Tek günlük YEVMİYE — etkin otomatik yayın görevi

**Yürürlük:** 9 Aralık 2026 akşamı, 10 Aralık tarihli ilk birleşik sayı. İstanbul saatiyle her gün 16.43’te çalış; ertesi günün sayısını hazırla ve en geç 19.00’a kadar yayımlamayı hedefle. Tek yayın dosyası ve tek yayın işlemi; bağımsız salı Nostaljik ve cuma Gündem sayıları artık üretilmez. Eski sayılar arşivde kalır.

## Önce oku
- AGENTS.md, CLAUDE.md, Rehber_Gundemi_Yevmiye_Tam_Talimat.md, gorevler/YAYIN.md.
- `gorevler/yevmiye-gunluk.md`, `gorevler/nostaljik-sali.md`, `gorevler/gundem-cuma.md` eski biçim ve araştırma standartlarıdır; yalnız içerik ilkelerinden yararlan. Eski zamanlama ve ayrı yayın adımlarını uygulama.
- Güncel `main:docs/yevmiye/liste.json` ve son iki günlük sayıyı, gerekirse eski Gündem ve Nostaljik sayılarının izleme konularını oku. Hedef tarih zaten varsa dur, tekrar sayı üretme.

## Günlük iskelet
- Mevcut `<article class="yv yv-birlesik" data-tarih="YYYY-MM-DD">` yapısı, takvim yaprağı ve astronomik hesap/çapraz kontrol (Skyfield DE421 + PyEphem, Diyanet ve İbrânî takvim) korunur. Günlük sayıda `yv-credit` veya ayrı Lâlâ kredi satırı eklenmez; tarih şeridindeki yayın tanımı Lâlâ’yı belirtir.
- `yv-body` başında `<header class="birlesik-gun-baslik"><h2>GÜNCEL</h2><p>Günlük takvim ve saha rehberi</p></header>` safran bandı kullanılır.
- Her gün Anadolu coğrafyasında yaşayan veya tarihsel olarak var olan inanç geleneklerinin dinî bayram, kandil, yortu, kutsal gün, oruç, anma ve kutlamalarını araştır: İslam (Sünni, Alevi-Bektaşi gelenekleri dahil), Yahudilik, Rum Ortodoks, Ermeni Apostolik, Süryani, Katolik, Protestan ve diğer ilgili yerel inanç toplulukları (ör. Ezidilik). Kapsam bunlarla sınırlı değildir. Diyanet ve ilgili cemaat/kurumların takvimlerini, güvenilir kaynaklarla birlikte kontrol et; mezhep, yöre, takvim ve gün batımından başlayan tarihler arasındaki farklılıkları ayır. Günün doğrulanmış kutlamalarını ve ziyaretçilere/sahaya etkisini gökyüzü altında `section.yv-inanc`, `h3#inanc-baslik` ve her gelenek için `div.yv-inanc-gun > h4` yapısıyla göster; kaynak numarası ekle. Doğrulanamayanı kutlama olarak ilan etme, genel erişim notunu yaz; gün yoksa boş kutu oluşturma. Kişisel inançlara saygılı, kapsayıcı, tarafsız dil kullan.
- Saha başlığının hemen üstüne kabuk otomatik olarak gerçek sayı başlıklarından tıklanabilir **İçindekiler · Bu sayıda** dizinini üretir; el ile ikinci dizin ekleme. Haber kartlarının h3 ve saha/sohbet maddelerinin h4 başlıklarını koru. Arşiv de aynı başlıklardan otomatik olarak ayrı GÜNCEL, GÜNDEM ve NOSTALJİ dizinlerini üretir; günlük görev arşiv kabuğuna veya eski dosyalara dokunmaz.
- Giriş, gökyüzü, inanç takvimi (varsa) ve içindekilerden hemen sonra **Denizden, havadan — bugünün sahası** (yedi başlık, SVG ikonlar, kısa özet, ayrıntı ve tura etkisi). Hava, deniz, liman, ulaşım, müze ve etkinlik koşullarını yayın öncesi güncelle.
- Saha bölümünün ardından **GÜNDEM**: `<section class="birlesik-kose" id="gunun-gundemi" aria-labelledby="gundem-baslik">`. Bölüm içinde lacivert tam genişlikte `p.birlesik-etiket` metni “GÜNDEM”, `h2#gundem-baslik`, her haber için `div.birlesik-kart`, `span.birlesik-rozet` (konu), `h3` başlık, kısa kaynaklı metin ve rehbere etkisi. 2–4 güncel haber; yoksa açıkça belirt, uydurma.
- **NOSTALJİ**: `section.birlesik-kose#gunun-nostaljigi` içinde açık mavi tam genişlikte `p.birlesik-etiket` metni “NOSTALJİ”, `h2#nostaljik-baslik`, bir kısa tarih/kültür, meslek tarihi ya da mevsim yazısı; somut tarih, yer ve doğrulanmış kaynak. Eski haftalık Nostaljik başlıklarını (İstanbul tarihi, şehir hayatı, mevsim, gastronomi, araştırma dosyası) günlere dağıt; daha uzun dosyaları ardışık günlere böl; aynı konuyu gereksiz tekrarlama. Gündem’de de Türkiye, dünya, mevzuat, eğitim, dijital dönüşüm ve analiz başlıklarını hafta boyunca dengeli izle.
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

## Kaynak ve onay
- Kamuya açık her olgusal bilgi için gerçekten okunmuş, doğrulanmış URL ve tutarlı sayı numarası: `<a class="src" href="https://...">Kurum<span class="n">[N]</span></a>`. Sayı genelinde numaralar tek sıra; aynı kaynak aynı numara. Kaynak uydurma; doğrulanamadığını yaz. Tahmin/plan/öneri ile gerçekleşmiş olayı ayır.
- Yalnızca bağlı TKTC/Cemiyet, Barış HP ve Hasan Barış Partal Gmail hesaplarından gelen mesleki haber adaylarını değerlendir. Kullanıcıya özel olarak gönderen kurum, tarih, konu ve önerilen bilgi özeti sun; her yeni e-posta haberi için açık onay iste. Onaysız bilgi, alıntı veya ek yayımlama. Diğer kamusal içerikle görevi zamanında tamamla.
- Açıkça onaylanmış e-posta kaynakları kamuya açık bağlantı varsa o bağlantıyla, yoksa kurum, duyuru/belge niteliği ve tarihiyle kaynak gösterilir; `<span class="src">Kurum, tarih ve duyuru<span class="n">[N]</span></span>`. Özel adres, mesaj bağlantısı, erişim bilgisi, gizli yazışma veya belge paylaşma. İletiyi değiştirme, gönderme veya silme.
- **Kaynak hafızası:** Her araştırmada gerçekten açıp okuduğun kamuya açık kaynakların tamamını (sayıda kullanılmayanlar dahil) erişim tarihi, özgün başlık, URL, konu etiketleri ve kendi kısa doğrulama notunla kaydet. Şema: `docs/kaynaklar/YYYY-MM-DD.json`: `{"tarih":"YYYY-MM-DD","kaynaklar":[{"url":"https://...","baslik":"...","erisim_tarihi":"YYYY-MM-DD","gorunurluk":"kamu","konular":["..."],"not":"Kısa özgün doğrulama notu"}]}`; `docs/kaynaklar/liste.json` içindeki `dosyalar` dizisine dosya adını ekle. Ham dış sayfa metni, lisanslı tam metin, özel e-posta/ek ve kimlik bilgisi ekleme. Erişilemeyen kaynağa okundu deme; arama kaydında bilgi uydurma. Böylece zaman kapsamı genişler.
- Önceden onaylanmış haber adaylarını yeni formatın ilgili günlerine dağıt; daha önce yayımlanan içeriği tekrar etme ve gelişmeleri güncelle. Kurum içi/gizli bilgilerin yayımlanmaya uygunluğunu ayrıca gözet.

## Yayın
1. Yeni sayı `docs/yevmiye/YYYY-MM-DD.html` ve doğrulanmış tarihli `docs/audio/` MP3/manifest dosyaları; listeye en başta `{"tarih":"YYYY-MM-DD","baslik":"D Ay YYYY, Gün","dosya":"yevmiye/YYYY-MM-DD.html","birlesik":true}` ekle. Önceki kayıtları ve `taslak:false` değerini koru.
2. HTML etiket dengesi, bölüm kimlikleri, numaralı kaynaklar, tarih, tüm liste bağlantıları ve benzersiz kayıtları denetle. Statik sunucuda masaüstü ve mobilde yeni sayı, Gündem/Nostaljik/tema ve arşiv bağlantılarını test et; JS hatası olmamalı.
3. `gorevler/YAYIN.md` usulüyle yalnızca ilgili dosyaları tek commit ve normal push ile yayımla; GitHub Pages dağıtımını ve canlı dosya/listenin eşleşmesini doğrula. Aynı commit’e sadece o araştırmanın kamuya açık kaynak notu ve kaynak listesini ekle; önce JSON şemasını ve gizlilik kurallarını denetle. Eski arşiv, haftalık listeler, CNAME, tasarım dosyaları değiştirilmez.
4. Türkçe kısa bildirim: tarih, ana başlıklar, kaynak belirsizlikleri, varsa onay bekleyen e-posta haberleri, canlı adres. Yayın doğrulanmadıysa yayımlandı deme.
