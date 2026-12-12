/* سهالات: زر «بلّغ عن مشكلة» — يرسل البلاغ مع سياق الصفحة والسؤال إلى /api/report على خادم سهالات */
(function(){
'use strict';
var API='/api/report';
var last=null; // السؤال المُبلَّغ عنه: {q, opts, ans, chosen}
/* English pages (KAUST in English) show this widget in English; the page language is read each time */
function EN(){ return document.documentElement.lang==='en'; }
function T(ar,en){ return EN()?en:ar; }
function dirAttr(){ scrim.setAttribute('dir',EN()?'ltr':'rtl'); scrim.setAttribute('lang',EN()?'en':'ar'); }

function txt(h){ var d=document.createElement('div'); d.innerHTML=String(h==null?'':h);
  [].forEach.call(d.querySelectorAll('.fr'),function(f){ if(f.children.length===2) f.textContent='('+f.children[0].textContent+'/'+f.children[1].textContent+')'; });
  return (d.textContent||'').replace(/[‎‏]/g,'').replace(/\s+/g,' ').trim(); }
function el(s){ var n=document.querySelector(s); return n?txt(n.innerHTML):''; }

/* ---------- أنماط ---------- */
var css=document.createElement('style');
css.textContent=[
'#rp-open{min-width:36px;padding:0 10px;font-size:15px}',
'.rp-q{display:flex;justify-content:flex-start;margin-top:10px}',
'.rp-q button{min-height:30px;padding:0 12px;font-size:13px;font-weight:500;background:transparent;color:var(--text-3);box-shadow:inset 0 0 0 1px var(--faint)}',
'.rp-q button:hover{color:var(--accent);background:var(--accent-tint)}',
'#rp .sheet{text-align:start}',
'#rp .sheet h2{font-size:clamp(21px,4.4vw,26px);margin:0 0 6px}',
'#rp .ctx{font-size:13.5px;line-height:1.7;color:var(--text-2);background:var(--fill);border-radius:12px;padding:10px 12px;margin:10px 0 14px;max-height:120px;overflow:auto}',
'#rp .ctx b{color:var(--text)}',
'#rp fieldset{border:0;margin:0 0 12px;padding:0;display:flex;flex-wrap:wrap;gap:8px}',
'#rp legend{font-weight:600;margin-bottom:8px;font-size:15px}',
'#rp fieldset label{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:var(--fill);font-size:14px;cursor:pointer}',
'#rp fieldset label:has(input:checked){background:var(--accent);color:var(--on-accent)}',
'#rp fieldset input{accent-color:var(--accent);margin:0}',
'#rp .f{display:block;font-weight:600;font-size:15px;margin:4px 0 6px}',
'#rp textarea,#rp input[type=text]{width:100%;box-sizing:border-box;font:inherit;font-size:15px;color:var(--text);background:var(--surface);border:1px solid var(--faint);border-radius:12px;padding:10px 12px}',
'#rp textarea{min-height:96px;resize:vertical}',
'#rp .hint{font-size:12.5px;color:var(--text-3);margin:4px 0 12px}',
'#rp .row{display:flex;gap:8px;justify-content:flex-start;flex-wrap:wrap;margin-top:6px}',
'#rp .msg{margin:8px 0 0;font-size:14px;min-height:1em}',
'#rp .msg.no{color:#b3473f}',
'#rp .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}',
'.rp-home{text-align:center;max-width:620px;margin:0 auto}.rp-home h3{display:block;font-size:clamp(24px,4vw,34px);letter-spacing:-0.02em;margin:6px 0 10px}.rp-home p{color:var(--text-2);margin:0 0 16px}',
'#rp .stars{gap:4px}#rp .stars legend{width:100%}#rp .stars label{background:transparent;padding:0 2px;font-size:30px;line-height:1;color:var(--faint)}#rp .stars label.on,#rp .stars label:hover{color:#e0a526;background:transparent}#rp .stars label:has(input:checked){background:transparent;color:#e0a526}#rp .stars input{position:absolute;opacity:0;width:1px;height:1px}',
'#rp .sheet a{color:var(--accent-link)}',
'#rp .rp-done{text-align:center}#rp .rp-done h2{color:var(--text)}#rp .rp-done .mark.big{margin-bottom:6px}',
'#rp textarea:focus,#rp input[type=text]:focus{outline:2px solid var(--accent);outline-offset:1px;border-color:transparent}'
].join('\n');
document.head.appendChild(css);

/* ---------- رابط «في هذا السؤال خطأ؟» تحت كل سؤال (تدريب واختبار الفصل) ---------- */
function grab(qa){
  var q=qa.querySelector('.q'); if(!q) return null;
  var bs=[].slice.call(qa.querySelectorAll('.opts button')), ok=qa.querySelector('.opts button.ok'), no=qa.querySelector('.opts button.no');
  var answered=bs.some(function(x){return x.disabled;});
  return {q:q.innerHTML, opts:bs.map(function(x){return x.innerHTML;}), ans:answered&&ok?bs.indexOf(ok):null, chosen:no?bs.indexOf(no):(answered&&ok?bs.indexOf(ok):null)};
}
function decorate(){
  var story=document.getElementById('story');
  if(story&&!document.getElementById('rp-home')){ var sec=document.createElement('section'); sec.className='panel'; sec.id='rp-home';
    sec.innerHTML='<div class="sec rp-home"><span class="eyebrow">رأيك يهمنا</span><h3>شاركنا ملاحظتك</h3><p>وش عجبك؟ وش ودّك نضيف أو نحسّن؟ نقرأ كل ملاحظة بعناية.</p><div class="row" style="justify-content:center"><button type="button" class="primary">اكتب ملاحظتك</button></div></div>';
    sec.querySelector('button').onclick=function(){ openFeedback(); }; story.parentNode.insertBefore(sec,story.nextSibling); }
  [].forEach.call(document.querySelectorAll('#main .qa'),function(qa){
    if(!qa.querySelector('.q')||qa.querySelector('.rp-q')) return;
    var w=document.createElement('div'); w.className='rp-q'; w.innerHTML='<button type="button">'+T('⚑ في هذا السؤال خطأ؟','⚑ Is there a mistake in this question?')+'</button>';
    w.firstChild.onclick=function(){ last=grab(qa); open('question'); }; qa.appendChild(w);
  });
}
var mainEl=document.getElementById('main');
if(mainEl&&window.MutationObserver) new MutationObserver(decorate).observe(mainEl,{childList:true,subtree:true});
decorate();

/* ---------- زر في الشريط العلوي ---------- */
function addBarButton(){
  var tools=document.querySelector('.bar .tools'); if(!tools||document.getElementById('rp-open')) return;
  var b=document.createElement('button'); b.type='button'; b.id='rp-open'; b.textContent='⚑';
  b.onclick=function(){ open('page'); };
  tools.insertBefore(b,tools.firstChild); barTitle();
}
function barTitle(){ var b=document.getElementById('rp-open'); if(!b) return; b.title=T('بلّغ عن مشكلة','Report a problem'); b.setAttribute('aria-label',b.title); }
addBarButton();
window.addEventListener('sahalat:route',barTitle);

/* ---------- سياق الصفحة ---------- */
function context(withQ){
  var c={url:location.href.split('#')[0], hash:'#'+((typeof routeId==='function'?routeId():(location.hash||'').slice(1))||'home'), page:el('main h2')||document.title, where:el('main .eyebrow'),
    theme:document.documentElement.dataset.theme||'', ua:navigator.userAgent, w:innerWidth, h:innerHeight, t:new Date().toISOString()};
  if(withQ&&last){ c.question=txt(last.q); c.options=(last.opts||[]).map(txt); if(last.ans!=null) c.correct=c.options[last.ans]; if(last.chosen!=null) c.chosen=c.options[last.chosen]; }
  return c;
}
function esc(s){ return String(s).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m];}); }

