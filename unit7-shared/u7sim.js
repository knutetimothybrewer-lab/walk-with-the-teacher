/* Shared engine for the Unit 7 simulations (Nutrition and Physical Activity).
   A page defines window.SIM = {key, title, tag, unitDay, steps:[fn...], scored:[ids], weights:{id:n}, extra:function(){return [[label,value]...]},
   written:[[label,answerKey]...], challenge:[[q,opts,correct,why]...], help:"html"} and then calls U7.start().
   Rules (Knute): retry until right, 100% / 50% / 25% / 0 credit; challenge questions never change the score;
   Back revisits finished parts but you can't skip ahead; "Try again from the start" erases and counts attempts. */
(function(){
"use strict";
var U={};window.U7=U;
var $=U.$=function(id){return document.getElementById(id)};
var esc=U.esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]});};
var T=U.T=function(x){return window.I18N?window.I18N.tr(x):x};
U.shuffle=function(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;};
function hashStr(t){var h=5381;for(var i=0;i<t.length;i++){h=((h<<5)+h+t.charCodeAt(i))>>>0;}return ("000000"+h.toString(36).toUpperCase()).slice(-6);}
var C,S,STEPS,MAX;
function load(){try{return JSON.parse(localStorage.getItem(C.key))}catch(e){return null}}
var save=U.save=function(){try{localStorage.setItem(C.key,JSON.stringify(S))}catch(e){}};
function fresh(){return {step:0,max:0,name:"",scores:{},tries:{},answers:{}}}

/* Scored multiple choice. 1st try 100%, 2nd 50%, 3rd 25%, then 0; must get it right to move on. */
U.mcq=function(host,id,q,opts,correct,explain,onDone){
  var tries=0,done=S.scores[id]!==undefined;
  var box=document.createElement("div");box.className="card";box.innerHTML="<p><b>"+q+"</b></p>";
  var fb=document.createElement("div");
  opts.forEach(function(o,i){var b=document.createElement("button");b.className="opt";b.innerHTML=o;
    b.onclick=function(){if(done)return;tries++;
      if(i===correct){b.className="opt right";done=true;S.tries[id]=tries;S.scores[id]=tries===1?1:tries===2?0.5:tries===3?0.25:0;save();
        fb.className="fb good";fb.innerHTML=T(tries===1?"Correct on the first try: full credit.":tries===2?"Correct on the second try: 50% credit.":tries===3?"Correct on the third try: 25% credit.":"Correct, with no credit this time.")+" "+T(explain);onDone&&onDone();}
      else{b.className="opt wrong";b.disabled=true;fb.className="fb bad";fb.textContent=T(tries===1?"Not quite. Look again and try once more.":"Not quite. Keep trying: you need the right answer to move on.");}};
    box.appendChild(b);});
  box.appendChild(fb);host.appendChild(box);
  if(done){box.querySelectorAll(".opt")[correct].className="opt right";fb.className="fb good";fb.innerHTML=T(explain);if(onDone)setTimeout(onDone,0);}
  return box;};
/* Chain several mcqs: list of [id,q,opts,correct,why]; calls onAll when all are right */
U.chain=function(host,list,onAll){var i=0;function nx(){if(i>=list.length){onAll&&onAll();return}var q=list[i++],d=document.createElement("div");host.appendChild(d);U.mcq(d,q[0],q[1],q[2],q[3],q[4],nx)}nx();};

/* Sort chips into bins. items=[{t,b}] (b = bin index); scored per item with the same tiers. */
U.sort=function(host,id,bins,items,onDone){
  var A=S.answers[id]=S.answers[id]||{},sel=null;
  var w=document.createElement("div");w.innerHTML='<div class="chips"></div><div class="bins">'+bins.map(function(b,i){return '<button class="bin" data-b="'+i+'"><h3>'+b+'</h3><div class="pl"></div></button>'}).join("")+'</div><div class="fb" style="display:none"></div>';
  host.appendChild(w);var ch=w.querySelector(".chips"),fb=w.querySelector(".fb");
  function draw(){ch.innerHTML="";items.forEach(function(it,i){if(A[i]!==undefined)return;var b=document.createElement("button");b.className="chipbtn"+(sel===i?" sel":"");b.innerHTML=it.t;b.onclick=function(){sel=i;draw()};ch.appendChild(b)});
    w.querySelectorAll(".bin").forEach(function(bn){var k=+bn.dataset.b;bn.querySelector(".pl").innerHTML=items.map(function(it,i){return A[i]===k?'<div class="placed ok">'+it.t+'</div>':''}).join("")});
    var left=items.filter(function(_,i){return A[i]===undefined}).length;if(!left){if(!w._done){w._done=1;onDone&&setTimeout(onDone,0)}}}
  w.querySelectorAll(".bin").forEach(function(bn){bn.onclick=function(){if(sel===null){fb.style.display="block";fb.className="fb bad";fb.textContent=T("Pick a card first, then tap the bin.");return}
    var k=+bn.dataset.b,it=items[sel],key=id+"_"+sel;S.tries[key]=(S.tries[key]||0)+1;
    if(k===it.b){A[sel]=k;var t=S.tries[key];S.scores[key]=t===1?1:t===2?0.5:t===3?0.25:0;fb.style.display="block";fb.className="fb good";fb.innerHTML=(it.why?T(it.why):T("Yes."));sel=null;}
    else{fb.style.display="block";fb.className="fb bad";fb.innerHTML=T("Not that one. Think again about what it mostly gives you.")+(it.hint?" "+T(it.hint):"");}
    save();draw();}});
  draw();return w;};
