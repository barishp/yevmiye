#!/usr/bin/env python3
"""Render an approved public YEVMİYE issue as a Turkish synthetic narrator recording.
Requires Python, beautifulsoup4, numpy, pocket-tts-turkish, ffmpeg/ffprobe.
No external API is called for generation; the model is downloaded once.
Source: https://huggingface.co/wite-tech/pocket-tts-turkish (CC-BY-4.0).
"""
import argparse, hashlib, json, re, subprocess, tempfile, wave
from pathlib import Path
from html import unescape
from datetime import date

from bs4 import BeautifulSoup
import numpy as np

MODEL = "wite-tech/pocket-tts-turkish"
VOICE = "male_1"
VOICE_LABEL = "Yapay zekâ anlatıcısı · tok ve sakin erkek sesi"
ATTRIBUTION = {"model": MODEL, "model_url": "https://huggingface.co/wite-tech/pocket-tts-turkish",
               "license": "CC-BY-4.0", "license_url": "https://creativecommons.org/licenses/by/4.0/",
               "voice": VOICE, "synthetic": True}
MONTHS = "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split()
DAYS = "Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi Pazar".split()


def clean(el):
    node = BeautifulSoup(str(el), "html.parser")
    for x in node.select("svg,img,picture,script,style,nav,button,a.src,a.ref,.src,.n,.yv-credit,.birlesik-rozet,.yv-icindekiler,[aria-hidden='true']"):
        x.decompose()
    text = unescape(node.get_text(" ", strip=True))
    text = re.sub(r"\[\s*\d+\s*\]", "", text)
    text = re.sub(r"\bISO/TC\s*(\d+)\s+(?=teknik komite)", r"ISO \1 ", text, flags=re.IGNORECASE)
    text = re.sub(r"\bISO/TC\s*(\d+)", r"ISO teknik komitesi \1", text)
    text = re.sub(r"\bISO/AWI\s*", "ISO çalışma kalemi ", text)
    text = re.sub(r"\bISO/NP\s*", "ISO yeni proje önerisi ", text)
    # A date attached to an observance is not needed in the recording, but
    # the observance and its practical information are retained.
    text = re.sub(r"\b\d{1,2}\s+(?:Tevet|Tişri|Heşvan|Kislev|Şevat|Adar|Nisan|İyar|Sivan|Tamuz|Av|Elul)\s+(?:57\d{2}|58\d{2})\s*,?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\b\d{1,2}\s+(?:Muharrem|Safer|Rebiülevvel|Rebiülahir|Cemaziyelevvel|Cemaziyelahir|Recep|Şaban|Ramazan|Şevval|Zilkade|Zilhicce)\s+(?:14\d{2}|15\d{2})\s*,?\s*", "", text, flags=re.IGNORECASE)
    text = text.replace("YEVMİYE", "Yevmiye").replace(" km/sa", " kilometre/saat").replace(" °C", " derece")
    text = text.replace("°", " derece ").replace("′", " dakika ").replace("’", "'").replace("·", ", ")
    text = re.sub(r"\s*%\s*(\d+[,.]?\d*)", r" yüzde \1", text)
    text = re.sub(r"\bsa\s+(?=\d)", "saat ", text)
    text = re.sub(r"\bdk\b", "dakika", text)
    text = re.sub(r"[\u00a0\s]+", " ", text).strip()
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)
    return text + ("." if text and not re.search(r"[.!?…][\"')]*$", text) else "")


def blocks(node):
    if node.name in ("h2","h3","h4","h5","p","li"):
        children = [node]
    else:
        children = node.select("h2,h3,h4,h5,p,li")
    out = []
    for el in children:
        if el.select_one("h2,h3,h4,h5,p,li"): continue
        if el.find_parent(["nav","script","style"]): continue
        # Skip all navigation, badges, redundant credits and source-only paragraphs.
        if any(c in ("yv-credit","birlesik-rozet","yv-icindekiler","birlesik-etiket") for c in el.get("class",[])): continue
        t = clean(el)
        if t: out.append((t, el.name.startswith("h") or "birlesik-etiket" in el.get("class", [])))
    return out


def extract(path):
    soup = BeautifulSoup(path.read_text(), "html.parser")
    article = soup.select_one("article.yv[data-tarih]")
    assert article, "Günlük sayı HTML yapısı bulunamadı"
    dt = date.fromisoformat(article["data-tarih"])
    front = [(f"{dt.day} {MONTHS[dt.month-1]} {dt.year}, {DAYS[dt.weekday()]}.", True)]
    # Rûmî, Hicrî ve İbrânî takvim yaprağı ile sabit künye seslendirilmez.
    body = article.select_one(".yv-body"); assert body
    result = []
    def add(label,kind,items):
        items = [(t,h) for t,h in items if t.strip()]
        if items: result.append({"label":label,"kind":kind,"blocks":items})
    front_done = False
    field_title = None
    for node in body.find_all(recursive=False):
        classes = node.get("class", [])
        if node.name in ("header","nav") or "yv-credit" in classes or "yv-icindekiler" in classes: continue
        if "yv-intro" in classes or "yv-sky" in classes:
            if "yv-sky" in classes: front.append(("Takvim ve gökyüzü.",True))
            front.extend(blocks(node)); continue
        if not front_done: add("Takvim ve gökyüzü","saha",front);front_done=True
        if "yv-inanc" in classes: add("İnanç takvimi","saha",blocks(node))
        elif node.get("id") in ("gunun-gundemi","gunun-nostaljigi","gunun-temasi"):
            kind={"gunun-gundemi":"gundem","gunun-nostaljigi":"nostaljik","gunun-temasi":"tema"}[node["id"]]
            label={"gundem":"GÜNDEM","nostaljik":"NOSTALJİ","tema":"Günün teması"}[kind]
            add(label,kind,blocks(node))
        elif "yv-h" in classes: field_title=clean(node).rstrip(".")
        elif "yv-not" in classes: continue  # tekrar eden hesap/kaynak künyesi okunmaz
        elif "yv-items" in classes:
            for n, item in enumerate(node.find_all("section",recursive=False)):
                h=item.select_one("h4,h3")
                label=clean(h).rstrip(".") if h else field_title or "Saha"
                values=blocks(item)
                if n==0 and field_title: values=[(field_title+".",True)]+values
                add(label,"saha",values)
            field_title=None
        elif "yv-detay" in classes:
            h=node.select_one(".yv-h,h3,h4")
            add(clean(h).rstrip(".") if h else "Saha ayrıntıları","saha",blocks(node))
        else: add("YEVMİYE","saha",blocks(node))
    if not front_done: add("Takvim ve gökyüzü","saha",front)
    return dt.isoformat(),result


