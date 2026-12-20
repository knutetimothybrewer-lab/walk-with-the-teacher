/* Shared engine for Unit 6 sims. A page defines CFG, its step functions and CH (2+ bonus questions), then calls startSim([...steps]).
   Scoring: multiple choice counts 100% on the first try, 50% on the second, 25% on the third, 0 after; the right answer is still needed to move on.
   Sorts score the share right on the first check. Bonus challenge questions never change the score. */
"use strict";
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]});}
function hashStr(t){var h=5381;for(var i=0;i<t.length;i++){h=((h<<5)+h+t.charCodeAt(i))>>>0;}return ("000000"+h.toString(36).toUpperCase()).slice(-6);}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
var S,STEPS=[],CFG=window.CFG||{},CH=[];
function blank(){return {step:0,name:"",scores:{},answers:{}}}
function load(){try{return JSON.parse(localStorage.getItem(CFG.key))}catch(e){return null}}
function save(){try{localStorage.setItem(CFG.key,JSON.stringify(S))}catch(e){}}

/* Scored multiple choice */
function mcq(host,id,q,opts,correct,explain,onDone){
  var tries=0,done=S.scores[id]!==undefined;
  var box=document.createElement("div");box.className="card";
  box.innerHTML="<p><b>"+esc(q)+"</b></p>";
  var fb=document.createElement("div");
  opts.forEach(function(o,i){
    var b=document.createElement("button");b.className="opt";b.textContent=o;
    b.onclick=function(){
      if(done)return;tries++;
      if(i===correct){b.className="opt right";done=true;S.tries=S.tries||{};S.tries[id]=tries;S.scores[id]=tries===1?1:tries===2?0.5:tries===3?0.25:0;save();
        fb.className="fb good";fb.innerHTML=(tries===1?"Correct on the first try: full credit. ":tries===2?"Correct on the second try: 50% credit. ":tries===3?"Correct on the third try: 25% credit. ":"Correct, with no credit this time. ")+esc(explain);onDone&&onDone();}
      else{b.className="opt wrong";b.disabled=true;fb.className="fb bad";fb.textContent=tries===1?"Not quite. Look again and try once more.":"Not quite. Keep trying: you need the right answer to move on.";}
    };
    box.appendChild(b);
  });
  box.appendChild(fb);host.appendChild(box);
  if(done){box.querySelectorAll(".opt")[correct].className="opt right";fb.className="fb good";fb.textContent=explain;if(onDone)setTimeout(onDone,0);}
  return box;
}
/* Sort items into categories. items: [[text, correctIndex, why]] */
function sortQ(host,id,intro,items,cats,explain,onDone){
  var A=S.answers[id]=S.answers[id]||{},done=S.scores[id]!==undefined;
  var box=document.createElement("div");box.className="card";
  box.innerHTML="<p><b>"+intro+"</b></p>";
  items.forEach(function(it,i){
    var r=document.createElement("div");r.className="srow";
    r.innerHTML='<div class="sitem">'+esc(it[0])+'</div>';
    var g=document.createElement("div");g.className="row";
    cats.forEach(function(c,k){var b=document.createElement("button");b.className="seg"+(A[i]===k?" on":"");b.textContent=c;
      b.onclick=function(){if(done)return;A[i]=k;save();g.querySelectorAll(".seg").forEach(function(x,j){x.className="seg"+(j===k?" on":"")});};g.appendChild(b);});
    r.appendChild(g);var why=document.createElement("div");why.className="why";r.appendChild(why);box.appendChild(r);
  });
  var cb=document.createElement("button");cb.className="btn";cb.textContent="Check my sort";box.appendChild(cb);
  var fb=document.createElement("div");box.appendChild(fb);host.appendChild(box);
  function show(){var right=0;box.querySelectorAll(".srow").forEach(function(r,i){var ok=A[i]===items[i][1];if(ok)right++;
      r.className="srow "+(ok?"ok":"no");r.querySelector(".why").innerHTML=(ok?"✓ ":"✗ Answer: <b>"+esc(cats[items[i][1]])+"</b>. ")+esc(items[i][2]||"");});
    cb.disabled=true;fb.className="fb good";fb.innerHTML="You sorted <b>"+right+" of "+items.length+"</b> correctly. "+esc(explain||"");return right;}
  cb.onclick=function(){if(Object.keys(A).length<items.length){fb.className="fb bad";fb.textContent="Sort every item first.";return;}
    var r=show();S.scores[id]=r/items.length;done=true;save();onDone&&onDone();};
  if(done){show();onDone&&onDone();}
}
/* Unscored vote with a reveal (used for the online Four Corners and Legal or Not?). items: [[statement, answerLabel, explanation]] */
function voteQ(host,id,items,choices,onDone){
  var A=S.answers[id]=S.answers[id]||{};
  items.forEach(function(it,i){var c=document.createElement("div");c.className="card";
    c.innerHTML='<p><b>'+(i+1)+'. “'+esc(it[0])+'”</b></p><div class="vote"></div><div class="reveal" hidden></div>';
    var v=c.querySelector(".vote"),rv=c.querySelector(".reveal");
    function reveal(){rv.hidden=false;rv.innerHTML='<b>'+esc(it[1])+'.</b> '+it[2];}
    choices.forEach(function(ch,k){var b=document.createElement("button");b.className="seg"+(A[i]===k?" on":"");b.textContent=ch;
      b.onclick=function(){A[i]=k;save();v.querySelectorAll(".seg").forEach(function(x,j){x.className="seg"+(j===k?" on":"")});reveal();if(window.__gate)window.__gate();};v.appendChild(b)});
    if(A[i]!==undefined)reveal();host.appendChild(c);});
  return function(){return Object.keys(A).length>=items.length};
}
/* Written response with a minimum length */
function writeQ(host,key,prompt,min,onOk){
  var c=document.createElement("div");c.className="card";
  c.innerHTML='<p><b>'+prompt+'</b></p><textarea maxlength="900"></textarea><div class="muted cnt" style="font-size:14px"></div>';
  host.appendChild(c);var ta=c.querySelector("textarea"),cnt=c.querySelector(".cnt");ta.value=S.answers[key]||"";
  function upd(){var n=ta.value.trim().length;cnt.textContent=n>=min?"✓ Saved":"Write at least "+min+" characters ("+n+" so far).";}
  var fired=false;function chk(){upd();if(!fired&&ta.value.trim().length>=min){fired=true;onOk&&onOk();}}
  ta.oninput=function(){S.answers[key]=ta.value;save();chk();if(window.__gate)window.__gate();};
  chk();return ta;
}
function nextBtn(host,label,enabled){
  var b=document.createElement("button");b.className="btn";b.textContent=label||"Next";b.disabled=!enabled;
  b.onclick=function(){S.step++;save();render();window.scrollTo(0,0)};host.appendChild(b);return b;
}
function gateNext(host,test,label){var b=nextBtn(host,label,test());window.__gate=function(){b.disabled=!test()};return b;}
function alertBox(msg){var o=$("alertMsg");if(o)o.remove();var d=document.createElement("div");d.id="alertMsg";d.className="fb bad";d.setAttribute("role","alert");d.textContent=msg;$("app").appendChild(d);setTimeout(function(){d.remove()},3500);}

