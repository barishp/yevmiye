'use strict';
const get = id => document.getElementById(id);
if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
  get('ios').hidden = false;
}
get('share').hidden = false;
get('share').addEventListener('click', async () => {
  const link = location.origin + location.pathname;
  try {
    await navigator.clipboard.writeText(link);
    get('copyStatus').textContent = 'Bağlantı kopyalandı.';
  } catch {
    get('copyStatus').textContent = link;
  }
});

// APK bağlantısı JavaScript olmadan da çalışır. ZIP isteyenler için
// imzalı dosya kontrol edilir ve sıkıştırılmadan tek dosyalı arşive eklenir.
const hash = '34cdc1da6cb3e51302c384becc2496b0f940a2edc640d4491e9267efd5482fae';
const header = 'UEsDBBQAAAAAAAAAIVxZmgUpjvWkAo71pAIdAAAAQ2VtaXlldC1SZWhiZXJpbi1TZXNpLTEuMC5hcGs=';
const tail = 'UEsBAhQDFAAAAAAAAAAhXFmaBSmO9aQCjvWkAh0AAAAAAAAAAAAAAIABAAAAAENlbWl5ZXQtUmVoYmVyaW4tU2VzaS0xLjAuYXBrUEsFBgAAAAABAAEASwAAAMn1pAIAAA==';
const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const zip = get('getZip');
if (window.crypto?.subtle) zip.hidden = false;
zip.addEventListener('click', async () => {
  const save = get('save');
  if (!save.hidden) { save.click(); return; }
  zip.disabled = true;
  get('state').hidden = false;
  const note = get('note');
  note.textContent = 'ZIP hazırlanıyor. Lütfen sayfayı açık tutun.';
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), 180000);
  try {
    const response = await fetch(get('getApk').href, {signal: control.signal});
    if (!response.ok) throw new Error('HTTP');
    const apk = await response.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', apk);
    const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
    if (hex !== hash) throw new Error('SHA-256');
    const archive = new Blob([decode(header), apk, decode(tail)], {type:'application/zip'});
    save.href = URL.createObjectURL(archive);
    save.download = get('getApk').download.replace(/\.apk$/, '.zip');
    save.hidden = false;
    note.textContent = 'Dosya doğrulandı. İndirme başlamadıysa aşağıya dokunun.';
    save.click();
  } catch {
    note.textContent = 'ZIP hazırlanamadı. Bağlantınızı kontrol edin veya Chrome’da tekrar deneyin.';
  } finally {
    clearTimeout(timer);
    zip.disabled = false;
  }
});
