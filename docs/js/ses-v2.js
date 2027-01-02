/* Lâlâ'nın sesli Yevmiye okuyucusu. Öncelik onaylı, kayıtlı erkek anlatıcıdır. */
(function () {
  "use strict";

  function init() {
    var panel = document.getElementById("sesli-dinle");
    var start = document.getElementById("ses-baslat");
    var pause = document.getElementById("ses-duraklat");
    var stop = document.getElementById("ses-durdur");
    var prev = document.getElementById("ses-onceki");
    var next = document.getElementById("ses-sonraki");
    var speed = document.getElementById("ses-hiz");
    var selection = document.getElementById("ses-secim");
    var status = document.getElementById("ses-durum");
    var progress = document.getElementById("ses-ilerleme");
    var voiceSelect = document.getElementById("ses-voice");
    var attribution = document.getElementById("ses-kayit-attribution");
    var mp3Link = document.getElementById("ses-mp3-link");
    var box = document.getElementById("yv-box");
    var issueSection = document.getElementById("yevmiye");
    if (!panel || !start || !pause || !stop || !prev || !next || !speed || !selection || !status || !box) return;

    var synth = window.speechSynthesis;
    var supported = !!(synth && typeof window.SpeechSynthesisUtterance === "function");
    var audioSupported = typeof window.Audio === "function";
    var recording = null, recordingLoading = false, checkedArticle = null, manifestRun = 0, manifestController = null;
    var recordedMode = false, activeAudio = null, activeAudioChapter = -1;
    var state = "idle";
    var chapters = [], chapterIndex = 0, chunkIndex = 0, offset = 0;
    var generation = 0, activeUtterance = null, readingArticle = null, voices = [];

    function setStatus(message) {
      if (status.textContent !== message) status.textContent = message;
    }

    function currentArticle() {
      if (issueSection && issueSection.hidden) return null;
      var article = box.querySelector("article.yv[data-tarih]");
      var hash = /^#yevmiye-(\d{4}-\d{2}-\d{2})/.exec(window.location.hash);
      // Yeni bir sayıya geçişte eski DOM okunmasın.
      if (hash && article && article.getAttribute("data-tarih") !== hash[1]) return null;
      return article;
    }

    function isOlderIssue() {
      return !!(issueSection && issueSection.classList.contains("yv-eski") &&
        currentArticle()?.lang !== "en" &&
        /^#yevmiye-\d{4}-\d{2}-\d{2}/.test(window.location.hash));
    }

    // Yayımlanmış anlatıcıların kaynak/lisans kimliği sabit bir izin listesinden
    // doğrulanır; manifestin keyfi adresleri sayfaya eklenmez.
    var knownNarrators = {
      "wite-tech/pocket-tts-turkish": {
        label: "Pocket TTS Turkish (Wite-tech / Kyutai)", model_url: "https://huggingface.co/wite-tech/pocket-tts-turkish",
        license: "CC-BY-4.0", license_url: "https://creativecommons.org/licenses/by/4.0/", voice: "male_1"
      },
      "empiriolabsai/canora-turkish": {
        label: "Canora Turkish · Emre (EmpirioLabs AI)", model_url: "https://huggingface.co/empiriolabsai/canora-turkish",
        license: "Apache-2.0", license_url: "https://www.apache.org/licenses/LICENSE-2.0", voice: "emre"
      },
      "coqui/XTTS-v2": {
        label: "Coqui XTTS-v2", model_url: "https://huggingface.co/coqui/XTTS-v2",
        license: "Coqui Public Model License 1.0.0", license_url: "https://huggingface.co/coqui/XTTS-v2/blob/v2.0.2/LICENSE.txt",
        voice: "baris-referansli", record_label: "Barış Partal · doğal ve yapay ses",
        introduction: "Barış Partal’ın sesi esas alındı; kayıtta yapay ses kullanılmıştır: "
      },
      "elevenlabs/eleven_multilingual_v2": {
        label: "ElevenLabs Multilingual v2", model_url: "https://elevenlabs.io/docs/overview/models",
        license: "ElevenLabs kullanım koşulları", license_url: "https://elevenlabs.io/terms-of-use",
        voice: "baris", record_label: "Barış · ElevenLabs", usage_terms: true,
        introduction: "Barış’ın sesi referans alınarak üretilmiş yapay ses: "
      }
    };
    var shownNarrator = null;
    function verifiedNarrator(a) {
      if (!a || typeof a.model !== "string" || !Object.prototype.hasOwnProperty.call(knownNarrators, a.model)) return null;
      var n = knownNarrators[a.model];
      return a.synthetic === true && a.voice === n.voice && a.model_url === n.model_url &&
        a.license === n.license && a.license_url === n.license_url ? n : null;
    }
    function isFullySynthetic22() {
      return recording && recording.tarih === "2026-12-22" &&
        recording.attribution && recording.attribution.model === "coqui/XTTS-v2" &&
        recording.attribution.synthetic_only === true;
    }
    function recordLabel() {
      var n = recording && verifiedNarrator(recording.attribution);
      if (n && isFullySynthetic22()) return "Barış Partal referanslı · tamamen yapay ses";
      return n ? (n.record_label || "Erkek anlatıcı") : "Anlatıcı";
    }
    function renderAttribution() {
      if (!attribution) return;
      var n = recording ? verifiedNarrator(recording.attribution) : null;
      attribution.hidden = !n;
      var synthetic22 = !!isFullySynthetic22();
      var narratorKey = n && (n.model_url + (synthetic22 ? "|2026-12-22-synthetic" : ""));
      if (!n || shownNarrator === narratorKey) return;
      shownNarrator = narratorKey;
      attribution.textContent = synthetic22 ? "Barış Partal’ın sesi referans alındı; kaydın tamamı yapay sestir: " :
        (n.introduction || "Sentetik anlatıcı: ");
      function link(url, label) {
        var a = document.createElement("a");
        a.href = url; a.textContent = label; a.target = "_blank"; a.rel = "noopener";
        attribution.appendChild(a);
      }
      link(n.model_url, n.label);
      attribution.appendChild(document.createTextNode(" · "));
      link(n.license_url, n.license);
      attribution.appendChild(document.createTextNode(n.usage_terms ? "." : " lisansı."));
    }

    function dateLabel(article) {
      var raw = article.getAttribute("data-tarih");
      if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return "";
      try {
        return new Intl.DateTimeFormat("tr-TR", {
          day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "UTC"
        }).format(new Date(raw + "T12:00:00Z"));
      } catch (_) { return raw; }
    }

    function cleanText(node) {
      var copy = node.cloneNode(true);
      copy.querySelectorAll("svg, img, picture, script, style, nav, button, input, select, [aria-hidden='true'], a.src, a.ref, .n, .yv-credit, .birlesik-rozet, .birlesik-etiket, .yv-icindekiler").forEach(function (el) { el.remove(); });
      copy.querySelectorAll("br").forEach(function (el) { el.replaceWith(" "); });
      return copy.textContent
        .replace(/\[\s*\d+\s*\]/g, "")
        .replace(/\u00a0/g, " ")
        .replace(/\bYEVMİYE\b/g, "Yevmiye")
        .replace(/\s*[·•]\s*/g, ", ")
        .replace(/\s+[—–]\s+/g, ", ")
        .replace(/\s*°\s*C\b/g, " derece")
        .replace(/%\s*(\d+(?:[,.]\d+)?)/g, "yüzde $1")
        .replace(/\bkm\/sa\b/gi, "kilometre bölü saat")
        .replace(/\bsa\s+(?=\d)/g, "saat ")
        .replace(/\bdk\b/g, "dakika")
        .replace(/\s+/g, " ")
        .replace(/\s+([,.;:!?])/g, "$1")
        .trim();
    }

    function asSentence(text) {
      if (!text) return "";
      return /[.!?…]["'”’)]?$/.test(text) ? text : text + ".";
    }

    // Başlık ve paragraflar ayrı konuşma öbekleri: imla ve Türkçe cümle sınırlarını koru.
    function blocks(node) {
      var selector = "h1,h2,h3,h4,h5,h6,p,li,dt,dd";
      var result = [];
      var candidates = node.matches(selector) ? [node] : Array.from(node.querySelectorAll(selector));
      candidates.forEach(function (el) {
        if (el.closest("nav, .yv-icindekiler, .yv-credit, .birlesik-rozet, .birlesik-etiket, [aria-hidden='true']")) return;
        // İç içe paragraf/liste varsa aynı metni iki defa okuma.
        if (el.querySelector(selector)) return;
        var value = cleanText(el);
        if (!value) return;
        result.push({ text: asSentence(value), heading: /^H[1-6]$/.test(el.tagName) || el.classList.contains("birlesik-etiket") });
      });
      if (!result.length && !candidates.length) {
        var value = cleanText(node);
        if (value) result.push({ text: asSentence(value), heading: false });
      }
      return result;
    }

    function splitText(text, limit) {
      var sentences = [];
      try {
        if (typeof Intl.Segmenter === "function") {
          sentences = Array.from(new Intl.Segmenter("tr", { granularity: "sentence" }).segment(text),
            function (part) { return part.segment.trim(); });
        }
      } catch (_) { /* Eski tarayıcılarda noktalama temelli yedek. */ }
      if (!sentences.length) {
        var rest = text.trim();
        var boundary = /[.!?…]+["'”’)]?\s+/g, match, cut = 0;
        while ((match = boundary.exec(rest))) {
          sentences.push(rest.slice(cut, boundary.lastIndex).trim());
          cut = boundary.lastIndex;
        }
        if (cut < rest.length) sentences.push(rest.slice(cut).trim());
      }
      var result = [], partial = "";
      function flush() { if (partial) { result.push(partial); partial = ""; } }
      sentences.filter(Boolean).forEach(function (sentence) {
        if (sentence.length <= limit) {
          if (partial && partial.length + sentence.length + 1 > limit) flush();
          partial += (partial ? " " : "") + sentence;
          return;
        }
        flush();
        // Uzun cümleler Chrome/Safari ses motorunun uzun öbek sorununu önlemek için
        // önce virgül/noktalı virgülden, sonra sözcük sınırından ayrılır.
        while (sentence.length > limit) {
          var first = sentence.slice(0, limit + 1);
          var idx = Math.max(first.lastIndexOf("; "), first.lastIndexOf(", "), first.lastIndexOf(": "));
          if (idx >= Math.floor(limit * 0.55)) idx += 1;
          else idx = first.lastIndexOf(" ");
          if (idx < 1) idx = limit;
          result.push(sentence.slice(0, idx).trim());
          sentence = sentence.slice(idx).trim();
        }
        partial = sentence;
      });
      flush();
      return result;
    }

    function extract(article) {
      var body = article.querySelector(".yv-body");
      if (!body) return [];
      var sections = [];
      var front = [{ text: asSentence(dateLabel(article)), heading: true }];
      var current = { label: "Takvim ve gökyüzü", kind: "saha", blocks: front };
      function flush() {
        if (current && current.blocks.length) sections.push(current);
        current = null;
      }
      function add(label, kind, paragraphs) {
        flush();
        if (paragraphs.length) sections.push({ label: label, kind: kind, blocks: paragraphs });
      }
      var readingOrder = Array.from(body.children);
      // On the newspaper homepage the headline is printed earlier than it is read.
      var agenda = body.querySelector(":scope > [data-paper-lead]");
      if (agenda) {
        readingOrder.splice(readingOrder.indexOf(agenda), 1);
        var nextSection = readingOrder.findIndex(function (node) {
          return node.matches("#gunun-nostaljigi, #gunun-temasi, .yv-not");
        });
        readingOrder.splice(nextSection < 0 ? readingOrder.length : nextSection, 0, agenda);
      }
      readingOrder.forEach(function (node) {
        if (node.matches("header, nav, .yv-credit, .yv-icindekiler")) return;
        if (node.matches(".yv-intro, .yv-sky")) {
          if (node.matches(".yv-sky")) front.push({ text: "Takvim ve gökyüzü.", heading: true });
          front.push.apply(front, blocks(node));
        } else if (node.matches(".yv-inanc")) {
          add("İnanç takvimi", "saha", blocks(node));
        } else if (node.matches("#gunun-gundemi")) {
          add("Gündem", "gundem", blocks(node));
        } else if (node.matches("#gunun-nostaljigi")) {
          add("Nostalji", "nostaljik", blocks(node));
        } else if (node.matches("#gunun-temasi")) {
          add("KONU", "tema", blocks(node));
        } else if (node.matches(".yv-h")) {
          flush();
          current = { label: cleanText(node), kind: "saha", blocks: blocks(node) };
        } else if (node.matches(".yv-not")) {
          // Standart kaynak/doğrulama dipnotlarını sesli sayıdan çıkar.
          flush();
        } else if (node.matches(".yv-detay")) {
          var heading = node.querySelector(".yv-h, h3, h4");
          add(heading ? cleanText(heading) : "Saha ayrıntıları", "saha", blocks(node));
        } else if (current) {
          current.blocks.push.apply(current.blocks, blocks(node));
        } else {
          add("Yevmiye", "saha", blocks(node));
        }
      });
      flush();
      return sections.map(function (part) {
        var chunks = [];
        part.blocks.forEach(function (block) {
          splitText(block.text, 230).forEach(function (text) {
            if (text) chunks.push({ text: text, heading: block.heading });
          });
        });
        return { label: part.label, kind: part.kind, chunks: chunks };
      }).filter(function (part) { return part.chunks.length > 0; });
    }

    function refreshVoices() {
      if (!supported) return;
      var previous = voiceSelect ? voiceSelect.value : "";
      var available;
      try { available = synth.getVoices(); } catch (_) { available = []; }
      voices = Array.from(available || []).filter(function (voice) {
        return /^tr(?:[-_]|$)/i.test(voice.lang || "");
      }).sort(function (a, b) {
        // Bazı Türkçe motorlar adında Ahmet, Cem vb. sunar. Bu bir
        // tercih sırasıdır; cihaz seslerinin yaşı veya cinsiyeti garanti değildir.
        var preferred = function (v) {
          return /(?:^|[\s_-])(?:ahmet(?:neural)?|cem|mustafa)(?:$|[\s_(-])/i.test(v.name || "") ? 1 : 0;
        };
        return preferred(b) - preferred(a) || Number(b.localService) - Number(a.localService) ||
          Number(b.default) - Number(a.default) || a.name.localeCompare(b.name, "tr");
      });
      if (voiceSelect) {
        voiceSelect.replaceChildren();
        var automatic = document.createElement("option");
        automatic.textContent = voices.length ? "Cihaz sesi seç (isteğe bağlı)" : "Türkçe ses bulunamadı";
        automatic.value = "";
        voiceSelect.appendChild(automatic);
        voices.forEach(function (voice) {
          var option = document.createElement("option");
          option.value = voice.voiceURI || voice.name;
          option.textContent = voice.name;
          voiceSelect.appendChild(option);
        });
        if (voices.some(function (voice) { return (voice.voiceURI || voice.name) === previous; })) voiceSelect.value = previous;
        voiceSelect.disabled = !!recording || !voices.length;
      }
    }

    function chosenVoice() {
      // Sadece arşivde ve kullanıcının seçtiği sesle cihaz TTS'si açılır.
      if (!isOlderIssue() || !voiceSelect || !voiceSelect.value) return null;
      var desired = voiceSelect.value;
      return voices.find(function (voice) { return (voice.voiceURI || voice.name) === desired; }) || null;
    }

    function updateProgress() {
      if (!progress) return;
      if (recordedMode) {
        var duration = chapters.reduce(function (sum, part) { return sum + part.duration_seconds; }, 0);
        var elapsed = chapters.slice(0, chapterIndex).reduce(function (sum, part) { return sum + part.duration_seconds; }, 0);
        if (activeAudio && activeAudioChapter === chapterIndex && chapters[chapterIndex] &&
            (!activeAudio.currentSrc || activeAudio.currentSrc === new URL(chapters[chapterIndex].file, document.baseURI).href)) {
          elapsed += Math.min(Number(activeAudio.currentTime) || 0, chapters[chapterIndex].duration_seconds);
        }
        progress.max = 100;
        progress.value = state === "ended" && duration ? 100 : duration ? Math.round(100 * Math.min(elapsed, duration) / duration) : 0;
        progress.setAttribute("aria-valuetext", duration ? "yüzde " + progress.value : "Henüz başlamadı");
        return;
      }
      var total = chapters.reduce(function (n, part) {
        return n + part.chunks.reduce(function (m, chunk) { return m + chunk.text.length; }, 0);
      }, 0);
      var done = 0;
      for (var c = 0; c < chapterIndex && c < chapters.length; c++) {
        chapters[c].chunks.forEach(function (chunk) { done += chunk.text.length; });
      }
      if (chapters[chapterIndex]) {
        for (var i = 0; i < chunkIndex && i < chapters[chapterIndex].chunks.length; i++) done += chapters[chapterIndex].chunks[i].text.length;
        done += offset;
      }
      progress.max = 100;
      progress.value = total ? Math.round(100 * Math.min(done, total) / total) : 0;
      if (state === "ended" && total) progress.value = 100;
      progress.setAttribute("aria-valuetext", total ? "yüzde " + progress.value : "Henüz başlamadı");
    }

    function controls() {
      var hasIssue = !!currentArticle();
      var engaged = state === "playing" || state === "paused";
      start.disabled = (!audioSupported && !supported) || !hasIssue || engaged || recordingLoading;
      pause.disabled = !engaged;
      stop.disabled = !engaged;
      prev.disabled = !engaged || chapterIndex < 1;
      next.disabled = !engaged || chapterIndex >= chapters.length - 1;
      pause.textContent = state === "paused" ? "Devam et" : "Duraklat";
      speed.disabled = !audioSupported && !supported;
      selection.disabled = !hasIssue || recordingLoading;
      var allowDevice = !recording && !recordingLoading && supported && isOlderIssue();
      if (voiceSelect) {
        voiceSelect.disabled = !allowDevice || !voices.length;
        if (voiceSelect.parentElement) voiceSelect.parentElement.hidden = !allowDevice;
      }
      renderAttribution();
      if (mp3Link) {
        mp3Link.hidden = !(recording && recording.full_file);
        if (!mp3Link.hidden) {
          mp3Link.setAttribute("href", recording.full_file);
          var label = recording.attribution.model === "coqui/XTTS-v2" ? "1,20×" : recordLabel();
          mp3Link.textContent = label + " · Tam ses kaydını aç (MP3)";
        }
        else mp3Link.removeAttribute("href");
      }
      panel.setAttribute("data-ses-durum", state);
      panel.setAttribute("data-ses-kaynak", recording ? "kayit" : allowDevice && chosenVoice() ? "cihaz" : recordingLoading ? "denetleniyor" : "yok");
      updateProgress();
    }

    function syncSelection() {
      var article = currentArticle();
      var selected = selection.value;
      var supportedKinds = { all: true, saha: true,
        gundem: !!(article && article.querySelector("#gunun-gundemi")),
        nostaljik: !!(article && article.querySelector("#gunun-nostaljigi")),
        tema: !!(article && article.querySelector("#gunun-temasi")) };
      if (recording) {
        ["saha", "gundem", "nostaljik", "tema"].forEach(function (kind) {
          supportedKinds[kind] = recording.chapters.some(function (part) { return part.kind === kind; });
        });
      }
      Array.from(selection.options).forEach(function (option) {
        option.disabled = Object.prototype.hasOwnProperty.call(supportedKinds, option.value) && !supportedKinds[option.value];
      });
      if (supportedKinds[selected] === false) selection.value = "all";
    }

    function disposeAudio() {
      var audio = activeAudio;
      activeAudio = null;
      activeAudioChapter = -1;
      if (!audio) return;
      audio.onended = audio.onerror = audio.ontimeupdate = audio.onloadedmetadata = null;
      try { audio.pause(); audio.removeAttribute("src"); audio.load(); } catch (_) {}
    }

    function invalidate() {
      generation++;
      disposeAudio();
      if (activeUtterance) {
        activeUtterance = null;
        try { synth.cancel(); } catch (_) { /* tarayıcı sesi sona ermiş olabilir */ }
      }
    }

    function reset(message) {
      invalidate();
      state = "idle"; recordedMode = false; chapters = []; chapterIndex = 0; chunkIndex = 0; offset = 0; readingArticle = null;
      controls();
      if (message) setStatus(message);
    }

    function readyMessage() {
      var article = currentArticle();
      if (!article) return "Dinlemek için bir Yevmiye sayısı açın.";
      if (recordingLoading) return "Bu sayının erkek anlatıcı kaydı kontrol ediliyor…";
      if (recording) return dateLabel(article) + " · " + recordLabel() + " kaydı hazır.";
      if (isOlderIssue() && supported && chosenVoice()) return "Arşiv sayısı · Seçtiğiniz cihaz sesiyle dinleyebilirsiniz (sesin cinsiyeti ve yaşı garanti değildir).";
      if (!audioSupported) return "Bu tarayıcı kayıtlı sesi oynatmayı desteklemiyor.";
      return "Bu sayıda henüz erkek anlatıcı kaydı bulunamadı. Sesli dinle ile yeniden kontrol edebilirsiniz." +
        (isOlderIssue() && supported && voices.length ? " Arşiv için ayarlardan isteğe bağlı cihaz sesi seçebilirsiniz." : "");
    }

    function chapterStatus() {
      var part = chapters[chapterIndex];
      if (!part) return;
      var label = part.label + " · " + (chapterIndex + 1) + "/" + chapters.length;
      setStatus((state === "paused" ? "Duraklatıldı: " : "Dinleniyor: ") + label +
        (recordedMode ? " · " + recordLabel() : " · Cihaz sesi"));
    }

    function finished() {
      activeUtterance = null;
      disposeAudio();
      state = "ended";
      chapterIndex = chapters.length; chunkIndex = 0; offset = 0;
      controls();
      setStatus("Sesli okuma tamamlandı.");
    }

    function fail(message) {
      invalidate();
      state = "idle"; recordedMode = false; chapters = []; chapterIndex = 0; chunkIndex = 0; offset = 0; readingArticle = null;
      controls();
      setStatus(message);
    }

    function speakChunk() {
      if (state !== "playing") return;
      if (currentArticle() !== readingArticle) { reset(readyMessage()); return; }
      if (chapterIndex >= chapters.length) { finished(); return; }
      var part = chapters[chapterIndex];
      if (chunkIndex >= part.chunks.length) {
        chapterIndex++; chunkIndex = 0; offset = 0;
        if (chapterIndex >= chapters.length) { finished(); return; }
        part = chapters[chapterIndex];
        chapterStatus();
      }
      var chunk = part.chunks[chunkIndex];
      var relativeOffset = offset;
      var remaining = chunk.text.slice(relativeOffset).trimStart();
      relativeOffset = chunk.text.length - remaining.length;
      if (!remaining) {
        chunkIndex++; offset = 0; speakChunk(); return;
      }
      var voice = chosenVoice();
      if (!voice) {
        fail("Türkçe ses bulunamadı. Cihazınızın konuşma ayarlarından Türkçe bir ses yükleyip yeniden deneyin.");
        return;
      }
      var utterance = new SpeechSynthesisUtterance(remaining);
      var rawRate = parseFloat(speed.value) || 1;
      var rate = Math.max(0.65, Math.min(1.5, rawRate));
      utterance.voice = voice;
      utterance.lang = voice.lang || "tr-TR";
      utterance.rate = rate;
      utterance.pitch = chunk.heading ? 1.015 : /\?["'”’)]?$/.test(remaining) ? 1.025 : 1.0;
      utterance.volume = 1;
      var token = ++generation;
      activeUtterance = utterance;
      updateProgress(); controls();
      utterance.onboundary = function (event) {
        if (token !== generation || state !== "playing") return;
        if (typeof event.charIndex === "number" && event.charIndex >= 0 && event.charIndex <= remaining.length) {
          offset = relativeOffset + event.charIndex;
          updateProgress();
        }
      };
      utterance.onend = function () {
        if (token !== generation || state !== "playing") return;
        activeUtterance = null;
        chunkIndex++; offset = 0;
        // Noktalama ve bölüm sınırlarında kısa, doğal bir boşluk bırak.
        window.setTimeout(function () {
          if (token === generation && state === "playing") speakChunk();
        }, chunk.heading ? 280 : (chunkIndex === part.chunks.length ? 400 : 100));
      };
      utterance.onerror = function (event) {
        if (token !== generation) return;
        fail(event && event.error === "not-allowed" ?
          "Tarayıcı sesli okumayı başlatmadı. Dinle düğmesine yeniden dokunun." :
          "Ses motoru okumayı sürdüremedi. Başka bir Türkçe ses seçerek yeniden deneyin.");
      };
      try { synth.speak(utterance); }
      catch (_) { fail("Sesli okuma başlatılamadı. Tarayıcınızın Türkçe konuşma sesini kontrol edin."); }
    }

    function rateValue() {
      return Math.max(0.65, Math.min(1.5, parseFloat(speed.value) || 1));
    }

    function playRecording() {
      if (!recordedMode || state !== "playing") return;
      if (currentArticle() !== readingArticle) { reset(readyMessage()); return; }
      if (chapterIndex >= chapters.length) { finished(); return; }
      var part = chapters[chapterIndex];
      var audio = activeAudio;
      if (!audio) {
        try { audio = new window.Audio(); } catch (_) { fail("Kayıtlı sesi başlatamadım."); return; }
        activeAudio = audio;
        activeAudioChapter = -1;
        audio.preload = "auto";
      }
      if (activeAudioChapter !== chapterIndex) {
        // iOS'ta ilk kullanıcı dokunuşuyla başlayan medya öğesini sonraki
        // bölümlerde de kullan; yeni Audio nesnesi otomatik devamı engelleyebilir.
        var index = chapterIndex, token = ++generation;
        activeAudioChapter = index;
        audio.onended = audio.onerror = audio.ontimeupdate = audio.onloadedmetadata = null;
        var expected = new URL(part.file, document.baseURI).href;
        function isCurrent() {
          return token === generation && activeAudio === audio && activeAudioChapter === index &&
            (!audio.currentSrc || audio.currentSrc === expected);
        }
        audio.ontimeupdate = function () {
          if (isCurrent()) updateProgress();
        };
        audio.onended = function (event) {
          if (!isCurrent() || state !== "playing" || (event && event.isTrusted && !audio.ended)) return;
          chapterIndex++;
          if (chapterIndex >= chapters.length) { finished(); return; }
          chapterStatus(); controls(); playRecording();
        };
        audio.onerror = function () {
          if (!isCurrent()) return;
          fail(recordLabel() + " kaydı açılamadı. Sesli dinle düğmesine yeniden dokunun" +
            (recording && recording.full_file ? " veya tam MP3 bağlantısını açın." : "."));
        };
        audio.onloadedmetadata = function () {
          if (isCurrent()) audio.playbackRate = rateValue();
        };
        audio.src = part.file;
      }
      audio.playbackRate = rateValue();
      var playToken = generation;
      try {
        var playing = audio.play();
        if (playing && typeof playing.catch === "function") {
          playing.catch(function (error) {
            if (playToken !== generation || activeAudio !== audio || state !== "playing") return;
            if (error && error.name === "AbortError") return;
            if (error && error.name === "NotAllowedError") {
              state = "paused"; controls();
              setStatus("Ses kaydını sürdürmek için Devam et düğmesine dokunun.");
            } else {
              fail(recordLabel() + " kaydı oynatılamadı. Sesli dinle düğmesine yeniden dokunun" +
                (recording && recording.full_file ? " veya tam MP3 bağlantısını açın." : "."));
            }
          });
        }
      } catch (_) {
        fail(recordLabel() + " kaydı açılamadı; yeniden deneyin" +
          (recording && recording.full_file ? " ya da tam MP3 bağlantısını açın." : "."));
      }
      controls();
    }

    function findRecording(force) {
      var article = currentArticle();
      if (!force && article === checkedArticle) return;
      if (recordingLoading && article === checkedArticle) return;
      checkedArticle = article;
      var run = ++manifestRun;
      if (manifestController) { manifestController.abort(); manifestController = null; }
      recording = null;
      recordingLoading = false;
      if (!article || !audioSupported || typeof window.fetch !== "function") return;
      var date = article.getAttribute("data-tarih");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return;
      recordingLoading = true;
      if (typeof window.AbortController === "function") manifestController = new AbortController();
      var params = { cache: "no-store" };
      var controller = manifestController;
      if (controller) params.signal = controller.signal;
      var timeout = controller ? window.setTimeout(function () { controller.abort(); }, 8000) : 0;
      var manifestUrl = "audio/" + date + ".json"; // Yeniden denemede cache:no-store; Sites sorgu dizisi gerektirmez.
      window.fetch(manifestUrl, params)
        .then(function (response) {
          if (!response.ok) return null;
          return response.json();
        }).then(function (manifest) {
          if (run !== manifestRun || currentArticle() !== article) return;
          if (!manifest || manifest.tarih !== date || typeof manifest.voice !== "string" || !verifiedNarrator(manifest.attribution) ||
              !Array.isArray(manifest.chapters) || !manifest.chapters.length || manifest.chapters.length > 80) return;
          var files = new Set();
          var safe = manifest.chapters.every(function (part) {
            if (!part || !/^(saha|gundem|nostaljik|tema|not)$/.test(part.kind) ||
                typeof part.label !== "string" || !part.label.trim() || part.label.length > 250 ||
                typeof part.file !== "string" || !part.file.startsWith("audio/" + date + "-") ||
                !/^\d{2,3}\.mp3$/.test(part.file.slice(("audio/" + date + "-").length)) ||
                typeof part.duration_seconds !== "number" || !Number.isFinite(part.duration_seconds) ||
                !(part.duration_seconds > 0 && part.duration_seconds < 3600) || files.has(part.file)) return false;
            files.add(part.file);
            return true;
          });
          if (safe && manifest.chapters.some(function (part) { return part.kind !== "not"; })) {
            // Tam kayıt bağlantısı yalnız aynı sayının izinli, yerel MP3 yolunu kullanabilir.
            if (manifest.full_file !== "audio/" + date + "-tum.mp3") delete manifest.full_file;
            recording = manifest;
          }
        }).catch(function () { /* Tekrar dokunarak yeniden denetlenebilir; otomatik cihaz sesi yok. */ })
        .finally(function () {
          if (timeout) clearTimeout(timeout);
          if (run !== manifestRun || currentArticle() !== article) return;
          manifestController = null; recordingLoading = false;
          syncSelection(); controls();
          if (state === "idle") setStatus(readyMessage());
        });
    }

    function begin() {
      var article = currentArticle();
      if (!article || recordingLoading) { setStatus(readyMessage()); controls(); return; }
      if (recording) {
        invalidate();
        var selected = selection.value;
        chapters = recording.chapters.filter(function (part) {
          return part.kind !== "not" && (selected === "all" || part.kind === selected);
        });
        if (!chapters.length) { fail("Bu sayıda seçilen kayıtlı bölüm bulunamadı."); return; }
        recordedMode = true; readingArticle = article; chapterIndex = 0; chunkIndex = 0; offset = 0; state = "playing";
        chapterStatus(); controls(); playRecording();
        return;
      }
      if (supported) refreshVoices();
      if (!chosenVoice()) {
        // Yeni bir kaydın ortaya çıkması veya önceki 404/bağlantı hatası
        // durumunda yeniden sorgula. Başarıda ikinci dokunuşla oynat:
        // iOS'ta asenkron fetch sonrasında kullanıcı oynatma izni kaybolabilir.
        findRecording(true);
        controls();
        setStatus(readyMessage());
        return;
      }
      invalidate();
      var kind = selection.value;
      chapters = extract(article).filter(function (part) { return kind === "all" || part.kind === kind; });
      if (!chapters.length) {
        fail("Bu sayıda seçilen bölüm bulunamadı."); return;
      }
      recordedMode = false; readingArticle = article; chapterIndex = 0; chunkIndex = 0; offset = 0; state = "playing";
      chapterStatus(); controls(); speakChunk();
    }

    start.addEventListener("click", begin);
    pause.addEventListener("click", function () {
      if (state === "playing") {
        if (recordedMode) {
          if (activeAudio) activeAudio.pause();
          state = "paused"; chapterStatus(); controls(); return;
        }
        // Native pause/resume bazı mobil motorlarda takılabiliyor; son güvenilir
        // sözcük sınırından yeniden başlatılacak şekilde durdur.
        invalidate(); state = "paused"; chapterStatus(); controls();
      } else if (state === "paused") {
        state = "playing"; chapterStatus(); controls();
        if (recordedMode) playRecording(); else speakChunk();
      }
    });
    stop.addEventListener("click", function () { reset("Sesli okuma durduruldu."); });
    function skip(direction) {
      if (state !== "playing" && state !== "paused") return;
      var target = chapterIndex + direction;
      if (target < 0 || target >= chapters.length) return;
      invalidate(); chapterIndex = target; chunkIndex = 0; offset = 0;
      chapterStatus(); controls();
      if (state === "playing") {
        if (recordedMode) playRecording(); else speakChunk();
      }
    }
    prev.addEventListener("click", function () { skip(-1); });
    next.addEventListener("click", function () { skip(1); });
    selection.addEventListener("change", function () { reset(readyMessage()); });
    speed.addEventListener("change", function () {
      if (activeAudio) activeAudio.playbackRate = rateValue();
    });
    if (voiceSelect) voiceSelect.addEventListener("change", function () {
      if (state === "playing" && !recordedMode) { invalidate(); speakChunk(); }
      else if (state !== "paused") setStatus(readyMessage());
    });

    function issueChanged() {
      if (readingArticle && currentArticle() !== readingArticle) reset();
      findRecording();
      syncSelection();
      controls();
      if (state === "idle") setStatus(readyMessage());
    }
    window.addEventListener("hashchange", function () {
      if (state === "playing" || state === "paused") reset("Sayı değişti; yeniden dinleyebilirsiniz.");
      checkedArticle = null;
      if (voiceSelect) voiceSelect.value = "";
      manifestRun++;
      if (manifestController) { manifestController.abort(); manifestController = null; }
      recording = null; recordingLoading = false;
      window.setTimeout(issueChanged, 0);
    });
    window.addEventListener("pagehide", function () {
      manifestRun++;
      if (manifestController) manifestController.abort();
      reset();
    });
    if (typeof MutationObserver === "function") {
      var observer = new MutationObserver(issueChanged);
      observer.observe(box, { childList: true });
      if (issueSection) observer.observe(issueSection, { attributes: true, attributeFilter: ["hidden"] });
    }
    if (supported) {
      var onVoices = function () {
        refreshVoices();
        controls();
        if (state === "idle") setStatus(readyMessage());
      };
      if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", onVoices);
      else if ("onvoiceschanged" in synth) synth.onvoiceschanged = onVoices;
      refreshVoices();
    }
    issueChanged();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}());
