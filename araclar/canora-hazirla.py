#!/usr/bin/env python3
"""Download precisely the public Canora Turkish FP32 model used by YEVMİYE.
Only approved, published text is synthesized later; no requests carry issue text.
"""
import hashlib, os, pathlib, tempfile, urllib.request

BASE=pathlib.Path(os.environ.get("YEVMIYE_CANORA_DIR","/workspace/yevmiye-tts/canora-local"))/"model"
REV="26d21703451b577bd6f63a2e5f6895122dd59263"
URL=f"https://huggingface.co/empiriolabsai/canora-turkish/resolve/{REV}/"
FILES={
 "onnx/model.onnx":("model.onnx","90d43795535e18b0177292735afa1f95f64485b320381eb2da00c88248dc5cc5"),
 "voices/emre.bin":("emre.bin","fa4d65a0beaacbd1a9d92a72b1c75911fbb6fe68d168e51b63f0256e30761b58"),
 "config.json":("config.json","e4da95d48ae0f937adeda8dd99a804941913327e6d7607a7a15de11abb69a120"),
 "g2p_tr.py":("g2p_tr.py","90eeb572d0e9557c8d8a830dc2128ea5c9f77c0ac389679ec773100ecdc13a61"),
 "LICENSE":("LICENSE","cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30"),
 "NOTICE":("NOTICE","9ea8a9db4c5481d79bddc37aae8546c26813c16edfef55925ef3daac744adb82"),
}
def sha(p):
 with p.open("rb") as f: return hashlib.file_digest(f,"sha256").hexdigest()
BASE.mkdir(parents=True, exist_ok=True)
for remote,(local,expected) in FILES.items():
 target=BASE/local
 if target.exists() and sha(target)==expected:
  print(local,"doğrulandı");continue
 with tempfile.TemporaryDirectory(dir=BASE) as td:
  tmp=pathlib.Path(td)/local;h=hashlib.sha256()
  with urllib.request.urlopen(URL+remote,timeout=90) as r,tmp.open("wb") as f:
   while chunk:=r.read(1024*1024):h.update(chunk);f.write(chunk)
  if h.hexdigest()!=expected:raise RuntimeError("Dosya özeti eşleşmedi: "+local)
  tmp.replace(target);print(local,"indirildi ve doğrulandı")