def speech_pieces(text, limit=180):
    # Do not split dates or decimal numbers at punctuation followed by a digit.
    sentences = re.split(r"(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ])", text)
    out = []
    for sentence in sentences:
        sentence=sentence.strip()
        while len(sentence)>limit:
            prefix=sentence[:limit+1]
            cut=max(prefix.rfind(", "),prefix.rfind("; "),prefix.rfind(": "))
            if cut>=limit//2: cut+=1
            else: cut=prefix.rfind(" ")
            if cut<1: cut=limit
            out.append(sentence[:cut].strip())
            sentence=sentence[cut:].strip()
        if sentence:out.append(sentence)
    return out


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("issue",type=Path)
    ap.add_argument("--output",type=Path,required=True)
    ap.add_argument("--dry-run",action="store_true")
    ap.add_argument("--force",action="store_true")
    ap.add_argument("--only",type=int,nargs="+",help="Rebuild selected chapter numbers; requires a verified complete existing manifest.")
    args=ap.parse_args()
    dt,chapters=extract(args.issue); sha=hashlib.sha256(args.issue.read_bytes()).hexdigest()
    if args.dry_run:
        for ch in chapters: print(ch["kind"],ch["label"],sum(len(x[0]) for x in ch["blocks"]))
        return
    out=args.output;out.mkdir(parents=True,exist_ok=True)
    manifest=out/f"{dt}.json"
    if manifest.exists() and not args.force and not args.only:
        old=json.loads(manifest.read_text())
        if old.get("source_sha256")==sha and all((out/Path(x["file"]).name).exists() for x in old["chapters"]):
            print("Mevcut kayıt güncel:",manifest);return
    old=None
    if args.only:
        old=json.loads(manifest.read_text())
        assert old.get("source_sha256")==sha and len(old["chapters"])==len(chapters)
        assert all(1<=n<=len(chapters) for n in args.only)
    from pocket_tts_turkish import TurkishTTS
    tts=TurkishTTS.from_pretrained()
    sr=int(tts.sample_rate)
    result=[]
    with tempfile.TemporaryDirectory(dir=out) as temp:
        stage=Path(temp)
        for no,ch in enumerate(chapters,1):
            if old and no not in args.only:
                entry=dict(old["chapters"][no-1]); assert entry["kind"]==ch["kind"] and (out/Path(entry["file"]).name).is_file()
                entry["label"]=ch["label"]; result.append(entry);continue
            parts=[]
            for text,heading in ch["blocks"]:
                # The model performs sentence and number normalization. Pauses between
                # short editorial chunks are intentionally longer at headings.
                pieces=speech_pieces(text)
                for idx,piece in enumerate(pieces):
                    audio=np.asarray(tts.generate(piece,voice=VOICE),dtype=np.float32).reshape(-1)
                    if not len(audio) or not np.isfinite(audio).all(): raise RuntimeError("Geçersiz ses")
                    parts.append(audio)
                    pause=(0.32 if heading else 0.18) if idx==len(pieces)-1 else 0.09
                    parts.append(np.zeros(int(sr*pause),dtype=np.float32))
            waveform=np.concatenate(parts)
            if len(waveform)<sr: raise RuntimeError(f"Çok kısa ses: {ch['label']}")
            wav=stage/f"{dt}-{no:02d}.wav";mp3=stage/f"{dt}-{no:02d}.mp3"
            with wave.open(str(wav),"wb") as w:
                w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(waveform,-1,1)*32767).astype("<i2").tobytes())
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-af","loudnorm=I=-19:TP=-2:LRA=8","-codec:a","libmp3lame","-b:a","48k",str(mp3)],check=True)
            duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(mp3)],text=True))
            if duration<1: raise RuntimeError("MP3 doğrulanamadı")
            result.append({"kind":ch["kind"],"label":ch["label"],"file":"audio/"+mp3.name,"duration_seconds":round(duration,2)})
            print(ch["label"],round(duration,1),"s",flush=True)
            wav.unlink()
        for entry in result:
            name=Path(entry["file"]).name
            if (stage/name).is_file():(stage/name).replace(out/name)
        data={"tarih":dt,"voice":VOICE_LABEL,"source_sha256":sha,"attribution":ATTRIBUTION,"chapters":result}
        note=stage/manifest.name;note.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n");note.replace(manifest)
    print("Ses kaydı:",manifest,"toplam saniye",round(sum(x["duration_seconds"] for x in result)))

if __name__=="__main__": main()
