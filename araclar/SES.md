# YEVMİYE sesli nüsha

2 Ocak 2027 kararıyla, yeni sayıların **Lala’dan Dinle** kaydı bağlı ElevenLabs hesabındaki **Barış** sesiyle hazırlanır. Oynatıcıdaki anlatıcı adı **Barış’ın Sesi**, ayarlardaki açıklama ise kaydın yapay ses olduğunu belirtir. Üretim modeli, Türkçe ve uzun metin destekleyen `eleven_multilingual_v2` modelidir. Sağlayıcı adı olmadan yapılacak yayın için kayıt üretildiği sırada geçerli [ElevenLabs yayın koşullarının](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform) buna izin verdiğini doğrula.

## Yeni günlük kayıt

1. Yayıma hazır Türkçe günlük HTML’yi tamamla. Açılış, İnanç Takvimi, Bugünün Sahası, Mesleğin Gündemi ve Nostalji’yi mevcut günlük kapsamla hazırla. Miladî tarih yalnız bir kez okunur. Ses metnini bölüm sırası, Türkçe telaffuz, tarih ve saatler yönünden gözden geçir. Atıfsız yayın hakkı belirsizse yazılı sayıyı olağan saatinde yayımla ve sesli nüshanın izin durumunu bildir.
2. Kullanıcı hesabına bağlı ElevenLabs araçlarından **kullanıcıya ait sesler** listesini aç. Adı **Barış** olan klonlanmış ve kullanıma hazır kayıtla aynı kimliği doğrula. Yalnız kamusal seslendirme metnini, bölüm bölüm bu kayıtla üret. Her bölümün tamamlanmış çıktı bağlantısını aynı çalıştırmanın sonucu üzerinden al.
3. Ağ veya üretim sorunu yaşandığında gönderilmiş işi kendi çalıştırma kimlikleriyle izle. Yazılı sayı olağan hedefte yayımlanır. Hazır olmayan sesli nüshayı yayın özetinde belirt.
4. Bölüm MP3’lerinin ve aynı bölümlerden birleşen tam MP3’ün oynatılabilirliğini, sürelerini ve manifestin Türkçe HTML özetiyle eşleşmesini kontrol et. Yeni sayı ile aynı normal commit’te gerekli `docs/audio/DATE.json`, bölüm MP3’leri ve `DATE-tum.mp3` dosyaları yayımlanır. İki canlı yayın adresinde anlatıcı adı, yapay ses açıklaması, bölüm geçişi ve tam MP3 doğrulanır.

## MP3 paketi

Var olan Python ortamını kullan. Yeni ortamda `beautifulsoup4` ve `numpy` paketleri ile `ffmpeg` ve `ffprobe` araçları gerekir. ElevenLabs bağlantısı, üretim isteğini yetkili hesapta çalıştırır.

```bash
ses_python=/workspace/yevmiye-tts/.venv/bin/python
sayi=YYYY-MM-DD
ses_calismasi="/workspace/scratch/yevmiye-ses-$sayi"
"$ses_python" araclar/elevenlabs-ses.py hazirla "docs/yevmiye/$sayi.html" --work "$ses_calismasi"
```

`plan.json` içindeki her parçanın `text_file` içeriğini bağlı ElevenLabs konuşma üretimi aracına aynı model ve doğrulanmış sesle ver. Aynı parça isteği için tamamlanmış sonucu bekle. Üretilen sesin başını ve sonunu kontrol et. Bir tamamlanmış MP3’ü plandaki `audio_file` adıyla yerel çalışma dizinine kaydet.

Yerel `verified.json` kaydında planın `source_sha256`, `model` ve `voice` değerleri ile her parça için `file` (MP3 adı), `text_sha256` (plan değeri), `sha256` (indirilen MP3’ün özeti) ve `generation_id` (o MP3’ün üretim kimliği) bulunur. Kayıtların sağlayıcı atfı olmadan yayımlanabildiği doğrulanınca `public_attribution` alanına `"not_required"` yaz. Paketleyici bu kayıtları ve MP3’leri denetler, 1,20× tempoda bölüm kayıtlarını ve tam MP3’ü hazırlar.

```bash
"$ses_python" araclar/elevenlabs-ses.py paketle "docs/yevmiye/$sayi.html" --work "$ses_calismasi" --output docs/audio
```

Plan, sağlayıcı, üretim kimlikleri, indirme bağlantıları ve doğrulama kaydı özel çalışma dizininde tutulur. Yayımlanan manifest **Barış’ın Sesi** anlatıcı adını, yapay ses bilgisini, kaynak HTML özetini ve MP3 yollarını taşır.

## Arşiv kayıtları

Daha önce yayımlanan sesli nüshalar kendi tarihlerinin anlatıcı ve kaynak künyeleriyle arşivde bulunur. Canora veya eski anlatıcılarla yapılmış bir arşiv kaydının bakımı gerektiğinde şu tarihî üretim notlarına başvur.

