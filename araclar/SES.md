# YEVMİYE — sentetik erkek anlatıcı

Günlük sayıdan hazırlanan kamusal, Türkçe MP3 kayıtları.
**Ses gerçek bir kişiye ait değildir.** 11 Aralık 2026 itibarıyla tercih edilen anlatıcı, [Canora Turkish](https://huggingface.co/empiriolabsai/canora-turkish) (EmpirioLabs, Kokoro-82M temelli; Apache 2.0) modeli içindeki hazır tasarlanmış `emre` sesidir. Model kartında sıcak, yetişkin, orta-kalın, sakin erkek sesi olarak tanımlanır. Tam hassasiyetli (FP32) ONNX modeli, Türkçe sayı/tarih/saat telaffuzu, noktalama, cümle öbekleri ve başlıklardan sonra belirgin doğal duraklamalar kullanılır. Model ayrı duygu/vurgu komutlarını desteklemez; tonlama noktalama ve okuma hızından şekillenir. İlk denemede Pocket TTS Turkish `male_1` (Wite-tech/Kyutai, CC BY 4.0) kullanılmıştır; varsa onun kayıtları kendi lisans bilgileriyle korunur.

## Yerel/otomasyon hazırlığı
Model ve Python ortamı kaynak depoya **yüklenmez**. Kurulu ortam varsa tekrar kurma. Yeni ortam gerektiğinde:

```bash
python -m venv /workspace/yevmiye-tts/.venv
/workspace/yevmiye-tts/.venv/bin/python -m pip install numpy beautifulsoup4 'onnxruntime==1.32.0'
/workspace/yevmiye-tts/.venv/bin/python araclar/canora-hazirla.py
```

`ffmpeg`, `ffprobe` ve Türkçe fonem üretimi için `espeak-ng` gerekir. Sistem fonem aracı yoksa ve Debian ortamında paket depoları erişilebiliyorsa, resmî paket yöneticisinden `espeak-ng`, `espeak-ng-data`, `libespeak-ng1`, `libpcaudio0`, `libsonic0` paketlerini **yerel** `apt-get download` ile indirip `dpkg-deb -x` ile `/workspace/yevmiye-tts/canora-local/bin` içine aç. Gerekirse `/workspace/yevmiye-tts/canora-local/espeak-ng` yerel çalıştırıcı dosyasında paket mimarisine uygun kütüphane yolunu ve data klasörünü belirt; mevcut çalıştırıcı varsa onu kullan. `espeak-ng -q --ipa -v tr 'Merhaba'` çıktısı alınmalı; başarısızsa sesi hazır ilan etme. Hazır ortamın yerel ONNX paketi `canora-local/python` altındaysa üretici onu da destekler. Model dosyaları sabit revizyon ve SHA256 ile doğrulanır; model indirme dışında haricî API veya kişisel ses örneği kullanılmaz.

## Günlük üretim
Onaylı HTML tamamlandıktan sonra, hedef tarihi kullan:

```bash
cd /workspace/yevmiye-repo
OMP_NUM_THREADS=4 /workspace/yevmiye-tts/.venv/bin/python araclar/yevmiye-ses.py \
 docs/yevmiye/YYYY-MM-DD.html --output docs/audio
```

`docs/audio/YYYY-MM-DD.json` (tarih, ses, kaynak HTML hash'i, lisans, bölüm dosyaları ve `full_file`) ile numaralı MP3'ler ve `YYYY-MM-DD-tum.mp3` tek dosyalık kesintisiz kayıt oluşturulur. Manifest yalnız bütün MP3'ler doğrulandıktan sonra yazılır. Tam kayıt aynı bölüm kayıtlarından birleştirilir; okuyucu katmanından bağımsız olarak telefonda açılabilir. Rûmî/Hicrî/İbrânî takvim tarihleri, içindekiler, sabit künye ve kaynak bağlantıları okunmaz; Miladî tarih bir kez, günün değişken metni okunur. Eski sayılar/MP3 arşivi korunur. Kayıtlar HTML değiştiğinde yeniden üretilir; dosya veya kaynak eşleşmiyorsa bu işleme ait yeni kayıtları yayımlama. Yayınlanmış HTML hazır olsa bile ses üretimi aksarsa sayıyı zamanında yayımla, sesin hazır olmadığını açıkça bildir; site başka bir cihaz sesine kendiliğinden geçmez.

Manifestteki tüm dosyalar aynı sayının dosyaları olarak kontrol edilir (`ffprobe`, süre, mono, içerik eşleşmesi; tam kayıt süresi bölüm sürelerinin toplamıyla uyuşmalı), yeni yayımlanmış HTML ve liste ile birlikte normal commit edilir. Günlük otomatik yayın yalnızca yeni sayının kayıtlarını ve ilgili liste/kaynakları değiştirir.

Site oynatıcısında sürümlü JS/CSS varlıkları kullanılır; oynatıcı değiştirilirse aktif dosya ve eski sayfa varlıkları uyumlu tutulur. Hazır erkek sesine alternatif cihaz sesi sadece eski arşivde, açıkça kullanıcı seçtiğinde uygulanabilir.
