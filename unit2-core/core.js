/* Shared engine for the Unit 2 (Mental Health) simulations.
   A page sets window.SIM = {key, title, unit, tag, intro, steps:[fn...], scoreIds:[...], extra:[...], written:[[key,label]...], challenge:[...], card:fn}
   Scoring (Knute, Dec 2026): keep trying until right; 1st try 100%, 2nd 50%, 3rd 25%, then 0. Challenge questions never count. */
(function(){
"use strict";
var C=window.SIM;
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]});}
function T(x){return window.I18N?window.I18N.tr(x):x}
function hashStr(t){var h=5381;for(var i=0;i<t.length;i++){h=((h<<5)+h+t.charCodeAt(i))>>>0;}return ("000000"+h.toString(36).toUpperCase()).slice(-6);}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
var KEY=C.key,S;
function fresh(){return {step:0,name:"",scores:{},tries:{},answers:{}}}
function load(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
S=load()||fresh();
if(location.search.indexOf("reset")>-1){try{localStorage.removeItem(KEY)}catch(e){}S=fresh();if(history.replaceState)history.replaceState(null,"",location.pathname);}
function credit(t){return t===1?1:t===2?0.5:t===3?0.25:0}
function creditMsg(t){return T(t===1?"Correct on the first try: full credit.":t===2?"Correct on the second try: 50% credit.":t===3?"Correct on the third try: 25% credit.":"Correct, with no credit this time.")}

/* multiple choice: must get it right to move on */
function mcq(host,id,q,opts,correct,explain,onDone){
  var tries=0,done=S.scores[id]!==undefined;
  var box=document.createElement("div");box.className="card q";box.innerHTML="<p><b>"+esc(q)+"</b></p>";
  var fb=document.createElement("div");
  opts.forEach(function(o,i){var b=document.createElement("button");b.className="opt";b.textContent=o;
    b.onclick=function(){if(done)return;tries++;
      if(i===correct){b.className="opt right";done=true;S.tries[id]=tries;S.scores[id]=credit(tries);save();fb.className="fb good";fb.textContent=(id.indexOf("bonus")===0?"":creditMsg(tries)+" ")+explain;onDone&&onDone();}
      else{b.className="opt wrong";b.disabled=true;fb.className="fb bad";fb.textContent=T(tries===1?"Not quite. Look again and try once more.":"Not quite. Keep trying: you need the right answer to move on.");}};
    box.appendChild(b);});
  box.appendChild(fb);host.appendChild(box);
  if(done){box.querySelectorAll(".opt")[correct].className="opt right";fb.className="fb good";fb.textContent=explain;if(onDone)setTimeout(onDone,0);}
  return box;
}
/* chain several mcqs: each appears after the last is right */
function chain(host,list,onAll){var i=0;function nx(){if(i>=list.length){onAll&&onAll();return}var q=list[i++];var d=document.createElement("div");host.appendChild(d);mcq(d,q[0],q[1],q[2],q[3],q[4],nx);}nx();}
/* sort: tap an item, then tap its group; Check scores each item by the check it was right on */
function sorter(host,id,items,groups,onDone){
  var st=S.answers[id]||{p:{},ok:{},n:0};S.answers[id]=st;var sel=null;
  var w=document.createElement("div");w.className="card";w.innerHTML='<div class="chips"></div><div class="bins">'+groups.map(function(g,gi){return '<div class="bin" data-g="'+gi+'"><h3>'+esc(g.t)+'</h3>'+(g.h?'<p class="hint">'+esc(g.h)+'</p>':'')+'<div class="pl"></div></div>'}).join("")+'</div><div class="row" style="margin-top:12px"><button class="btn chk">'+esc(T("Check my sort"))+'</button><span class="muted sm"></span></div><div class="sfb"></div>';
  host.appendChild(w);var pool=w.querySelector(".chips"),chk=w.querySelector(".chk"),msg=w.querySelector(".sm"),sfb=w.querySelector(".sfb");
  function draw(){pool.innerHTML="";w.querySelectorAll(".pl").forEach(function(p){p.innerHTML=""});
    items.forEach(function(it,i){if(st.p[i]==null){var b=document.createElement("button");b.className="chipbtn"+(sel===i?" sel":"");b.textContent=it.t;b.onclick=function(){sel=sel===i?null:i;draw()};pool.appendChild(b);}
      else{var d=document.createElement("div");d.className="placed"+(st.ok[i]?" ok":"");d.textContent=it.t;if(!st.ok[i]){d.title=T("Tap to take it back");d.onclick=function(e){e.stopPropagation();delete st.p[i];save();draw()}}w.querySelector('.bin[data-g="'+st.p[i]+'"] .pl').appendChild(d);}});
    var left=items.filter(function(it,i){return st.p[i]==null}).length;chk.disabled=left>0||allOk();msg.textContent=allOk()?"":left?left+" "+T("left to place"):"";}
  function allOk(){return items.every(function(it,i){return st.ok[i]})}
  w.querySelectorAll(".bin").forEach(function(b){b.onclick=function(){if(sel==null)return;st.p[sel]=+b.dataset.g;sel=null;save();draw()}});
  chk.onclick=function(){st.n++;var wrong=0;items.forEach(function(it,i){if(st.ok[i])return;if(st.p[i]===it.g){st.ok[i]=st.n}else{delete st.p[i];wrong++}});
    var sc=0;items.forEach(function(it,i){sc+=credit(st.ok[i]||9)});S.scores[id]=sc/items.length;S.tries[id]=st.n;save();
    if(wrong){sfb.className="fb bad";sfb.textContent=wrong+" "+T("went back to the pile. Read the clues and try again.")}else{sfb.className="fb good";sfb.innerHTML=esc(T("All sorted."))+" "+(st.explain||"");done()}draw();};
  function done(){if(w._d)return;w._d=1;onDone&&setTimeout(onDone,0)}
  draw();if(allOk()){sfb.className="fb good";sfb.textContent=T("All sorted.");done()}
}
function nextBtn(host,label,enabled){var b=document.createElement("button");b.className="btn";b.textContent=label||T("Next");b.disabled=!enabled;
  b.onclick=function(){S.step++;save();render();window.scrollTo(0,0)};host.appendChild(b);return b;}
function writeBox(host,key,prompt,min,ph){var c=document.createElement("div");c.className="wbx";c.innerHTML='<label><b>'+esc(prompt)+'</b></label><textarea maxlength="700"'+(ph?' placeholder="'+esc(ph)+'"':'')+'></textarea><div class="cnt"></div>';host.appendChild(c);
  var ta=c.querySelector("textarea"),cn=c.querySelector(".cnt");ta.value=S.answers[key]||"";
  function up(){var n=ta.value.trim().length;cn.textContent=n>=min?"✓":T("Write at least")+" "+min+" "+T("characters")+" ("+n+")";cn.className="cnt"+(n>=min?" ok":"")}
  ta.addEventListener("input",function(){S.answers[key]=ta.value;save();up();host.dispatchEvent(new Event("wchange"))});up();return ta;}
/* wait until all write boxes in host reach their minimums */
function gate(host,btn,boxes){function ok(){btn.disabled=!boxes.every(function(b){return b[0].value.trim().length>=b[1]})}host.addEventListener("wchange",ok);ok();}
function head(app,eyebrow,title,html){var d=document.createElement("div");d.className="card";d.innerHTML='<div class="eyebrow">'+esc(eyebrow)+'</div><h2>'+esc(title)+'</h2>'+(html||"");app.appendChild(d);return d;}
function alertBox(msg){var d=document.createElement("div");d.className="fb bad";d.textContent=msg;$("app").appendChild(d);setTimeout(function(){d.remove()},3500);}

function stepStart(app){
  app.innerHTML='<section class="hero"><div class="eyebrow">Health · '+esc(C.unit)+'</div><h1>'+esc(C.title)+'</h1><p class="lead">'+C.intro+'</p></section>'+
  '<div class="card"><label for="nm"><b>Your first and last name</b></label><div class="row" style="margin-top:8px"><input type="text" id="nm" maxlength="60" style="max-width:340px"><button class="btn" id="go">Start</button></div>'+
  '<p class="muted" style="font-size:14px;margin-top:10px">Your work saves on this Chromebook. If you leave, open the same link on the same Chromebook to pick up where you left off. Everyone in this activity is fictional, and nothing asks about your own mental health. At the end you will download your results card and turn it in.</p></div>';
  $("nm").value=S.name||"";
  $("go").onclick=function(){var n=$("nm").value.trim();if(n.length<3||n.indexOf(" ")<0){alertBox(T("Please type your first and last name."));return;}S.name=n;S.started=S.started||Date.now();S.step=1;save();render();};
}
function stepChallenge(app){var CH=C.challenge||[];
  app.innerHTML='<div class="card"><div class="eyebrow">Bonus round</div><h2>\u2605 Challenge questions</h2><p>These are harder on purpose. They <b>can\u2019t lower your grade</b>. Each one you get right adds a star to your results card. Answer as many as you like, or skip straight to your results.</p><div id="chs"></div></div><div id="chq"></div><div id="chn"></div>';
  var sk=nextBtn($("chs"),T("Skip the challenge: see my results"),true);sk.className="btn alt";var n=0;
  CH.forEach(function(q,i){mcq($("chq"),"bonus"+i,q[0],q[1],q[2],q[3],function(){n++;if(n===CH.length){sk.style.display="none";nextBtn($("chn"),T("See my results"),true)}})});}
function stepResults(app){
  var ids=C.scoreIds,tot=0;ids.forEach(function(k){tot+=(S.scores[k]||0)});var pct=Math.round(tot/ids.length*100);
  S.finished=S.finished||Date.now();save();
  var mins=Math.max(1,Math.round((S.finished-(S.started||S.finished))/60000));
  var code=hashStr(S.name.toLowerCase()+"|"+C.tag+"|"+pct+"|"+S.finished);
  var ks=ids.filter(function(k){return S.tries[k]}),first=ks.filter(function(k){return S.tries[k]===1}).length;
  var CH=C.challenge||[],stars=CH.reduce(function(a,q,i){return a+(S.scores["bonus"+i]>0?1:0)},0);
  var A=+(localStorage.getItem("attempts:"+location.pathname)||1);
  var extra=(C.extra?C.extra(S):[]).map(function(x){return '<div>'+esc(T(x[0]))+': <b>'+esc(x[1])+'</b></div>'}).join("");
  app.innerHTML='<div class="res"><div class="eyebrow">Health · '+esc(C.unit)+'</div><h2>'+esc(C.title)+' Results</h2><div class="stamp">COMPLETE</div>'+
  '<p style="font-size:22px;margin:6px 0"><b>'+esc(S.name)+'</b></p><p class="big" style="margin:0">'+pct+'%</p>'+
  '<div class="grid">'+extra+'<div>Right on the first try: <b>'+first+' of '+ks.length+'</b></div><div>Challenge bonus: <b>'+"\u2605".repeat(stars)+"\u2606".repeat(CH.length-stars)+'</b> '+stars+' of '+CH.length+' (not part of the score)</div><div>Time: <b>'+mins+' min</b></div>'+(A>1?'<div>Attempt: <b>'+A+'</b></div>':'')+'<div>Finished: <b>'+new Date(S.finished).toLocaleString()+'</b></div></div>'+
  '<p class="muted" style="font-size:13px;margin:6px 0 0">Scoring: questions count 100% on the first try, 50% on the second, 25% on the third and 0% after that.</p>'+
  '<p>Completion code <span class="code">'+code+'</span></p><div class="wa"><div class="wah">My written answers</div><div class="wat"></div></div></div>'+
  '<div class="card"><p><b>To turn in:</b> press <b>Download screenshot</b> and upload the image file to this assignment in Schoology. It shows your score, completion code and written answers. (You can also take your own screenshot of the card above.)</p><button class="btn" id="dl">Download screenshot</button> <button class="btn alt" id="cp">Copy my written answers</button> <span class="muted" id="cpd"></span></div>'+
  '<div class="card"><p><b>Want a better score?</b> You can try again from the beginning. Your answers on this attempt will be erased, so download or screenshot this card first if you want to keep it.</p><button class="btn" id="again">Try again from the start</button> <span class="muted" id="againm"></span></div>';
  var WA=(C.written||[]).map(function(w){return T(w[1])+" "+(S.answers[w[0]]||"")}).join("\n\n");
  app.querySelector(".wat").textContent=WA;
  var t=T(C.title)+" ("+C.tag+") — "+S.name+"\n"+T("Score:")+" "+pct+"%  "+T("Code:")+" "+code+"\n\n"+WA;
  $("dl").onclick=function(){saveCardPNG(app.querySelector(".res"),S.name,C.tag)};
  $("cp").onclick=function(){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){$("cpd").textContent=T("Copied.")},function(){$("cpd").textContent=T("Couldn't copy automatically; select and copy the text below.");var ta=document.createElement("textarea");ta.value=t;app.appendChild(ta);});};
  var armed=false;$("again").onclick=function(){if(!armed){armed=true;this.textContent=T("Yes, erase and start over");$("againm").textContent=T("Click again to confirm.");return}
    try{localStorage.setItem("attempts:"+location.pathname,A+1)}catch(e){}location.href=location.pathname+"?reset"};
}
function saveCardPNG(el,name,tag){
  var W=1000,P=48,cv=document.createElement("canvas"),x=cv.getContext("2d"),cs=getComputedStyle(document.documentElement);
  var ac=(cs.getPropertyValue("--accent")||"#2f7d8c").trim(),dk=(cs.getPropertyValue("--deep")||"#1f3b57").trim();
  var FB='"Libre Franklin",Arial,sans-serif',FD=(cs.getPropertyValue("--font-display")||"Georgia,serif").trim();
  var raw=el.innerText.split("\n").map(function(l){return l.replace(/\s+$/,"")}),items=[],inWA=false;
  raw.forEach(function(l,i){
    if(!l.trim()){if(inWA)items.push({t:"",f:"400 20px "+FB,h:12});return;}
    if(l===T("My written answers")||l==="My written answers"){inWA=true;items.push({t:l,f:"700 24px "+FB,h:44,c:ac,gap:18});return;}
    if(i===0&&!inWA){items.push({t:l.toUpperCase(),f:"700 17px "+FB,h:30,c:ac});return;}
    if(/Results$|Resultados$/.test(l)&&!inWA){items.push({t:l,f:"700 36px "+FD,h:54,c:dk});return;}
    if(/COMPLETE|COMPLETADO/.test(l)&&!inWA){items.push({t:"✓ "+l,f:"800 20px "+FB,h:34,c:ac});return;}
    if(/^\d+%$/.test(l)&&!inWA){items.push({t:l,f:"700 72px "+FD,h:86,c:dk});return;}
    items.push({t:l,f:(inWA?"400 21px ":"500 22px ")+FB,h:inWA?30:34});
  });
  function wrap(it){x.font=it.f;var out=[],words=it.t.split(" "),line="";words.forEach(function(w){var tryl=line?line+" "+w:w;if(x.measureText(tryl).width>W-2*P&&line){out.push(line);line=w}else line=tryl});out.push(line);return out;}
  var lines=[];items.forEach(function(it){if(it.gap)lines.push({t:"",f:it.f,h:it.gap});wrap(it).forEach(function(t){lines.push({t:t,f:it.f,h:it.h,c:it.c})})});
  var H=P+20+lines.reduce(function(a,l){return a+l.h},0)+P+30;cv.width=W*2;cv.height=H*2;x.scale(2,2);
  x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle=dk;x.fillRect(0,0,W,12);x.fillStyle=ac;x.fillRect(0,12,W,4);
  var y=P+20;lines.forEach(function(l){x.font=l.f;x.fillStyle=l.c||"#141d29";y+=l.h;x.fillText(l.t,P,y-8)});
  x.font="400 15px "+FB;x.fillStyle="#6b7785";x.fillText("Saved "+new Date().toLocaleString()+" · "+location.href.split("?")[0],P,H-24);
  cv.toBlob(function(b){var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=((name||"student").replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"")||"student")+"-"+tag+"-results.png";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000);},"image/png");
}
var STEPS=[stepStart].concat(C.steps,[stepChallenge,stepResults]);
function render(){var app=$("app");app.innerHTML="";S.step=Math.min(S.step,STEPS.length-1);
  $("prog").style.width=Math.round(S.step/(STEPS.length-1)*100)+"%";$("who").textContent=S.name||"";STEPS[S.step](app);if(window.TALK)TALK.at(S.step,app);
  var nav=document.createElement("div");nav.className="navb";if(S.step>0&&S.step<STEPS.length-1){var b=document.createElement("button");b.className="btn alt";b.textContent="◀ "+T("Back");b.onclick=function(){S.step--;save();render();scrollTo(0,0)};nav.appendChild(b);app.appendChild(nav);}}
window.U2={S:function(){return S},save:save,esc:esc,T:T,shuffle:shuffle,mcq:mcq,chain:chain,sorter:sorter,nextBtn:nextBtn,writeBox:writeBox,gate:gate,head:head,$:$,alertBox:alertBox,render:function(){render()}};
document.addEventListener("DOMContentLoaded",function(){
  var h=document.createElement("div");h.className="help";h.innerHTML=C.help||'<b>Need help now?</b> Call or text <b>988</b> any time · Text <b>HOME</b> to <b>741741</b> · Delaware youth crisis line <b>1-800-969-4357</b> · In danger: <b>911</b> · Or talk to your counselor or teacher.';
  document.body.appendChild(h);render();});
})();
