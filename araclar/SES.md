# YEVMİYE — sentetik erkek anlatıcı

Günlük sayıdan hazırlanan kamusal, Türkçe MP3 kayıtları.
**Ses gerçek bir kişiye ait değildir.** Model: [Pocket TTS Turkish](https://huggingface.co/wite-tech/pocket-tts-turkish) (Wite-tech, Kyutai Pocket TTS temelli); CC BY 4.0. Kullanılan sentetik hazır ses: `male_1` (model kartına göre tok, sakin anlatıcı). Ses dosyası kaynak metin, sentez ve bölüm arası duraklamalardan üretilir. Haricî API veya kişisel ses örneği kullanılmaz.

## Yerel/otomasyon hazırlığı
Model ve Python ortamı kaynak depoya **yüklenmez**. İlk kurulum (sadece eksikse):

```bash
python -m venv /workspace/yevmiye-tts/.venv
/workspace/yevmiye-tts/.venv/bin/python -m pip install --index-url https://download.pytorch.org/whl/cpu 'torch>=2.5,<2.10'
/workspace/yevmiye-tts/.venv/bin/python -m pip install 'pocket-tts-turkish==0.1.0' beautifulsoup4
```

`ffmpeg` ve `ffprobe` gerekir. Model ilk üretimde kamuya açık Hugging Face modelinden alınır; `HF_HOME=/workspace/yevmiye-tts/hf-cache` tekrar indirmeyi önler. Ses üretimi yerel CPU'dur.

## Günlük üretim
Onaylı HTML tamamlandıktan sonra, hedef tarihi kullan:

```bash
cd /workspace/yevmiye-repo
HF_HOME=/workspace/yevmiye-tts/hf-cache OMP_NUM_THREADS=3 MKL_NUM_THREADS=3 \
 /workspace/yevmiye-tts/.venv/bin/python araclar/yevmiye-ses.py \
 docs/yevmiye/YYYY-MM-DD.html --output docs/audio
```

`docs/audio/YYYY-MM-DD.json` (tarih, ses, kaynak HTML hash'i, lisans ve bölüm dosyaları) ile numaralı MP3'ler oluşturulur. Manifest yalnız tüm sesler başarıyla üretildikten sonra yazılır. Rûmî/Hicrî/İbrânî takvim yaprağı, içindekiler, sabit künye ve kaynak bağlantıları okunmaz; Miladî tarih bir kez ve günün içerikleri okunur. Eski sayılar/MP3 arşivi korunur. Kayıtlar HTML değiştiğinde yeniden üretilir; ses dosyası veya kaynak eşleşmiyorsa bu işleme ait yeni kayıtları yayımlama. Yayınlanmış HTML hazır olsa bile ses üretimi aksarsa sayıyı zamanında yayımla, sesin hazır olmadığını açıkça bildir; tarayıcı sesi yalnız yedek seçenektir.

Manifest içindeki dosyalar aynı sayının dosyaları olarak kontrol edilir (`ffprobe`, uzunluk, mono, içerik eşleşmesi), yeni yayımlanmış HTML ve liste ile birlikte normal commit edilir. Günlük otomatik yayın yalnızca yeni sayının kayıtlarını ve ilgili liste/kaynakları değiştirir.