/* ---------- النافذة ---------- */
var KINDS=[['answer','إجابة خاطئة','Wrong answer'],['text','خطأ في الشرح أو الإملاء','Mistake in the explanation or spelling'],['bug','شيء في الموقع لا يعمل','Something on the site does not work'],['other','أخرى','Other']];
var scrim=null;

/* ---------- «شاركنا ملاحظتك»: نموذج ملاحظات عامة ---------- */
var ROLES=[['student','طالب أو طالبة','Student'],['parent','ولي أمر','Parent'],['teacher','معلم أو معلمة','Teacher'],['other','غير ذلك','Other']];
function openFeedback(){
  var c=context(false);
  if(!scrim){ scrim=document.createElement('div'); scrim.id='rp'; scrim.className='scrim'; scrim.hidden=true; document.body.appendChild(scrim); }
  dirAttr(); var OPT='<span style="font-weight:400;color:var(--text-3)">'+T('(اختياري)','(optional)')+'</span>';
  scrim.innerHTML='<form class="sheet" role="dialog" aria-modal="true" aria-labelledby="rp-t" novalidate>'+
   T('<h2 id="rp-t">شاركنا ملاحظتك</h2><p style="margin:0 0 14px;color:var(--text-2)">رأيك يهمنا: وش عجبك في سهالات؟ وش تتمنى نضيف أو نحسّن؟</p>','<h2 id="rp-t">Share your feedback</h2><p style="margin:0 0 14px;color:var(--text-2)">Your opinion matters to us. What do you like about Sahalat? What would you like us to add or improve?</p>')+
   '<fieldset class="stars" aria-label="'+T('تقييمك لسهالات','Your rating of Sahalat')+'"><legend>'+T('تقييمك لسهالات','Your rating of Sahalat')+' '+OPT+'</legend>'+
     [1,2,3,4,5].map(function(n){ return '<label title="'+n+T(' من 5',' out of 5')+'"><input type="radio" name="rating" value="'+n+'"><span>★</span></label>'; }).join('')+'</fieldset>'+
   '<fieldset><legend>'+T('مين أنت؟','Who are you?')+' '+OPT+'</legend>'+ROLES.map(function(r){ return '<label><input type="radio" name="role" value="'+r[0]+'"> '+(EN()?r[2]:r[1])+'</label>'; }).join('')+'</fieldset>'+
   '<label class="f" for="rp-d">'+T('ملاحظتك','Your feedback')+'</label><textarea id="rp-d" name="desc" maxlength="2000" placeholder="'+T('اكتب ملاحظتك أو اقتراحك أو حتى كلمة تشجيع…','Write your feedback, a suggestion, or even a word of encouragement…')+'"></textarea>'+
   '<label class="f" for="rp-c" style="margin-top:10px">'+T('وسيلة تواصل','Contact')+' '+OPT+'</label><input type="text" id="rp-c" name="contact" maxlength="200" autocomplete="email" placeholder="'+T('بريد أو رقم، إذا ودّك نرد عليك','Email or phone number, if you would like a reply')+'">'+
   '<div class="hp" aria-hidden="true"><input type="text" name="website" tabindex="-1" autocomplete="off"></div>'+
   '<div class="row" style="margin-top:14px"><button type="submit" class="primary">'+T('إرسال الملاحظة','Send feedback')+'</button><button type="button" id="rp-x">'+T('إلغاء','Cancel')+'</button></div><p class="msg" role="status"></p></form>';
  var f=scrim.querySelector('form'), msg=f.querySelector('.msg');
  var st=[].slice.call(f.querySelectorAll('.stars input'));
  var paint=function(){ var v=+((f.querySelector('.stars input:checked')||{}).value||0); st.forEach(function(x){ x.parentNode.classList.toggle('on',+x.value<=v); }); };
  st.forEach(function(x){ x.onchange=paint; });
  show(f,function(close){
    f.onsubmit=function(e){ e.preventDefault();
      var d=f.desc.value.trim(), r=(f.querySelector('input[name=rating]:checked')||{}).value||'';
      if(d.length<2&&!r){ msg.className='msg no'; msg.textContent=T('اكتب ملاحظتك أو اختر تقييمًا لو سمحت.','Please write your feedback or choose a rating.'); f.desc.focus(); return; }
      send(f,msg,{kind:'feedback', desc:d, rating:+r||0, role:(f.querySelector('input[name=role]:checked')||{}).value||'', contact:f.contact.value.trim(), website:f.website.value, ctx:c},
        T('<h2>وصلتنا ملاحظتك، شكرًا لك</h2><p>نقرأ كل ملاحظة، وهي اللي تخلي سهالات أحسن للجميع.</p>','<h2>We received your feedback. Thank you!</h2><p>We read every message, and it is what makes Sahalat better for everyone.</p>'),close);
    };
  });
}
function show(f,wire){
  scrim.hidden=false; requestAnimationFrame(function(){ scrim.classList.add('on'); });
  var onKey=function(e){ if(e.key==='Escape') close(); };
  var close=function(){ scrim.classList.remove('on'); setTimeout(function(){ scrim.hidden=true; },250); document.removeEventListener('keydown',onKey); };
  document.addEventListener('keydown',onKey);
  scrim.onclick=function(e){ if(e.target===scrim) close(); };
  f.querySelector('#rp-x').onclick=close;
  setTimeout(function(){ f.querySelector('#rp-d').focus(); },60);
  wire(close);
}
function send(f,msg,data,okHTML,close){
  var btn=f.querySelector('button[type=submit]'); btn.disabled=true; msg.className='msg'; msg.textContent=T('جارٍ الإرسال…','Sending…');
  fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}).then(function(r){
    if(!r.ok) throw new Error(r.status);
    f.innerHTML='<div class="rp-done"><span class="mark big">✓</span>'+okHTML+'<div class="row" style="justify-content:center"><button type="button" class="primary" id="rp-ok">'+T('تم','Done')+'</button></div></div>';
    f.querySelector('#rp-ok').onclick=close; f.querySelector('#rp-ok').focus();
  }).catch(function(err){ btn.disabled=false; msg.className='msg no';
    msg.textContent=(String(err.message)==='429')?T('وصلنا منك رسائل كثيرة قبل قليل، جرّب بعد دقائق.','We received many messages from you just now. Please try again in a few minutes.'):T('تعذّر الإرسال الآن، تأكد من الاتصال وحاول مرة ثانية.','Sending failed. Check your connection and try again.'); });
}