function render(){
  var app=$("app");app.innerHTML="";window.__gate=null;
  S.maxStep=Math.max(S.maxStep||0,S.step);
  $("prog").style.width=Math.round(S.step/(STEPS.length-1)*100)+"%";
  $("who").textContent=S.name||"";
  STEPS[S.step](app);if(window.TALK)TALK.at(S.step,app);
  var last=STEPS.length-1;
  if(S.step>=2&&S.step<last){
    var nv=document.createElement("div");nv.className="row nav";
    var bk=document.createElement("button");bk.className="btn alt";bk.textContent="← Back";
    bk.onclick=function(){S.step--;save();render();window.scrollTo(0,0)};
    var fw=document.createElement("button");fw.className="btn alt";fw.textContent="Forward →";fw.style.visibility=S.step<S.maxStep?"visible":"hidden";
    fw.onclick=function(){if(S.step<S.maxStep){S.step++;save();render();window.scrollTo(0,0)}};
    nv.appendChild(bk);nv.appendChild(fw);app.insertBefore(nv,app.firstChild);}
}
function stepStart(app){
  app.innerHTML='<section class="hero"><div class="eyebrow">'+esc(CFG.eyebrow)+'</div><h1>'+esc(CFG.title)+'</h1>'+
  '<p class="muted" style="font-size:19px;max-width:62ch">'+CFG.intro+'</p></section>'+
  '<div class="card"><label for="nm"><b>Your first and last name</b></label><div class="row" style="margin-top:8px"><input type="text" id="nm" maxlength="60" style="max-width:340px"><button class="btn" id="go">Start</button></div>'+
  '<p class="muted" style="font-size:14px;margin-top:10px">Your work saves on this Chromebook. At the end you will download a picture of your results card and upload it to Schoology.</p></div>';
  $("nm").value=S.name||"";
  $("go").onclick=function(){var n=$("nm").value.trim();if(n.length<3||n.indexOf(" ")<0){alertBox("Please type your first and last name.");return;}S.name=n;S.started=S.started||Date.now();S.step=1;save();render();};
}
function stepChallenge(app){
  app.innerHTML='<div class="card"><div class="eyebrow">Bonus round</div><h2>★ Challenge questions</h2><p>These are harder on purpose. They <b>can’t lower your grade</b>. Each one you get right adds a star to your results card. Answer as many as you like, or skip straight to your results.</p><div id="chs"></div></div><div id="chq"></div><div id="chn"></div>';
  var sk=nextBtn($("chs"),"Skip the challenge: see my results",true);sk.className="btn alt";var n=0;
  CH.forEach(function(q,i){mcq($("chq"),"bonus"+i,q[0],q[1],q[2],q[3],function(){n++;if(n===CH.length){sk.style.display="none";if(!$("chn").firstChild)nextBtn($("chn"),"See my results",true)}})});
}
function stepResults(app){
  var ids=CFG.scored,tot=0;ids.forEach(function(k){tot+=(S.scores[k]||0)});var pct=Math.round(tot/ids.length*100);
  S.finished=S.finished||Date.now();save();
  var mins=Math.max(1,Math.round((S.finished-(S.started||S.finished))/60000));
  var code=hashStr(S.name.toLowerCase()+"|"+CFG.tag+"|"+pct+"|"+S.finished);
  var grid=CFG.parts.map(function(p){var t=0;p[1].forEach(function(k){t+=(S.scores[k]||0)});return '<div>'+esc(p[0])+': <b>'+Math.round(t/p[1].length*100)+'%</b></div>'}).join("");
  var T=S.tries||{},ks=Object.keys(T).filter(function(k){return k.indexOf("bonus")!==0}),f=ks.filter(function(k){return T[k]===1}).length;
  if(ks.length)grid+='<div>Right on the first try: <b>'+f+' of '+ks.length+'</b></div>';
  var k=CH.reduce(function(a,q,i){return a+(S.scores["bonus"+i]>0?1:0)},0);
  grid+='<div>Challenge bonus: <b>'+"★".repeat(k)+"☆".repeat(CH.length-k)+'</b> '+k+' of '+CH.length+' (not part of the score)</div>';
  var AK="attempts:"+location.pathname,A=+(localStorage.getItem(AK)||1);if(A>1)grid+='<div>Attempt: <b>'+A+'</b></div>';
  var wa=CFG.written.map(function(w){var v=(S.answers[w[1]]||"").trim();return v?esc(w[0])+": "+esc(v):""}).filter(Boolean).join("\n\n");
  app.innerHTML='<div class="res"><div class="eyebrow">'+esc(CFG.eyebrow)+'</div><h2>'+esc(CFG.short)+' Results</h2><div class="stamp">COMPLETE</div>'+
  '<p style="font-size:22px;margin:6px 0"><b>'+esc(S.name)+'</b></p><p class="big" style="margin:0">'+pct+'%</p>'+
  '<div class="grid">'+grid+'<div>Time: <b>'+mins+' min</b></div><div>Finished: <b>'+new Date(S.finished).toLocaleString()+'</b></div></div>'+
  '<p class="muted" style="font-size:13px;margin:6px 0 0">Scoring: questions count 100% on the first try, 50% on the second, 25% on the third and 0% after that.</p>'+
  (CFG.extra?CFG.extra():"")+
  '<p>Completion code <span class="code">'+code+'</span></p>'+
  (wa?'<div class="wa"><div class="wah">My written answers</div><div class="wat">'+wa+'</div></div>':'')+'</div>'+
  '<div class="card"><p><b>To turn in:</b> press <b>Download screenshot</b> and upload the image file to this assignment in Schoology. It shows your score, completion code and written answers. (You can also take your own screenshot of the card above.)</p><button class="btn" id="dl">Download screenshot</button></div>'+
  '<div class="card"><p><b>Want a better score?</b> You can try again from the beginning. Your answers on this attempt will be erased, so download or screenshot this card first if you want to keep it.</p><button class="btn alt" id="again">Try again from the start</button> <span class="muted" id="againm"></span></div>';
  $("dl").onclick=function(){saveCardPNG(app.querySelector(".res"),S.name,CFG.tag)};
  var armed=false;$("again").onclick=function(){if(!armed){armed=true;this.textContent="Yes, erase and start over";$("againm").textContent="Click again to confirm.";return}
    try{localStorage.setItem(AK,A+1)}catch(e){}location.href=location.pathname+"?reset"};
}
function saveCardPNG(el,name,tag){
  var W=1000,P=48,cv=document.createElement("canvas"),x=cv.getContext("2d");
  var FB='"Libre Franklin",Arial,sans-serif',FD='"Archivo Black",Arial,sans-serif';
  var raw=el.innerText.split("\n").map(function(l){return l.replace(/\s+$/,"")}),items=[],inWA=false;
  raw.forEach(function(l,i){
    if(!l.trim()){if(inWA)items.push({t:"",f:"400 20px "+FB,h:12,c:"#141d29"});return;}
    if(l==="My written answers"||l==="Mis respuestas escritas"){inWA=true;items.push({t:l,f:"700 24px "+FB,h:44,c:"#13675d",gap:18});return;}
    if(i===0&&!inWA){items.push({t:l.toUpperCase(),f:"700 17px "+FB,h:30,c:"#13675d"});return;}
    if(/Results$|Resultados/.test(l)&&!inWA&&i<3){items.push({t:l,f:"400 38px "+FD,h:54,c:"#1d3557"});return;}
    if((l==="COMPLETE"||l==="COMPLETO")&&!inWA){items.push({t:"✓ "+l,f:"800 20px "+FB,h:34,c:"#13675d"});return;}
    if(/^\d+%$/.test(l)&&!inWA){items.push({t:l,f:"400 72px "+FD,h:86,c:"#1d3557"});return;}
    items.push({t:l,f:(inWA?"400 21px ":"500 22px ")+FB,h:inWA?30:34,c:"#141d29"});
  });
  function wrap(it){x.font=it.f;var out=[],words=it.t.split(" "),line="";
    words.forEach(function(w){var tryl=line?line+" "+w:w;if(x.measureText(tryl).width>W-2*P&&line){out.push(line);line=w}else line=tryl});out.push(line);return out;}
  var lines=[];items.forEach(function(it){if(it.gap)lines.push({t:"",f:it.f,h:it.gap});wrap(it).forEach(function(t){lines.push({t:t,f:it.f,h:it.h,c:it.c})})});
  var H=P+20+lines.reduce(function(a,l){return a+l.h},0)+P+30;
  cv.width=W*2;cv.height=H*2;x.scale(2,2);
  x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle=getComputedStyle(document.body).getPropertyValue("--hd")||"#1d3557";x.fillRect(0,0,W,12);x.fillStyle=getComputedStyle(document.body).getPropertyValue("--acc")||"#e0a100";x.fillRect(0,12,W,4);
  var y=P+20;x.textBaseline="alphabetic";
  lines.forEach(function(l){x.font=l.f;x.fillStyle=l.c||"#141d29";y+=l.h;x.fillText(l.t,P,y-8)});
  x.font="400 15px "+FB;x.fillStyle="#6b7785";x.fillText("Saved "+new Date().toLocaleString()+" · "+location.href.split("?")[0],P,H-24);
  cv.toBlob(function(b){var a=document.createElement("a");a.href=URL.createObjectURL(b);
    a.download=((name||"student").replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"")||"student")+"-"+tag+"-results.png";
    document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000);},"image/png");
}
function startSim(steps,challenge){
  CFG=window.CFG;CH=challenge||[];
  if(location.search.indexOf("reset")>-1){try{localStorage.removeItem(CFG.key)}catch(e){}if(history.replaceState)history.replaceState(null,"",location.pathname);}
  S=load()||blank();
  STEPS=[stepStart].concat(steps,[stepChallenge,stepResults]);
  if(S.step>=STEPS.length)S.step=STEPS.length-1;
  render();
}