### Eski Canora kaydı

Günlük sayıdan hazırlanan kamusal, Türkçe MP3 kayıtları.
**Ses gerçek bir kişiye ait değildir.** 11 Aralık 2026 itibarıyla tercih edilen anlatıcı, [Canora Turkish](https://huggingface.co/empiriolabsai/canora-turkish) (EmpirioLabs, Kokoro-82M temelli; Apache 2.0) modeli içindeki hazır tasarlanmış `emre` sesidir. Model kartında sıcak, yetişkin, orta-kalın, sakin erkek sesi olarak tanımlanır. Tam hassasiyetli (FP32) ONNX modeli, Türkçe sayı/tarih/saat telaffuzu, noktalama, cümle öbekleri ve başlıklardan sonra belirgin doğal duraklamalar kullanılır. Model ayrı duygu/vurgu komutlarını desteklemez; tonlama noktalama ve okuma hızından şekillenir. İlk denemede Pocket TTS Turkish `male_1` (Wite-tech/Kyutai, CC BY 4.0) kullanılmıştır; varsa onun kayıtları kendi lisans bilgileriyle korunur.

#### Yerel hazırlık
Model ve Python ortamı kaynak depoya **yüklenmez**. Kurulu ortam varsa tekrar kurma. Yeni ortam gerektiğinde:

```bash
python -m venv /workspace/yevmiye-tts/.venv
/workspace/yevmiye-tts/.venv/bin/python -m pip install numpy beautifulsoup4 'onnxruntime==1.32.0'
/workspace/yevmiye-tts/.venv/bin/python araclar/canora-hazirla.py
```

`ffmpeg`, `ffprobe` ve Türkçe fonem üretimi için `espeak-ng` gerekir. Sistem fonem aracı yoksa ve Debian ortamında paket depoları erişilebiliyorsa, resmî paket yöneticisinden `espeak-ng`, `espeak-ng-data`, `libespeak-ng1`, `libpcaudio0`, `libsonic0` paketlerini **yerel** `apt-get download` ile indirip `dpkg-deb -x` ile `/workspace/yevmiye-tts/canora-local/bin` içine aç. Gerekirse `/workspace/yevmiye-tts/canora-local/espeak-ng` yerel çalıştırıcı dosyasında paket mimarisine uygun kütüphane yolunu ve data klasörünü belirt; mevcut çalıştırıcı varsa onu kullan. `espeak-ng -q --ipa -v tr 'Merhaba'` çıktısı alınmalı; başarısızsa sesi hazır ilan etme. Hazır ortamın yerel ONNX paketi `canora-local/python` altındaysa üretici onu da destekler. Model dosyaları sabit revizyon ve SHA256 ile doğrulanır; model indirme dışında haricî API veya kişisel ses örneği kullanılmaz.

#### Tarihî arşiv üretimi
Onaylı HTML tamamlandıktan sonra, hedef tarihi kullan:

```bash
cd /workspace/yevmiye-repo
OMP_NUM_THREADS=4 /workspace/yevmiye-tts/.venv/bin/python araclar/yevmiye-ses.py \
 docs/yevmiye/YYYY-MM-DD.html --output docs/audio
```

`docs/audio/YYYY-MM-DD.json` (tarih, ses, kaynak HTML hash'i, lisans, bölüm dosyaları ve `full_file`) ile numaralı MP3'ler ve `YYYY-MM-DD-tum.mp3` tek dosyalık kesintisiz kayıt oluşturulur. Manifest yalnız bütün MP3'ler doğrulandıktan sonra yazılır. Tam kayıt aynı bölüm kayıtlarından birleştirilir; okuyucu katmanından bağımsız olarak telefonda açılabilir. Rûmî/Hicrî/İbrânî takvim tarihleri, içindekiler, sabit künye ve kaynak bağlantıları okunmaz; Miladî tarih bir kez, günün değişken metni okunur. Eski sayılar/MP3 arşivi korunur. Kayıtlar HTML değiştiğinde yeniden üretilir; dosya veya kaynak eşleşmiyorsa bu işleme ait yeni kayıtları yayımlama. Yayınlanmış HTML hazır olsa bile ses üretimi aksarsa sayıyı zamanında yayımla, sesin hazır olmadığını açıkça bildir; site başka bir cihaz sesine kendiliğinden geçmez.

Manifestteki tüm dosyalar aynı sayının dosyaları olarak kontrol edilir (`ffprobe`, süre, mono, içerik eşleşmesi; tam kayıt süresi bölüm sürelerinin toplamıyla uyuşmalı), yeni yayımlanmış HTML ve liste ile birlikte normal commit edilir.

Site oynatıcısında sürümlü JS/CSS varlıkları kullanılır; oynatıcı değiştirilirse aktif dosya ve eski sayfa varlıkları uyumlu tutulur. Hazır erkek sesine alternatif cihaz sesi sadece eski arşivde, açıkça kullanıcı seçtiğinde uygulanabilir.