U.sortScore=function(id,n){var t=0;for(var i=0;i<n;i++)t+=S.scores[id+"_"+i]||0;return t/n;};

U.nextBtn=function(host,label,enabled){var b=document.createElement("button");b.className="btn";b.textContent=T(label||"Next");b.disabled=!enabled;
  b.onclick=function(){S.step++;if(S.step>S.max)S.max=S.step;save();render();window.scrollTo(0,0)};host.appendChild(b);return b;};
U.writeBox=function(host,key,prompt,min,ph){var c=document.createElement("div");c.className="wbx";c.innerHTML='<label><b>'+prompt+'</b></label><textarea maxlength="600"'+(ph?' placeholder="'+esc(ph)+'"':'')+'></textarea><div class="cnt"></div>';host.appendChild(c);
  var ta=c.querySelector("textarea"),cn=c.querySelector(".cnt");ta.value=S.answers[key]||"";
  function up(){var n=ta.value.trim().length;cn.textContent=n>=min?"✓":T("Write at least")+" "+min+" "+T("characters")+" ("+n+")";cn.className="cnt"+(n>=min?" ok":"")}
  ta.addEventListener("input",function(){S.answers[key]=ta.value;save();up();host.dispatchEvent(new Event("wchange"))});up();return ta;};
/* Next button that unlocks when all textareas have at least min chars */
U.gate=function(host,boxes,label){var nb=U.nextBtn(host,label,false);function ok(){nb.disabled=!boxes.every(function(b){return b[0].value.trim().length>=b[1]})}host.addEventListener("wchange",ok);boxes.forEach(function(b){b[0].addEventListener("input",ok)});ok();return nb;};
U.alert=function(msg){var d=document.createElement("div");d.className="fb bad";d.textContent=T(msg);$("app").appendChild(d);setTimeout(function(){d.remove()},3500);};
U.state=function(){return S};

function render(){var app=$("app");app.innerHTML="";
  $("prog").style.width=Math.round(S.step/(STEPS.length-1)*100)+"%";$("who").textContent=S.name||"";
  STEPS[S.step](app);if(window.TALK)TALK.at(S.step,app);
  if(S.step>0&&S.step<STEPS.length-1){var nav=document.createElement("div");nav.className="navrow";
    var bk=document.createElement("button");bk.className="btn alt sm";bk.textContent=T("◀ Back");bk.onclick=function(){S.step--;save();render();scrollTo(0,0)};nav.appendChild(bk);
    if(S.max>S.step){var fw=document.createElement("button");fw.className="btn alt sm";fw.textContent=T("Forward ▶");fw.onclick=function(){S.step++;save();render();scrollTo(0,0)};nav.appendChild(fw);}
    app.appendChild(nav);}}
U.render=render;

function stepStart(app){
  app.innerHTML='<section class="hero"><div class="eyebrow">'+esc(C.unitDay)+'</div><h1>'+esc(C.title)+'</h1><p class="muted lead">'+C.intro+'</p></section>'+
  '<div class="card"><label for="nm"><b>'+T("Your first and last name")+'</b></label><div class="row" style="margin-top:8px"><input type="text" id="nm" maxlength="60" style="max-width:340px"><button class="btn" id="go">'+T("Start")+'</button></div>'+
  '<p class="muted" style="font-size:14px;margin-top:10px">'+T("Your work saves on this Chromebook. If you leave, open the same link on the same Chromebook to pick up where you left off. At the end you will screenshot your results card and turn it in.")+'</p></div>';
  $("nm").value=S.name||"";
  $("go").onclick=function(){var n=$("nm").value.trim();if(n.length<3||n.indexOf(" ")<0){U.alert("Please type your first and last name.");return;}S.name=n;S.started=S.started||Date.now();S.step=1;if(S.max<1)S.max=1;save();render();};}

