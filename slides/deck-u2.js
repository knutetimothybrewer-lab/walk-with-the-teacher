/* Unit 2 (Mental Health) slide types. Loaded after deck.js; adds renderers through window.DECKX. */
(function(){
"use strict";
var X=window.DECKX;if(!X)return;var R=X.R,D=X.D,md=X.md,esc=X.esc,T=X.T;
function stop(e){e.stopPropagation()}

/* Word cloud: the teacher types the class's anonymous words; tap a word to mark it as "about illness" */
R.wordcloud=function(s,o){s.className+=" dark";var KEY="u2-wordcloud-"+(o.id||"a");
  var W={};try{W=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
  s.innerHTML='<div class="kicker">'+esc(o.k||"Anonymous word cloud")+'</div><h2>'+md(o.h)+'</h2><div class="wcw"><div class="wcl"></div><div class="wcr"><div class="wcin"><input type="text" maxlength="30" placeholder="'+esc(T("Type a word, press Enter"))+'"><button class="wcadd">'+esc(T("Add"))+'</button></div><p class="wchint">'+md(o.hint||"")+'</p><div class="wcsum"></div><button class="wcclr">'+esc(T("Clear the cloud"))+'</button></div></div>';
  var cl=s.querySelector(".wcl"),inp=s.querySelector("input"),sum=s.querySelector(".wcsum");
  function saveW(){try{localStorage.setItem(KEY,JSON.stringify(W))}catch(e){}}
  function draw(){var ks=Object.keys(W),mx=1,tot=0,ill=0;ks.forEach(function(k){mx=Math.max(mx,W[k].n);tot+=W[k].n;if(W[k].i)ill+=W[k].n});
    cl.innerHTML=ks.length?ks.sort(function(a,b){return W[b].n-W[a].n}).map(function(k){var f=20+Math.round(W[k].n/mx*40);return '<button class="wcw1'+(W[k].i?" ill":"")+'" data-k="'+esc(k)+'" style="font-size:'+f+'px">'+esc(k)+(W[k].n>1?'<sup>'+W[k].n+'</sup>':'')+'</button>'}).join(""):'<p class="wcempty">'+esc(T("Words show up here."))+'</p>';
    sum.innerHTML=tot?'<b>'+Math.round(ill/tot*100)+'%</b> '+esc(T("of our words are about illness or problems"))+'<span>'+esc(T("Tap a word to mark it."))+'</span>':'';
    cl.querySelectorAll(".wcw1").forEach(function(b){b.onclick=function(e){stop(e);W[b.dataset.k].i=!W[b.dataset.k].i;saveW();draw()}});}
  function add(){var v=inp.value.trim().toLowerCase();if(!v)return;W[v]=W[v]||{n:0,i:false};W[v].n++;inp.value="";saveW();draw();}
  inp.onclick=stop;inp.onkeydown=function(e){e.stopPropagation();if(e.key==="Enter")add()};
  s.querySelector(".wcadd").onclick=function(e){stop(e);add()};
  var armed=false;s.querySelector(".wcclr").onclick=function(e){stop(e);if(!armed){armed=true;this.textContent=T("Tap again to clear");return}W={};saveW();armed=false;this.textContent=T("Clear the cloud");draw()};
  draw();};

/* Forecast: the mental health continuum as weather. Tap a zone; play a fictional teen's two weeks. */
R.forecast=function(s,o){s.className+=" dark";var Z=o.zones,n=Z.length;
  s.innerHTML='<div class="kicker">'+esc(o.k||"The continuum")+'</div><h2>'+md(o.h)+'</h2><div class="fcw"><div class="fcband">'+Z.map(function(z,i){return '<button class="fcz" data-i="'+i+'" style="background:'+z.c+'"><span class="fci">'+z.ic+'</span><b>'+esc(z.l)+'</b></button>'}).join("")+'<div class="fcm" style="display:none"><span></span></div></div><div class="fcarrow"><span>'+esc(o.left||"")+'</span><span>'+esc(o.right||"")+'</span></div><div class="fcd"><div class="hbdk">'+esc(o.tap||"Tap a zone")+'</div></div>'+(o.walk?'<div class="fcplay"><button class="trchip">▶ '+esc(o.play||"Play")+'</button><span class="fcday"></span></div>':'')+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".fcd"),m=s.querySelector(".fcm"),tm=null;
  function zone(i){s.querySelectorAll(".fcz").forEach(function(b){b.classList.toggle("sel",+b.dataset.i===i)});var z=Z[i];
    d.innerHTML='<div class="hbdn" style="color:var(--gold)">'+z.ic+' '+esc(z.l)+'</div><div class="fccols"><div><div class="hbdk">'+esc(T("What it can look like"))+'</div><p>'+md(z.look)+'</p></div><div><div class="hbdk">'+esc(T("What helps"))+'</div><p>'+md(z.help)+'</p></div></div>';}
  s.querySelectorAll(".fcz").forEach(function(b){b.onclick=function(e){stop(e);clearInterval(tm);zone(+b.dataset.i)}});
  if(o.walk){var pb=s.querySelector(".fcplay button"),day=s.querySelector(".fcday");
    pb.onclick=function(e){stop(e);clearInterval(tm);var k=0;m.style.display="";
      function stepw(){var w=o.walk[k];m.style.left=w.x+"%";m.querySelector("span").textContent=o.who||"";day.innerHTML='<b>'+esc(w.d)+'</b> '+md(w.t);zone(Math.min(n-1,Math.floor(w.x/(100/n))));k++;if(k>=o.walk.length)clearInterval(tm);}
      stepw();tm=setInterval(stepw,o.speed||2200);};}
  s._leave=function(){clearInterval(tm)};};

/* Dual continuum: tap each fictional teen to place them on two axes (mental health x mental illness) */
R.dualaxis=function(s,o){s.className+=" dark";var P=o.people;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Two different scales")+'</div><h2>'+md(o.h)+'</h2><div class="dxw"><div class="dxl">'+P.map(function(p,i){return '<button class="dxp" data-i="'+i+'"><b>'+esc(p.n)+'</b><span>'+md(p.t)+'</span></button>'}).join("")+'</div><div class="dxr"><div class="dxg"><div class="dxq q0"><em>'+md(o.q[0])+'</em></div><div class="dxq q1"><em>'+md(o.q[1])+'</em></div><div class="dxq q2"><em>'+md(o.q[2])+'</em></div><div class="dxq q3"><em>'+md(o.q[3])+'</em></div>'+P.map(function(p,i){return '<div class="dxdot" data-i="'+i+'" style="left:'+p.x+'%;top:'+(100-p.y)+'%">'+esc(p.n.charAt(0))+'</div>'}).join("")+'</div><div class="dxy">'+md(o.yl)+'</div><div class="dxx">'+md(o.xl)+'</div></div></div><div class="dxd"></div>';
  var d=s.querySelector(".dxd");
  s.querySelectorAll(".dxp").forEach(function(b){b.onclick=function(e){stop(e);var i=+b.dataset.i;b.classList.add("on");s.querySelector('.dxdot[data-i="'+i+'"]').classList.add("on");s.querySelectorAll(".dxdot").forEach(function(x){x.classList.toggle("hi",+x.dataset.i===i)});d.innerHTML='<b>'+esc(P[i].n)+':</b> '+md(P[i].why);}});
  s._leave=function(){s.querySelectorAll(".dxp,.dxdot").forEach(function(x){x.classList.remove("on","hi")});d.innerHTML=""};};

/* Help strip on every slide when DECK.help is set */
document.addEventListener("DOMContentLoaded",function(){document.body.classList.add("u2deck");if(!D.help)return;var h=document.createElement("div");h.id="u2help";h.innerHTML=md(D.help);
  var st=document.getElementById("stage");if(st)st.appendChild(h);});
})();
