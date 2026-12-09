/* Lâlâ'ya Sor: yayımlanmış sayılar, geçmiş arşiv, özgün kaynak bağlantıları ve araştırma notlarında cihaz üzerinde arama.
   Ağ üzerinden kullanıcı sorusu gönderilmez; API anahtarı, harici sorgu veya üretilmiş yanıt yoktur. */
(function () {
  "use strict";
  var form = document.getElementById("lala-form"), input = document.getElementById("lala-query"), output = document.getElementById("lala-results");
  if (!form || !input || !output) return;
  var indexPromise = null, generation = 0, scope = document.getElementById("lala-scope");
  var stop = new Set("ne nedir nasil hangi ne zaman mi mu mıdır midir var yok acaba lutfen bana bir ve ile mi mu icin olan olarak hakkinda hakkındaki bilgi bilgiye istiyorum ogrenmek daha bu su da de den ile kim nerede nereden kac bugün bugun yarin dun suanda aciklandi aciklanmis".split(" "));
  function fold(s) { return String(s || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9]+/g," ").trim(); }
  function terms(s) { return Array.from(new Set(fold(s).split(/\s+/).filter(function(t){return t.length>1&&!stop.has(t);}))); }
  function words(s) { return fold(s).split(/\s+/); }
  function has(word,t) { return word===t || (t.length>=4 && word.startsWith(t)) || (word.length>=4 && t.startsWith(word)); }
  function matches(text,ts) { var ws=words(text); return ts.filter(function(t){return ws.some(function(w){return has(w,t);});}).length; }
  function clean(s) { return String(s||"").replace(/\s+/g," ").trim(); }
  function request(path,type) { return fetch(path,{cache:"no-cache"}).then(function(r){if(!r.ok)throw Error(path);return type==="json"?r.json():r.text();}); }
  function safePath(p) { return /^(yevmiye|haftalik|sayilar)\/\d{4}-\d{2}-\d{2}\.html$/.test(p||""); }
  function safeArchive(url) { try { var u=new URL(url); return u.protocol==="https:"&&u.hostname==="web.archive.org"?u.href:null; } catch(e){return null;} }
  function publicUrl(raw) {
    try {
      var u=new URL(raw);
      if(u.protocol!=="https:" || u.username || u.password || /(^|\.)(mail\.google\.com|accounts\.google\.com|drive\.google\.com|docs\.google\.com)$/.test(u.hostname))return null;
      if(Array.from(u.searchParams.keys()).some(function(k){return /token|secret|password|auth|session|signature|credential|email|api.?key/i.test(k);}))return null;
      return u.href;
    } catch(e){return null;}
  }
  function sourceRecords(doc,meta){
    var out=[];
    doc.querySelectorAll("a[href]").forEach(function(a){
      if(a.closest("#s-kim,.yv-credit,.hf-credit"))return;
      var href=publicUrl(a.getAttribute("href"));if(!href)return;
      var label=clean(a.textContent).replace(/\s*\[\d+\]\s*$/,"");
      var holder=a.closest("p,li,blockquote,dd,figcaption")||a.parentElement;
      var context=clean(holder&&holder.textContent);
      if(context.length>1400)context=context.slice(0,1400);
      if(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(context))context="";
      var section=a.closest("section,article"), heading=section&&section.querySelector("h1,h2,h3,h4,h5");
      var topic=clean(heading&&heading.textContent), host=new URL(href).hostname.replace(/^www\./,"");
      out.push({title:label&&label.length>2?label:host,text:context,date:meta.date,kind:"Özgün kaynak · sayıdaki atıf",href:href,type:"source",issueHref:meta.href,topic:topic,host:host,searchText:href.replace(/[%_/.-]/g," ")+" "+topic+" "+meta.title});
    });return out;
  }
  function records(html,meta) {
    var doc=new DOMParser().parseFromString(html,"text/html"), out=sourceRecords(doc,meta), title=meta.title;
    doc.querySelectorAll("script,style,svg,#s-kim,#s-kaynaklar,.yv-not,.yv-credit,.hf-credit,.kicker,.source-list").forEach(function(x){x.remove();});
    var current=title;
    doc.querySelectorAll("h1,h2,h3,h4,h5,p,li").forEach(function(el){
      var t=clean(el.textContent); if(!t)return;
      if(/^H[1-5]$/.test(el.tagName)){current=t;return;}
      if(t.length<24 || t.length>3000 || /\b(?:mailto:|[\w.+-]+@[\w.-]+\.[a-z]{2,})/i.test(t))return;
      out.push({title:current,text:t,date:meta.date,kind:meta.kind,href:meta.href,type:"issue"});
    });
    if (!out.some(function(i){return i.type==="issue";}))out.push({title:title,text:title,date:meta.date,kind:meta.kind,href:meta.href,type:"issue"});
    return out;
  }
  async function makeIndex(){
    var defs=[["yevmiye","gunler","Yevmiye"],["haftalik","haftalar","Nostaljik"],["sayilar","sayilar","Gündem"]];
    var entries=[], result=[], failed=0, issueCount=0, archiveCount=0, researchCount=0;
    await Promise.all(defs.map(async function(d){
      try{
        var data=await request(d[0]+"/liste.json","json");
        if(data.taslak)return;
        (data[d[1]]||[]).forEach(function(x){
          if(!safePath(x.dosya)||!/^\d{4}-\d{2}-\d{2}$/.test(x.tarih))return;
          entries.push({path:x.dosya,title:x.manset||x.konu||x.baslik,date:x.tarih,kind:d[2],href:"#"+(d[0]==="sayilar"?"sayi":d[0])+"-"+x.tarih});
        });
      }catch(e){failed++;}
    }));
    issueCount=entries.length;
    await Promise.all(Array.from({length:6},async function(){while(entries.length){var x=entries.shift();try{result.push.apply(result,records(await request(x.path,"text"),x));}catch(e){failed++;}}}));
    try {
      var old=await request("arsiv/eski.json","json");
      (old.yazilar||[]).forEach(function(x){
        var href=safeArchive(x.u);if(href&&x.b){archiveCount++;result.push({title:x.b,text:"",date:x.t,kind:"2010–2023 arşivi · başlık kaydı",href:href,type:"issue"});}
      });
    } catch(e){failed++;}
    try {
      var log=await request("kaynaklar/liste.json","json");
      for(var file of (log.dosyalar||[])){
        if(!/^\d{4}-\d{2}-\d{2}\.json$/.test(file))continue;
        try {
          var d=await request("kaynaklar/"+file,"json");
          (d.kaynaklar||[]).forEach(function(x){
            var href=publicUrl(x.url);
            if(!href||x.gorunurluk!=="kamu"||!x.baslik||!x.not||/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(x.not))return;
            researchCount++; result.push({title:x.baslik,text:x.not,date:x.erisim_tarihi||d.tarih,kind:"Özgün kaynak · araştırma notu",href:href,type:"source",host:new URL(href).hostname,searchText:(x.konular||[]).join(" ")+" "+href});
          });
        } catch(e){failed++;}
      }
    }catch(e){failed++;}
    var uniqueSources=new Set(result.filter(function(x){return x.type==="source";}).map(function(x){return x.href;}));
    return {items:result,failed:failed,issues:issueCount,archives:archiveCount,sources:uniqueSources.size,research:researchCount};
  }
  function add(tag,text,cls,parent){var e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;if(parent)parent.appendChild(e);return e;}
  function dateLabel(d){var p=String(d||"").split("-");return p.length===3?p[2]+"."+p[1]+"."+p[0]:d||"";}
  function excerpt(t,ts){if(!t)return "Eski arşivde başlık kaydı; metni bağlantıdan inceleyin.";if(t.length<=290)return t;var start=0;var ws=t.split(/\s+/);var pos=0;for(var i=0;i<ws.length;i++){if(ts.some(function(a){return has(fold(ws[i]),a);})){start=Math.max(0,pos-55);break;}pos+=ws[i].length+1;}start=t.lastIndexOf(" ",start)+1;var end=Math.min(t.length,start+290);if(end<t.length){var sp=t.lastIndexOf(" ",end);if(sp>start)end=sp;}return(start?"… ":"")+t.slice(start,end)+(end<t.length?" …":"");}
  async function search(q){
    var token=++generation, ts=terms(q); output.hidden=false;output.replaceChildren();
    if(!ts.length){add("p","Bir konu ya da anahtar kelime yazın.",null,output);return;}
    add("p","Yayımlanmış sayılar ve arşiv taranıyor…",null,output);
    try {
      if(!indexPromise)indexPromise=makeIndex().catch(function(e){indexPromise=null;throw e;});
      var index=await indexPromise;if(token!==generation)return;
      var query=fold(q), max=ts.length, selected=scope?scope.value:"all";
      var hits=index.items.map(function(x){
        var a=matches(x.title,ts),b=matches(x.text,ts),extra=matches(x.searchText||"",ts),coverage=matches(x.title+" "+x.text+" "+(x.searchText||""),ts);
        var exact=query.length>3&&(fold(x.title).includes(query)||fold(x.text).includes(query));
        return {x:x,score:coverage*10+a*5+b*2+extra+(exact?12:0)+(x.kind.includes("araştırma notu")?2:0),coverage:coverage};
      }).filter(function(y){return y.coverage>=Math.min(max,max>=3?2:1);}).sort(function(a,b){return b.score-a.score||String(b.x.date).localeCompare(String(a.x.date));});
      var seen=new Set();hits=hits.filter(function(h){var key=h.x.type==="source"?h.x.href:h.x.href+"|"+fold(h.x.title);if(seen.has(key))return false;seen.add(key);return true;});
      var issueHits=hits.filter(function(h){return h.x.type==="issue";}).slice(0,5), sourceHits=hits.filter(function(h){return h.x.type==="source";}).slice(0,8);
      output.replaceChildren();
      add("p",index.issues+" sayı · "+index.archives+" eski arşiv kaydı · "+index.sources+" özgün kaynak bağlantısı · "+index.research+" araştırma notu tarandı.","lala-coverage",output);
      if((selected==="source"&&!sourceHits.length)||(selected==="issue"&&!issueHits.length)||(!sourceHits.length&&!issueHits.length)){add("p","Bu kapsamda eşleşme bulunamadı. Daha kısa konu adıyla yeniden deneyin.",null,output);if(index.failed)add("p","Bazı dosyalar okunamadı.",null,output);return;}
      add("p","Sonuçlar tarihli kayıt ve kaynak notlarına dayanır. Dış sitelerin sayfaları sorgu anında yeniden okunmaz.",null,output);
      function render(title,list){
        if(!list.length)return;
        add("h3",title,"lala-result-heading",output);var ol=add("ol","",null,output);
        list.forEach(function(h){
          var x=h.x,li=add("li","",null,ol),a=add("a",x.title,null,li);a.href=x.href;if(x.href.startsWith("https://")){a.target="_blank";a.rel="noopener noreferrer";}
          add("div",x.kind+" · "+dateLabel(x.date)+(x.host?" · "+x.host:""),"lala-meta",li);
          add("p",excerpt(x.text,ts),null,li);
          if(x.issueHref){var back=add("a","Yevmiye’deki atfı oku →","lala-attribution",li);back.href=x.issueHref;}
        });
      }
      if(selected!=="issue")render("Özgün kaynaklar",sourceHits);
      if(selected!=="source")render("YEVMİYE ve eski arşiv",issueHits);
      if(index.failed)add("p","Bazı dosyalar okunamadı; sonuçlar eksik olabilir.",null,output);
    }catch(e){if(token!==generation)return;output.replaceChildren();add("p","Arşiv şu anda okunamadı. Yeniden deneyin.",null,output);}
  }
  if(scope)scope.addEventListener("change",function(){if(input.value.trim())search(input.value);});
  form.addEventListener("submit",function(e){e.preventDefault();search(input.value);});
  document.querySelectorAll("[data-lala]").forEach(function(b){b.addEventListener("click",function(){input.value=b.getAttribute("data-lala");search(input.value);});});
})();