function score(){var tot=0,wt=0;C.scored.forEach(function(k){var w=(C.weights&&C.weights[k])||1;var v=C.scoreOf&&C.scoreOf[k]?C.scoreOf[k]():(S.scores[k]||0);tot+=v*w;wt+=w});return wt?Math.round(tot/wt*100):0;}
function stepChallenge(app){var CH=C.challenge;app.innerHTML='<div class="card"><div class="eyebrow">'+T("Bonus round")+'</div><h2>★ '+T("Challenge questions")+'</h2><p>'+T("These are harder on purpose. They can’t lower your grade. Each one you get right adds a star to your results card. Answer as many as you like, or skip straight to your results.")+'</p><div id="chs"></div></div><div id="chq"></div><div id="chn"></div>';
  var sk=U.nextBtn($("chs"),"Skip the challenge: see my results",true);sk.className="btn alt";var n=0;
  CH.forEach(function(q,i){U.mcq($("chq"),"bonus"+i,q[0],q[1],q[2],q[3],function(){n++;if(n===CH.length){sk.style.display="none";U.nextBtn($("chn"),"See my results",true)}})});}
function stepResults(app){
  var pct=score();S.finished=S.finished||Date.now();save();
  var mins=Math.max(1,Math.round((S.finished-(S.started||S.finished))/60000));
  var code=hashStr(S.name.toLowerCase()+"|"+C.tag+"|"+pct+"|"+S.finished);
  var ks=Object.keys(S.tries).filter(function(k){return k.indexOf("bonus")!==0&&S.scores[k]!==undefined}),f=ks.filter(function(k){return S.tries[k]===1}).length;
  var k=C.challenge.reduce(function(a,q,i){return a+(S.scores["bonus"+i]>0?1:0)},0),AK="attempts:"+location.pathname,A=+(localStorage.getItem(AK)||1);
  var grid=(C.extra?C.extra():[]).map(function(x){return '<div>'+x[0]+': <b>'+x[1]+'</b></div>'}).join("")+
   '<div>'+T("Right on the first try")+': <b>'+f+' '+T("of")+' '+ks.length+'</b></div><div>'+T("Challenge bonus")+': <b>'+"★".repeat(k)+"☆".repeat(C.challenge.length-k)+'</b> '+k+' '+T("of")+' '+C.challenge.length+' ('+T("not part of the score")+')</div><div>'+T("Time")+': <b>'+mins+' min</b></div><div>'+T("Finished")+': <b>'+new Date(S.finished).toLocaleString()+'</b></div>'+(A>1?'<div>'+T("Attempt")+': <b>'+A+'</b></div>':'');
  var wa=C.written.map(function(w){return T(w[0])+" "+(S.answers[w[1]]||"")}).join("\n\n");
  app.innerHTML='<div class="res"><div class="eyebrow">'+esc(C.unitDay)+'</div><h2>'+(T(C.title+" Results")!==C.title+" Results"?esc(T(C.title+" Results")):esc(C.title)+' '+T("Results"))+'</h2><div class="stamp">COMPLETE</div>'+
   '<p style="font-size:22px;margin:6px 0"><b>'+esc(S.name)+'</b></p><p class="big" style="margin:0">'+pct+'%</p><div class="grid">'+grid+'</div>'+
   '<p class="muted" style="font-size:13px;margin:6px 0 0">'+T("Scoring: questions count 100% on the first try, 50% on the second, 25% on the third and 0% after that.")+'</p>'+
   (C.card?C.card():'')+'<p>'+T("Completion code")+' <span class="code">'+code+'</span></p><div class="wa"><div class="wah">'+T("My written answers")+'</div><div class="wat">'+esc(wa)+'</div></div></div>'+
   '<div class="card"><p><b>'+T("To turn in:")+'</b> '+T("press Download screenshot and upload the image file to this assignment in Schoology. It shows your score, completion code and written answers. (You can also take your own screenshot of the card above.)")+'</p><button class="btn" id="dl">'+T("Download screenshot")+'</button> <button class="btn alt" id="cp">'+T("Copy my written answers")+'</button> <span class="muted" id="cpd"></span></div>'+
   '<div class="card"><p><b>'+T("Want a better score?")+'</b> '+T("You can try again from the beginning. Your answers on this attempt will be erased, so download or screenshot this card first if you want to keep it.")+'</p><button class="btn" id="again">'+T("Try again from the start")+'</button> <span class="muted" id="againm"></span></div>'+
   '<div class="navrow"><button class="btn alt sm" id="bk">'+T("◀ Back")+'</button></div>';
  var t=C.title+" ("+C.tag+") — "+S.name+"\n"+T("Score:")+" "+pct+"%  "+T("Code:")+" "+code+"\n\n"+wa;
  $("bk").onclick=function(){S.step--;save();render();scrollTo(0,0)};
  $("dl").onclick=function(){saveCardPNG(app.querySelector(".res"),S.name,C.tag)};
  $("cp").onclick=function(){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){$("cpd").textContent=T("Copied.")},function(){$("cpd").textContent=T("Couldn't copy automatically; select and copy the text below.");var ta=document.createElement("textarea");ta.value=t;app.appendChild(ta);});};
  var armed=false;$("again").onclick=function(){if(!armed){armed=true;this.textContent=T("Yes, erase and start over");$("againm").textContent=T("Click again to confirm.");return}
    try{localStorage.setItem(AK,A+1)}catch(e){}location.href=location.pathname+"?reset"};}