function open(mode){
  if(mode==='feedback') return openFeedback();
  var withQ=(mode==='question')&&last;
  var c=context(withQ);
  if(!scrim){ scrim=document.createElement('div'); scrim.id='rp'; scrim.className='scrim'; scrim.hidden=true; document.body.appendChild(scrim); }
  dirAttr();
  scrim.innerHTML='<form class="sheet" role="dialog" aria-modal="true" aria-labelledby="rp-t" novalidate>'+
   T('<h2 id="rp-t">بلّغ عن مشكلة</h2><p style="margin:0;color:var(--text-2)">شكرًا لك، ملاحظتك تساعدنا نحسّن سهالات للجميع. عندك رأي أو اقتراح عام؟ <a href="#" id="rp-fb">شاركنا ملاحظتك</a></p>','<h2 id="rp-t">Report a problem</h2><p style="margin:0;color:var(--text-2)">Thank you. Your report helps us improve Sahalat for everyone. Have a general opinion or suggestion? <a href="#" id="rp-fb">Share your feedback</a></p>')+
   '<div class="ctx"><b>'+T('الصفحة:','Page:')+'</b> '+esc([c.where,c.page].filter(Boolean).join(' · ')||T('الرئيسية','Home'))+
     (c.question?'<br><b>'+T('السؤال:','Question:')+'</b> '+esc(c.question)+(c.correct?'<br><b>'+T('الإجابة المعتمدة:','Answer given by the site:')+'</b> '+esc(c.correct):''):'')+'</div>'+
   '<fieldset><legend>'+T('نوع المشكلة','Type of problem')+'</legend>'+KINDS.map(function(k,i){ return '<label><input type="radio" name="kind" value="'+k[0]+'"'+((withQ?i===0:i===2)?' checked':'')+'> '+(EN()?k[2]:k[1])+'</label>'; }).join('')+'</fieldset>'+
   '<label class="f" for="rp-d">'+T('وش المشكلة؟','What is the problem?')+'</label><textarea id="rp-d" name="desc" maxlength="2000" placeholder="'+T('اكتب باختصار ما لاحظته، مثلًا: الإجابة الصحيحة هي كذا لأن…','Briefly describe what you noticed, for example: the correct answer is … because …')+'"></textarea>'+
   '<label class="f" for="rp-c" style="margin-top:10px">'+T('وسيلة تواصل','Contact')+' <span style="font-weight:400;color:var(--text-3)">'+T('(اختياري)','(optional)')+'</span></label><input type="text" id="rp-c" name="contact" maxlength="200" autocomplete="email" placeholder="'+T('بريد أو رقم، إذا ودّك نرد عليك','Email or phone number, if you would like a reply')+'">'+
   '<p class="hint">'+T('يُرسل مع البلاغ تلقائيًا: اسم الدرس والسؤال الظاهر ونوع الجهاز، ولا نجمع أي بيانات شخصية أخرى.','Sent automatically with the report: the lesson name, the question on screen and your device type. We collect no other personal data.')+'</p>'+
   '<div class="hp" aria-hidden="true"><input type="text" name="website" tabindex="-1" autocomplete="off"></div>'+
   '<div class="row"><button type="submit" class="primary">'+T('إرسال البلاغ','Send report')+'</button><button type="button" id="rp-x">'+T('إلغاء','Cancel')+'</button></div><p class="msg" role="status"></p></form>';
  var f=scrim.querySelector('form'), msg=f.querySelector('.msg');
  f.querySelector('#rp-fb').onclick=function(e){ e.preventDefault(); openFeedback(); };
  show(f,function(close){
    f.onsubmit=function(e){ e.preventDefault();
      var d=f.desc.value.trim(), kind=(f.querySelector('input[name=kind]:checked')||{}).value||'other';
      if(d.length<3&&!(withQ&&kind==='answer')){ msg.className='msg no'; msg.textContent=T('اكتب وصفًا قصيرًا للمشكلة لو سمحت.','Please write a short description of the problem.'); f.desc.focus(); return; }
      send(f,msg,{kind:kind, desc:d, contact:f.contact.value.trim(), website:f.website.value, ctx:c},
        T('<h2>وصلنا بلاغك، شكرًا لك</h2><p>سنراجعه ونصلحه بإذن الله في أقرب وقت.</p>','<h2>We received your report. Thank you!</h2><p>We will review it and, God willing, fix it as soon as possible.</p>'),close);
    };
  });
}
window.addEventListener('hashchange',function(){ if(scrim&&!scrim.hidden){ scrim.classList.remove('on'); scrim.hidden=true; } });
window.SahalatReport={open:open};
})();
