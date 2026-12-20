/* Unit 8 sim engine. A day page sets window.SIM = {...} and loads this file.
   Same rules as the Unit 4/5 sims: keep trying until right (1st try 100%, 2nd 50%, 3rd 25%, then 0),
   bonus challenge questions that never change the score, Try again from the start, Download screenshot. */
(function(){
"use strict";
var C=window.SIM,$=function(id){return document.getElementById(id)};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]});}
function md(s){return esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");}
function hashStr(t){var h=5381;for(var i=0;i<t.length;i++){h=((h<<5)+h+t.charCodeAt(i))>>>0;}return ("000000"+h.toString(36).toUpperCase()).slice(-6);}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
var KEY=C.key,fresh=function(){return {step:0,name:"",scores:{},tries:{},answers:{},ord:{}}};
var S=load()||fresh();
function load(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
var AK="attempts:"+location.pathname,A=1;try{A=+(localStorage.getItem(AK)||1)}catch(e){}
if(location.search.indexOf("reset")>-1){try{localStorage.removeItem(KEY)}catch(e){}S=fresh();if(history.replaceState)history.replaceState(null,"",location.pathname);}
function credit(t){return t===1?1:t===2?0.5:t===3?0.25:0}
function creditMsg(t){return t===1?"Correct on the first try: full credit. ":t===2?"Correct on the second try: 50% credit. ":t===3?"Correct on the third try: 25% credit. ":"Correct, with no credit this time. "}

function mcq(host,id,q,opts,correct,explain,onDone,grid){
  var tries=0,done=S.scores[id]!==undefined;
  var box=document.createElement("div");box.className="card";
  box.innerHTML="<p><b>"+md(q)+"</b></p>";
  var wrap=document.createElement("div");if(grid)wrap.className="opts2";box.appendChild(wrap);
  if(!grid){var seed=0;for(var z=0;z<id.length;z++)seed=(seed*31+id.charCodeAt(z))>>>0;var perm=opts.map(function(o,i){return i});
    for(var k=perm.length-1;k>0;k--){seed=(seed*1103515245+12345)>>>0;var j=seed%(k+1),t=perm[k];perm[k]=perm[j];perm[j]=t;}
    opts=perm.map(function(i){return opts[i]});correct=perm.indexOf(correct);}
  var fb=document.createElement("div");
  opts.forEach(function(o,i){
    var b=document.createElement("button");b.className="opt";b.textContent=o;
    b.onclick=function(){
      if(done)return;tries++;
      if(i===correct){b.className="opt right";done=true;S.tries[id]=tries;S.scores[id]=credit(tries);save();
        fb.className="fb good";fb.textContent=creditMsg(tries)+explain;onDone&&onDone();}
      else{b.className="opt wrong";b.disabled=true;fb.className="fb bad";fb.textContent=tries===1?"Not quite. Look again and try once more.":"Not quite. Keep trying: you need the right answer to move on.";}
    };
    wrap.appendChild(b);
  });
  box.appendChild(fb);host.appendChild(box);
  if(done){wrap.querySelectorAll(".opt")[correct].className="opt right";fb.className="fb good";fb.textContent=explain;if(onDone)setTimeout(onDone,0);}
}
function orderTask(host,o,onDone){
  var id=o.id,done=S.scores[id]!==undefined,tries=S.ord[id]||0,pick=[];
  var mix=shuffle(o.items.map(function(t,i){return i}));
  var box=document.createElement("div");box.className="card";
  box.innerHTML='<p><b>'+md(o.prompt)+'</b></p><p class="muted" style="font-size:15px">Tap the steps in order. Tap <b>Start over</b> to clear your list.</p><div class="ord"></div><div class="picked"></div><div class="row"><button class="btn" disabled>Check my order</button><button class="btn alt">Start over</button></div><div class="ofb"></div>';
  host.appendChild(box);
  var ord=box.querySelector(".ord"),pk=box.querySelector(".picked"),chk=box.querySelectorAll(".btn")[0],clr=box.querySelectorAll(".btn")[1],fb=box.querySelector(".ofb");
  function draw(){
    ord.innerHTML="";mix.forEach(function(i){var b=document.createElement("button");b.innerHTML='<i>'+(pick.indexOf(i)>-1?pick.indexOf(i)+1:"·")+'</i><span>'+esc(o.items[i])+'</span>';if(pick.indexOf(i)>-1)b.className="used";
      b.onclick=function(){if(done||pick.indexOf(i)>-1)return;pick.push(i);draw();};ord.appendChild(b);});
    pk.innerHTML=pick.map(function(i,k){return '<div>'+(k+1)+'. '+esc(o.items[i])+'</div>'}).join("");
    chk.disabled=done||pick.length<o.items.length;
  }
  chk.onclick=function(){if(done)return;tries++;S.ord[id]=tries;save();
    var ok=pick.every(function(v,k){return v===k});
    pk.querySelectorAll("div").forEach(function(d,k){d.className=pick[k]===k?"ok":"no"});
    if(ok){done=true;S.tries[id]=tries;S.scores[id]=credit(tries);save();fb.className="fb good";fb.textContent=creditMsg(tries)+o.why;chk.disabled=true;onDone&&onDone();}
    else{var n=pick.filter(function(v,k){return v===k}).length;fb.className="fb bad";fb.textContent=n+" of "+o.items.length+" are in the right spot (green). Tap Start over and try again.";}};
  clr.onclick=function(){if(done)return;pick=[];fb.textContent="";fb.className="ofb";draw();};
  if(done){pick=o.items.map(function(t,i){return i});draw();pk.querySelectorAll("div").forEach(function(d){d.className="ok"});fb.className="fb good";fb.textContent=o.why;chk.disabled=true;if(onDone)setTimeout(onDone,0);}else draw();
}
function writeTask(host,w,onDone){
  var box=document.createElement("div");box.className="card";
  box.innerHTML='<p><b>'+md(w.prompt)+'</b></p>'+(w.hint?'<p class="muted" style="font-size:15px">'+md(w.hint)+'</p>':'')+'<textarea maxlength="800"></textarea><p class="muted" style="font-size:13px;margin:4px 0 0">At least '+(w.min||40)+' characters.</p>';
  host.appendChild(box);var ta=box.querySelector("textarea");ta.value=S.answers[w.id]||"";
  function chk(){var ok=ta.value.trim().length>=(w.min||40);if(ok)onDone&&onDone();return ok}
  ta.oninput=function(){S.answers[w.id]=ta.value;save();chk()};setTimeout(chk,0);
}
function nextBtn(host,label,enabled){
  var b=document.createElement("button");b.className="btn";b.textContent=label||"Next";b.disabled=!enabled;
  b.onclick=function(){S.step++;save();render();window.scrollTo(0,0)};host.appendChild(b);return b;
}
function figure(f){var h='<div class="fig"><img src="'+esc(f.src)+'" alt="'+esc(f.alt||"")+'">';(f.markers||[]).forEach(function(m,i){h+='<b style="left:'+(m.x/f.w*100)+'%;top:'+(m.y/f.h*100)+'%">'+(i+1)+'</b>'});return h+'</div>';}

/* A part = one screen: lead text (+ figure), then questions one at a time, then an order task, then a writing task. */
function stepPart(app,pi){
  var P=C.parts[pi];
  app.innerHTML='<div class="card lead"><div class="eyebrow">Part '+(pi+1)+' of '+C.parts.length+' · '+esc(P.name)+'</div><h2>'+md(P.h)+'</h2>'+(P.lead||"")+(P.fig?figure(P.fig):"")+'</div><div id="pq"></div><div id="pn"></div>';
  var host=$("pq"),tasks=[];
  (P.qs||[]).forEach(function(q,k){tasks.push(function(d,next){mcq(d,"p"+pi+"_"+k,q[0],q[1],q[2],q[3],next,q[4])})});
  if(P.order)tasks.push(function(d,next){orderTask(d,P.order,next)});
  if(P.write)tasks.push(function(d,next){writeTask(d,P.write,next)});
  var shown=0;
  function show(k){if(k<shown)return;shown=k+1;
    if(k>=tasks.length){if(!$("pnb"))nextBtn($("pn"),pi+1<C.parts.length?"Next part":"Finish",true).id="pnb";return;}
    var d=document.createElement("div");host.appendChild(d);var fired=false;tasks[k](d,function(){if(fired)return;fired=true;show(k+1)});}
  show(0);
}
function partScore(pi){var P=C.parts[pi],ids=(P.qs||[]).map(function(q,k){return "p"+pi+"_"+k});if(P.order)ids.push(P.order.id);if(!ids.length)return null;
  return ids.reduce(function(a,id){return a+(S.scores[id]||0)},0)/ids.length;}
function alertBox(msg){var d=document.createElement("div");d.className="fb bad";d.textContent=msg;$("app").appendChild(d);setTimeout(function(){d.remove()},3500);}
function stepStart(app){
  app.innerHTML='<section class="hero"><div class="eyebrow">'+esc(C.unitLine)+'</div><h1>'+esc(C.title)+'</h1><p>'+md(C.intro)+'</p></section>'+
  '<div class="card"><label for="nm"><b>Your first and last name</b></label><div class="row" style="margin-top:8px"><input type="text" id="nm" maxlength="60" style="max-width:340px"><button class="btn" id="go">Start</button></div>'+
  '<p class="muted" style="font-size:14px;margin-top:10px">Your work saves on this Chromebook. Keep trying until each answer is right; your first try counts most. At the end you will download a screenshot of your results card for Schoology.</p></div>';
  $("nm").value=S.name||"";
  $("go").onclick=function(){var n=$("nm").value.trim();if(n.length<3||n.indexOf(" ")<0){alertBox("Please type your first and last name.");return;}S.name=n;S.started=S.started||Date.now();S.step=1;save();render();};
}
function stepChallenge(app){
  app.innerHTML='<div class="card"><div class="eyebrow">Bonus round</div><h2>★ Challenge questions</h2><p>These are harder on purpose. They <b>can’t lower your grade</b>. Each one you get right adds a star to your results card. Answer as many as you like, or skip straight to your results.</p><div id="chs"></div></div><div id="chq"></div><div id="chn"></div>';
  var sk=nextBtn($("chs"),"Skip the challenge: see my results",true);sk.className="btn alt";var n=0;
  C.challenge.forEach(function(q,i){mcq($("chq"),"bonus"+i,q[0],q[1],q[2],q[3],function(){n++;if(n===C.challenge.length){sk.style.display="none";nextBtn($("chn"),"See my results",true)}})});
}
function stepResults(app){
  var parts=C.parts.map(function(p,i){return [p.name,partScore(i)]}).filter(function(x){return x[1]!==null});
  var pct=Math.round(parts.reduce(function(a,x){return a+x[1]},0)/parts.length*100);
  S.finished=S.finished||Date.now();save();
  var mins=Math.max(1,Math.round((S.finished-(S.started||S.finished))/60000));
  var code=hashStr(S.name.toLowerCase()+"|"+C.tag+"|"+pct+"|"+S.finished);
  var ks=Object.keys(S.tries).filter(function(k){return k.indexOf("bonus")!==0}),f=ks.filter(function(k){return S.tries[k]===1}).length;
  var stars=(C.challenge||[]).reduce(function(a,q,i){return a+(S.scores["bonus"+i]>0?1:0)},0);
  var wa=[];C.parts.forEach(function(p){if(p.write&&S.answers[p.write.id])wa.push(p.write.label+": "+S.answers[p.write.id].trim())});
  app.innerHTML='<div class="res"><div class="eyebrow">'+esc(C.unitLine)+'</div><h2>'+esc(C.title)+' Results</h2><div class="stamp">COMPLETE</div>'+
  '<p style="font-size:22px;margin:6px 0"><b>'+esc(S.name)+'</b></p><p class="big" style="margin:0">'+pct+'%</p>'+
  '<div class="grid">'+parts.map(function(x){return '<div>'+esc(x[0])+': <b>'+Math.round(x[1]*100)+'%</b></div>'}).join("")+
  '<div>Time: <b>'+mins+' min</b></div><div>Right on the first try: <b>'+f+' of '+ks.length+'</b></div>'+
  (C.challenge?'<div>Challenge bonus: <b>'+"★".repeat(stars)+"☆".repeat(C.challenge.length-stars)+'</b> '+stars+' of '+C.challenge.length+' (not part of the score)</div>':'')+
  (A>1?'<div>Attempt: <b>'+A+'</b></div>':'')+'</div>'+
  '<p class="muted" style="font-size:13px;margin:6px 0 0">Scoring: questions count 100% on the first try, 50% on the second, 25% on the third and 0% after that.</p>'+
  '<p>Completion code <span class="code">'+code+'</span></p>'+
  (wa.length?'<div class="wa"><div class="wah">My written answers</div><div class="wat">'+esc(wa.join("\n\n"))+'</div></div>':'')+'</div>'+
  '<div class="card"><p><b>To turn in:</b> press <b>Download screenshot</b> and upload the image file to this assignment in Schoology. It shows your score, completion code and written answers. (You can also take your own screenshot of the card above.)</p><button class="btn" id="dl">Download screenshot</button></div>'+
  '<div class="card"><p><b>Want a better score?</b> You can try again from the beginning. Your answers on this attempt will be erased, so download or screenshot this card first if you want to keep it.</p><button class="btn alt" id="again">Try again from the start</button> <span class="muted" id="againm"></span></div>';
  $("dl").onclick=function(){saveCardPNG(app.querySelector(".res"),S.name,C.tag)};
  var armed=false;$("again").onclick=function(){if(!armed){armed=true;this.textContent="Yes, erase and start over";$("againm").textContent="Click again to confirm.";return}
    try{localStorage.setItem(AK,A+1)}catch(e){}location.href=location.pathname+"?reset"};
}
function saveCardPNG(el,name,tag){
  var W=1000,P=48,cv=document.createElement("canvas"),x=cv.getContext("2d"),cs=getComputedStyle(document.documentElement);
  var BR=(cs.getPropertyValue("--brand")||"#0f9fa8").trim(),OK=(cs.getPropertyValue("--ok")||"#1f8a5b").trim(),AC=(cs.getPropertyValue("--accent")||"#f6b93b").trim();
  var FB='"Libre Franklin",Arial,sans-serif',FD='"Space Grotesk",Arial,sans-serif';
  var raw=el.innerText.split("\n").map(function(l){return l.replace(/\s+$/,"")}),items=[],inWA=false,first=true;
  raw.forEach(function(l){
    if(!l.trim()){if(inWA)items.push({t:"",f:"400 20px "+FB,h:12});return;}
    if(/^(My written answers|Mis respuestas escritas)$/.test(l)){inWA=true;items.push({t:l,f:"700 24px "+FB,h:44,c:BR,gap:18});return;}
    if(first&&!inWA){first=false;items.push({t:l.toUpperCase(),f:"700 17px "+FB,h:30,c:BR});return;}
    if(/(Results|Resultados)/.test(l)&&!inWA&&items.length<3){items.push({t:l,f:"700 36px "+FD,h:54,c:BR});return;}
    if(/^(COMPLETE|COMPLETADO)$/.test(l)&&!inWA){items.push({t:"✓ "+l,f:"800 20px "+FB,h:34,c:OK});return;}
    if(/^\d+%$/.test(l)&&!inWA){items.push({t:l,f:"700 72px "+FD,h:86,c:BR});return;}
    items.push({t:l,f:(inWA?"400 21px ":"500 22px ")+FB,h:inWA?30:34,c:"#141d29"});
  });
  function wrap(it){x.font=it.f;var out=[],words=it.t.split(" "),line="";
    words.forEach(function(w){var t=line?line+" "+w:w;if(x.measureText(t).width>W-2*P&&line){out.push(line);line=w}else line=t});out.push(line);return out;}
  var lines=[];items.forEach(function(it){if(it.gap)lines.push({t:"",f:it.f,h:it.gap});wrap(it).forEach(function(t){lines.push({t:t,f:it.f,h:it.h,c:it.c})})});
  var H=P+20+lines.reduce(function(a,l){return a+l.h},0)+P+30;
  cv.width=W*2;cv.height=H*2;x.scale(2,2);
  x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle=BR;x.fillRect(0,0,W,12);x.fillStyle=AC;x.fillRect(0,12,W,4);
  var y=P+20;lines.forEach(function(l){x.font=l.f;x.fillStyle=l.c||"#141d29";y+=l.h;x.fillText(l.t,P,y-8)});
  x.font="400 15px "+FB;x.fillStyle="#6b7785";x.fillText("Saved "+new Date().toLocaleString()+" · "+location.href.split("?")[0],P,H-24);
  cv.toBlob(function(b){var a=document.createElement("a");a.href=URL.createObjectURL(b);
    a.download=((name||"student").replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"")||"student")+"-"+tag+"-results.png";
    document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000);},"image/png");
}
var STEPS=[stepStart].concat(C.parts.map(function(p,i){return function(app){stepPart(app,i)}}));
if(C.challenge&&C.challenge.length)STEPS.push(stepChallenge);
STEPS.push(stepResults);
function render(){
  var app=$("app");app.innerHTML="";if(S.step>=STEPS.length)S.step=STEPS.length-1;
  $("prog").style.width=Math.round(S.step/(STEPS.length-1)*100)+"%";
  $("who").textContent=S.name||"";
  STEPS[S.step](app);if(window.TALK)TALK.at(S.step,app);
}
window.SIM8={render:render,state:function(){return S}};
render();
})();