function saveCardPNG(el,name,tag){
  var W=1000,P=48,cv=document.createElement("canvas"),x=cv.getContext("2d");var FB='"Libre Franklin",Arial,sans-serif',FD=getComputedStyle(document.body).getPropertyValue("--font-display")||FB;
  var raw=el.innerText.split("\n").map(function(l){return l.replace(/\s+$/,"")}),items=[],inWA=false,WAH=T("My written answers");
  raw.forEach(function(l,i){
    if(!l.trim()){if(inWA)items.push({t:"",f:"400 20px "+FB,h:12});return;}
    if(l===WAH){inWA=true;items.push({t:l,f:"700 24px "+FB,h:44,c:"#2b8a3e",gap:18});return;}
    if(i===0&&!inWA){items.push({t:l.toUpperCase(),f:"700 17px "+FB,h:30,c:"#2b8a3e"});return;}
    if(l==="COMPLETE"&&!inWA){items.push({t:"✓ COMPLETE",f:"800 20px "+FB,h:34,c:"#2b8a3e"});return;}
    if(/^\d+%$/.test(l)&&!inWA){items.push({t:l,f:"700 72px "+FD,h:86,c:"#1d2433"});return;}
    if(i<3&&!inWA){items.push({t:l,f:"700 36px "+FD,h:52,c:"#1d2433"});return;}
    items.push({t:l,f:(inWA?"400 21px ":"500 22px ")+FB,h:inWA?30:34,c:"#141d29"});});
  function wrap(it){x.font=it.f;var out=[],words=it.t.split(" "),line="";words.forEach(function(w){var tl=line?line+" "+w:w;if(x.measureText(tl).width>W-2*P&&line){out.push(line);line=w}else line=tl});out.push(line);return out;}
  var lines=[];items.forEach(function(it){if(it.gap)lines.push({t:"",f:it.f,h:it.gap});wrap(it).forEach(function(t){lines.push({t:t,f:it.f,h:it.h,c:it.c})})});
  var H=P+20+lines.reduce(function(a,l){return a+l.h},0)+P+30;cv.width=W*2;cv.height=H*2;x.scale(2,2);
  x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle=getComputedStyle(document.body).getPropertyValue("--accent")||"#e8590c";x.fillRect(0,0,W,14);
  var y=P+20;lines.forEach(function(l){x.font=l.f;x.fillStyle=l.c||"#141d29";y+=l.h;x.fillText(l.t,P,y-8)});
  x.font="400 15px "+FB;x.fillStyle="#6b7785";x.fillText("Saved "+new Date().toLocaleString()+" · "+location.href.split("?")[0],P,H-24);
  cv.toBlob(function(b){var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=((name||"student").replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"")||"student")+"-"+tag+"-results.png";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000);},"image/png");}

U.start=function(){C=window.SIM;
  if(location.search.indexOf("reset")>-1){try{localStorage.removeItem(C.key)}catch(e){}if(history.replaceState)history.replaceState(null,"",location.pathname);}
  S=load()||fresh();S.scores=S.scores||{};S.tries=S.tries||{};S.answers=S.answers||{};if(S.max===undefined)S.max=S.step;
  STEPS=[stepStart].concat(C.steps,[stepChallenge,stepResults]);
  if(S.step>=STEPS.length)S.step=0;
  document.querySelector(".brand").textContent=C.title;if(C.help)document.querySelector(".help").innerHTML=C.help;
  render();};
})();
