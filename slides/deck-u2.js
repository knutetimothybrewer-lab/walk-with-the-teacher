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


/* Heart monitor: a live ECG line. "Stressor" speeds it up and lists body effects; "Brake pedal" slows it down. */
R.monitor=function(s,o){s.className+=" dark";var base=o.base||72,hi=o.hi||128,lo=o.lo||64;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Live monitor")+'</div><h2>'+md(o.h)+'</h2><div class="mnw"><div class="mnl"><div class="mnscr"><canvas width="1000" height="250"></canvas><div class="mnbpm"><b>'+base+'</b><span>BPM</span></div></div><div class="mnbtns"><button class="mnb st">'+esc(T(o.b1||"⚡ Stressor hits"))+'</button><button class="mnb br">'+esc(T(o.b2||"🫁 Brake pedal: long exhale"))+'</button></div></div><div class="mnr"><div class="mnhd"></div><ul class="mnfx"></ul></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var cv=s.querySelector("canvas"),cx=cv.getContext("2d"),W=cv.width,H=cv.height,bpm=base,goal=base,ph=0,x=0,py=H*.62,last=0,raf=0,tms=[];
  var bE=s.querySelector(".mnbpm b"),hd=s.querySelector(".mnhd"),fx=s.querySelector(".mnfx");
  function wave(p){if(p<.08)return 0;if(p<.16)return -10*Math.sin((p-.08)/.08*Math.PI);if(p<.22)return 0;if(p<.24)return 12;if(p<.27)return -95;if(p<.30)return 30;if(p<.42)return 0;if(p<.58)return -22*Math.sin((p-.42)/.16*Math.PI);return 0}
  function frame(t){if(!last)last=t;var dt=Math.min(.05,(t-last)/1000);last=t;bpm+=(goal-bpm)*Math.min(1,dt*.9);bE.textContent=Math.round(bpm);
    var col=bpm>100?"#ff3b47":bpm>80?"#ffb03b":"#4be38a";var steps=Math.max(1,Math.round(dt*260));
    for(var i=0;i<steps;i++){ph=(ph+dt/steps*bpm/60)%1;var nx=x+1,ny=H*.62+wave(ph)*(H/250)*(bpm>100?1.08:1);
      cx.clearRect(nx,0,26,H);cx.strokeStyle=col;cx.lineWidth=3;cx.beginPath();cx.moveTo(x,py);cx.lineTo(nx,ny);cx.stroke();x=nx;py=ny;if(x>=W){x=0;cx.clearRect(0,0,26,H)}}
    bE.parentNode.style.color=col;raf=requestAnimationFrame(frame)}
  function list(h,items){tms.forEach(clearTimeout);tms=[];hd.innerHTML=md(h);fx.innerHTML="";items.forEach(function(it,i){tms.push(setTimeout(function(){var li=document.createElement("li");li.innerHTML=md(it);fx.appendChild(li)},450+i*650))})}
  s.querySelector(".st").onclick=function(e){stop(e);goal=hi;list(o.h1||"Alarm on",o.stress)};
  s.querySelector(".br").onclick=function(e){stop(e);goal=lo;list(o.h2||"Brake on",o.calm)};
  s._enter=function(){cancelAnimationFrame(raf);last=0;raf=requestAnimationFrame(frame)};
  s._leave=function(){cancelAnimationFrame(raf);tms.forEach(clearTimeout);bpm=goal=base;hd.innerHTML="";fx.innerHTML="";cx.clearRect(0,0,W,H);x=0};
  setTimeout(function(){if(s.classList.contains("on"))s._enter()},50);};

/* Pressure Test: 3 timed rounds of the same paper task; the teacher enters the class averages to graph them. */
R.pressuretest=function(s,o){s.className+=" dark";var KEY="u2-pt-"+(o.id||"a"),sec=o.sec||30,V=[];try{V=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){}
  s.innerHTML='<div class="kicker">'+esc(o.k||"The Pressure Test")+'</div><h2>'+md(o.h)+'</h2><div class="ptw"><div class="ptl"><div class="ptrs">'+o.rounds.map(function(r,i){return '<button class="ptr" data-i="'+i+'">'+esc(T(r.l))+'</button>'}).join("")+'</div><div class="ptst"><div class="ptban"></div><div class="ptclock">'+sec+'</div><div class="ptmsg">'+md(o.hint||"")+'</div></div></div><div class="ptr2"><div class="hbdk">'+esc(T("Class average score"))+'</div>'+o.rounds.map(function(r,i){return '<label class="ptin"><span>'+esc(T(r.s||r.l))+'</span><input type="number" min="0" max="99" data-i="'+i+'" value="'+(V[i]!=null?V[i]:"")+'"></label>'}).join("")+'<div class="ptbars"></div><button class="ptrev">'+esc(T("Reveal"))+'</button><div class="ptrevt"></div></div></div>';
  var clock=s.querySelector(".ptclock"),ban=s.querySelector(".ptban"),msg=s.querySelector(".ptmsg"),st=s.querySelector(".ptst"),bars=s.querySelector(".ptbars"),tm=null;
  function draw(){var mx=Math.max.apply(null,[1].concat(V.filter(function(v){return v!=null&&!isNaN(v)})));bars.innerHTML=o.rounds.map(function(r,i){var v=V[i];return '<div class="ptbar"><i style="height:'+(v?Math.round(v/mx*72):0)+'%"></i><b>'+(v!=null&&v!==""?v:"–")+'</b><span>'+(i+1)+'</span></div>'}).join("")}
  s.querySelectorAll(".ptin input").forEach(function(inp){inp.onclick=stop;inp.oninput=function(){var v=inp.value===""?null:+inp.value;V[+inp.dataset.i]=v;try{localStorage.setItem(KEY,JSON.stringify(V))}catch(e){}draw()}});
  s.querySelectorAll(".ptr").forEach(function(b){b.onclick=function(e){stop(e);clearInterval(tm);var r=o.rounds[+b.dataset.i],left=sec;
    s.querySelectorAll(".ptr").forEach(function(x){x.classList.toggle("on",x===b)});st.className="ptst r"+b.dataset.i;ban.innerHTML=md(r.ban||"");msg.innerHTML=md(r.msg||"");clock.textContent=left;
    tm=setInterval(function(){left--;clock.textContent=left;if(left<=0){clearInterval(tm);clock.textContent=T("PENCILS DOWN");st.className="ptst done"}},1000)}});
  s.querySelector(".ptrev").onclick=function(e){stop(e);s.querySelector(".ptrevt").innerHTML=md(o.reveal||"")};
  s._leave=function(){clearInterval(tm);st.className="ptst";clock.textContent=sec;ban.innerHTML="";s.querySelector(".ptrevt").innerHTML=""};draw();};

/* Performance curve: drag the pressure slider along an upside-down U */
R.curve=function(s,o){s.className+=" dark";var Z=o.zones;
  var pts=[];for(var i=0;i<=100;i++){var y=Math.exp(-Math.pow((i-50)/24,2));pts.push((60+i*8.8).toFixed(1)+","+(330-y*260).toFixed(1))}
  s.innerHTML='<div class="kicker">'+esc(o.k||"The performance curve")+'</div><h2>'+md(o.h)+'</h2><div class="cvw"><svg viewBox="0 0 1000 380" class="cvs"><line x1="60" y1="330" x2="950" y2="330" class="ax"/><line x1="60" y1="330" x2="60" y2="40" class="ax"/><polyline points="'+pts.join(" ")+'" class="cvl"/><text x="505" y="370" class="cvt">'+esc(T(o.xl||"Pressure →"))+'</text><text x="40" y="190" class="cvt" transform="rotate(-90 40 190)">'+esc(T(o.yl||"Performance →"))+'</text><g class="cvpts"></g><circle r="16" class="cvd"/></svg><div class="cvr"><input type="range" min="0" max="100" value="10" class="cvsl"><div class="cvz"></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var sl=s.querySelector(".cvsl"),dot=s.querySelector(".cvd"),zd=s.querySelector(".cvz");
  function upd(){var v=+sl.value,y=Math.exp(-Math.pow((v-50)/24,2));dot.setAttribute("cx",60+v*8.8);dot.setAttribute("cy",330-y*260);var z=Z[0];for(var i=0;i<Z.length;i++){if(v<=Z[i].max){z=Z[i];break}}dot.style.fill=z.c;zd.innerHTML='<b style="color:'+z.c+'">'+esc(T(z.l))+'</b><p>'+md(z.t)+'</p>'}
  sl.oninput=upd;sl.onclick=stop;
  s._enter=function(){var V=[];try{V=JSON.parse(localStorage.getItem("u2-pt-"+(o.pt||"a")))||[]}catch(e){}var g=s.querySelector(".cvpts"),xs=[12,50,88],mx=Math.max.apply(null,[1].concat(V.filter(function(v){return v!=null})));
    g.innerHTML=V.map(function(v,i){if(v==null||v==="")return "";var x=60+xs[i]*8.8,y=330-v/mx*260;return '<circle cx="'+x+'" cy="'+y+'" r="9" class="cvp"/><text x="'+(x+14)+'" y="'+(y+5)+'" class="cvpt">'+esc(T("Round"))+' '+(i+1)+'</text>'}).join("")};
  upd();setTimeout(function(){if(s.classList.contains("on"))s._enter()},50);};

/* Pulse check + guided cyclic sigh (two quick inhales, one long exhale) */
R.breathe=function(s,o){s.className+=" dark";var KEY="u2-pulse-"+(o.id||"a"),P={};try{P=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
  s.innerHTML='<div class="kicker">'+esc(o.k||"Pulse check")+'</div><h2>'+md(o.h)+'</h2><div class="brw"><div class="brl"><div class="brc"><div class="brb"></div><div class="brtx">'+esc(T("Ready"))+'</div></div><div class="brclock"></div></div><div class="brr"><button class="brbtn" data-m="p1">'+esc(T("① 30-second pulse"))+'</button><button class="brbtn" data-m="b">'+esc(T("② 1 minute of cyclic sighing"))+'</button><button class="brbtn" data-m="p2">'+esc(T("③ 30-second pulse again"))+'</button><div class="brin"><label><span>'+esc(T("Class average before"))+'</span><input type="number" data-k="a" value="'+(P.a||"")+'"></label><label><span>'+esc(T("Class average after"))+'</span><input type="number" data-k="b" value="'+(P.b||"")+'"></label><div class="brres"></div></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var b=s.querySelector(".brb"),tx=s.querySelector(".brtx"),ck=s.querySelector(".brclock"),res=s.querySelector(".brres"),tm=null,tt=[];
  function clear(){clearInterval(tm);tt.forEach(clearTimeout);tt=[];b.style.transition="none";b.style.transform="scale(.45)"}
  function count(n,label){clear();var left=n;tx.textContent=label;ck.textContent=left;tm=setInterval(function(){left--;ck.textContent=left;if(left<=0){clearInterval(tm);ck.textContent=T("Stop. Count ×2 = beats per minute")}},1000)}
  function breathe(){clear();var left=60;ck.textContent=left;tm=setInterval(function(){left--;ck.textContent=left>0?left:T("Done");if(left<=0)clearInterval(tm)},1000);
    function cyc(t0){[[0,"Breathe in through your nose",.8,2000],[2000,"Sip in a little more",1,900],[2900,"Long, slow breath out through your mouth",.45,6000]].forEach(function(p){tt.push(setTimeout(function(){tx.textContent=T(p[1]);b.style.transition="transform "+p[3]+"ms ease-in-out";b.style.transform="scale("+p[2]+")"},t0+p[0]))})}
    for(var c=0;c<7;c++)cyc(c*8900);}
  s.querySelectorAll(".brbtn").forEach(function(x){x.onclick=function(e){stop(e);var m=x.dataset.m;if(m==="b")breathe();else count(30,T(m==="p1"?"Count your pulse: before":"Count your pulse: after"))}});
  function show(){if(P.a&&P.b){var d=P.a-P.b;res.innerHTML=d>0?md(T("Down")+" **"+d+"** "+T("beats per 30 seconds. That's the brake pedal working.")):md(T("No drop this time. That's OK: the long exhale still trains the brake."))}else res.innerHTML=""}
  s.querySelectorAll(".brin input").forEach(function(inp){inp.onclick=stop;inp.oninput=function(){P[inp.dataset.k]=inp.value===""?"":+inp.value;try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}show()}});
  s._leave=function(){clear();tx.textContent=T("Ready");ck.textContent=""};show();};


/* Nutrition-label style "Happiness Facts": tap a row to see what it is, an example and how to get more */
R.label=function(s,o){var rows=o.rows;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Happiness facts")+'</div><h2>'+md(o.h)+'</h2><div class="lbw"><div class="lbl"><div class="lbt">'+esc(T(o.title||"Happiness Facts"))+'</div><div class="lbs">'+md(o.serving||"")+'</div><div class="lbbar"></div><div class="lbam">'+esc(T("Amount per day"))+'<span>'+esc(T("% Daily Value"))+'</span></div>'+rows.map(function(r,i){return '<button class="lbr" data-i="'+i+'"><b>'+esc(T(r.n))+'</b> '+esc(T(r.sub||""))+'<span>'+esc(r.dv||"")+'</span></button>'}).join("")+'<div class="lbbar thin"></div><div class="lbfoot">'+md(o.foot||"")+'</div></div><div class="lbd"><p class="lbhint">'+md(o.hint||"Tap a row on the label.")+'</p></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".lbd");
  s.querySelectorAll(".lbr").forEach(function(b){b.onclick=function(e){stop(e);var r=rows[+b.dataset.i];s.querySelectorAll(".lbr").forEach(function(x){x.classList.toggle("on",x===b)});
    d.innerHTML='<div class="lbdn">'+esc(T(r.n))+'</div><p>'+md(r.what)+'</p><div class="hbdk">'+esc(T("Example"))+'</div><p>'+md(r.ex)+'</p><div class="hbdk">'+esc(T("How to get more"))+'</div><p>'+md(r.more)+'</p>'}});
  s._leave=function(){s.querySelectorAll(".lbr").forEach(function(x){x.classList.remove("on")});d.innerHTML='<p class="lbhint">'+md(o.hint||"Tap a row on the label.")+'</p>'};};

/* Box breathing: a dot travels around a square, 4 seconds per side */
R.boxbreath=function(s,o){s.className+=" dark";var sec=o.sec||4,PH=["Breathe in","Hold","Breathe out","Hold"];
  s.innerHTML='<div class="kicker">'+esc(o.k||"Try a tool")+'</div><h2>'+md(o.h)+'</h2><div class="bxw"><div class="bxs"><div class="bxsq"><i class="bxd"></i><span class="bxl t">'+esc(T("Breathe in"))+'</span><span class="bxl r">'+esc(T("Hold"))+'</span><span class="bxl b">'+esc(T("Breathe out"))+'</span><span class="bxl l">'+esc(T("Hold"))+'</span><div class="bxtx"><b class="bxph">'+esc(T("Ready"))+'</b><span class="bxn"></span></div></div><button class="bxgo">▶ '+esc(T("Start: 4 rounds"))+'</button></div><div class="bxr">'+md(o.side||"")+'</div></div>';
  var dot=s.querySelector(".bxd"),ph=s.querySelector(".bxph"),n=s.querySelector(".bxn"),tm=null;
  var P=[[0,100],[100,100],[100,0],[0,0]];/* corners: bottom-left start going up */
  function pos(k,f){var a=[[0,100],[0,0],[100,0],[100,100]][k],b=[[0,0],[100,0],[100,100],[0,100]][k];dot.style.left=(a[0]+(b[0]-a[0])*f)+"%";dot.style.top=(a[1]+(b[1]-a[1])*f)+"%"}
  function reset(){clearInterval(tm);pos(0,0);ph.textContent=T("Ready");n.textContent=""}
  s.querySelector(".bxgo").onclick=function(e){stop(e);clearInterval(tm);var t=0,total=sec*4*(o.rounds||4)*10;
    tm=setInterval(function(){var side=Math.floor(t/(sec*10))%4,f=(t%(sec*10))/(sec*10);pos(side,f);ph.textContent=T(PH[side]);n.textContent=sec-Math.floor(f*sec);t++;if(t>=total){clearInterval(tm);ph.textContent=T("Done");n.textContent=""}},100)};
  s._leave=reset;reset();};

/* 5-4-3-2-1 grounding: step through the senses */
R.ground=function(s,o){s.className+=" dark";var G=o.steps;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Try a tool")+'</div><h2>'+md(o.h)+'</h2><div class="gdw">'+G.map(function(g,i){return '<button class="gds" data-i="'+i+'"><b>'+g.n+'</b><span>'+esc(T(g.t))+'</span><em>'+esc(T(g.ex))+'</em></button>'}).join("")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  s.querySelectorAll(".gds").forEach(function(b){b.onclick=function(e){stop(e);b.classList.toggle("on")}});
  s._leave=function(){s.querySelectorAll(".gds").forEach(function(x){x.classList.remove("on")})};};

/* Help strip on every slide when DECK.help is set */
document.addEventListener("DOMContentLoaded",function(){document.body.classList.add("u2deck");if(!D.help)return;var h=document.createElement("div");h.id="u2help";h.innerHTML=md(D.help);
  var st=document.getElementById("stage");if(st)st.appendChild(h);});
/* Field guide specimens: sketched cards; tap one to read its key clue, signs and timing (Unit 2 Day 4) */
R.specimen=function(s,o){var C=o.items;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Field guide")+'</div><h2>'+md(o.h)+'</h2><div class="spw"><div class="spg">'+C.map(function(c,i){return '<button class="spc" data-i="'+i+'"><i>'+c.ic+'</i><b>'+esc(T(c.n))+'</b><em>'+esc(T("No. "))+(i+1)+'</em></button>'}).join("")+'</div><div class="spd"><p class="sph">'+md(o.hint||"Tap a specimen to open its page.")+'</p></div></div>';
  var d=s.querySelector(".spd");
  s.querySelectorAll(".spc").forEach(function(b){b.onclick=function(e){stop(e);var c=C[+b.dataset.i];s.querySelectorAll(".spc").forEach(function(x){x.classList.toggle("on",x===b)});
    d.innerHTML='<div class="spn">'+c.ic+' '+esc(T(c.n))+'</div><div class="spk">'+esc(T("Key clue"))+'</div><p class="spclue">'+md(c.clue)+'</p><div class="spk">'+esc(T("Field marks"))+'</div><p>'+md(c.signs)+'</p><div class="spk">'+esc(T("How long"))+'</div><p>'+md(c.time)+'</p>'}});
  s._leave=function(){s.querySelectorAll(".spc").forEach(function(x){x.classList.remove("on")});d.innerHTML='<p class="sph">'+md(o.hint||"Tap a specimen to open its page.")+'</p>'};};

/* D.I.I.S. check: the class rates one fictional case on four dials; the next step appears */
R.diis=function(s,o){var L=[["D","Duration","How long has it lasted?",["Hours or a few days","About a week","Two weeks or more"]],["I","Intensity","How strong is it?",["Mild","Moderate","Severe"]],["I","Interference","How much does it get in the way?",["Little","Some areas","School, friends and home"]],["S","Safety","Is anyone's safety at risk?",["No concern","Possible concern","Clear danger"]]];var v=[null,null,null,null];
  s.innerHTML='<div class="kicker">'+esc(o.k||"D.I.I.S. check")+'</div><h2>'+md(o.h)+'</h2><div class="dsw"><div class="dscase">'+md(o.case)+'</div><div class="dsl">'+L.map(function(l,i){return '<div class="dsr"><div class="dsL">'+l[0]+'</div><div><b>'+esc(T(l[1]))+'</b> <span>'+esc(T(l[2]))+'</span><div class="dsb">'+l[3].map(function(x,j){return '<button data-i="'+i+'" data-j="'+j+'">'+esc(T(x))+'</button>'}).join("")+'</div></div></div>'}).join("")+'<div class="dsv"><span>'+esc(T("Next step:"))+'</span> <b class="dsvb">'+esc(T("Rate all four"))+'</b></div></div></div>';
  var out=s.querySelector(".dsvb"),box=s.querySelector(".dsv");
  function verdict(){if(v.some(function(x){return x==null}))return [T("Rate all four"),""];
    if(v[3]===2)return [T("Get help now: an adult, 988 or 911"),"r"];
    if(v[3]===1||v[0]===2||v[2]===2||v[1]===2)return [T("Tell a trusted adult"),"o"];
    if(v[1]===1||v[2]===1||v[0]===1)return [T("Check in with them"),"y"];return [T("Keep watching and stay close"),"g"]}
  s.querySelectorAll(".dsb button").forEach(function(b){b.onclick=function(e){stop(e);var i=+b.dataset.i;v[i]=+b.dataset.j;b.parentNode.querySelectorAll("button").forEach(function(x){x.classList.toggle("on",x===b)});var r=verdict();out.textContent=r[0];box.className="dsv "+r[1]}});
  s._leave=function(){v=[null,null,null,null];s.querySelectorAll(".dsb button").forEach(function(x){x.classList.remove("on")});out.textContent=T("Rate all four");box.className="dsv"};};
/* Lighthouse L.V.A.C.: tap a step and the beam swings to it (Unit 2 Day 5) */
R.lvac=function(s,o){s.className+=" dark";var St=o.steps;
  var svg='<svg class="lhs" viewBox="0 0 260 420"><defs><linearGradient id="lhb" x1="0" x2="1"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient></defs><g class="lhbeam" style="transform-origin:130px 92px"><polygon points="130,92 520,40 520,150" fill="url(#lhb)"/></g><path d="M0 380 Q65 360 130 380 T260 380 V420 H0Z" fill="#12355b"/><path d="M0 395 Q65 378 130 395 T260 395 V420 H0Z" fill="#0b2442"/><polygon points="100,360 160,360 150,120 110,120" fill="#f4f1ea"/><rect x="104" y="170" width="52" height="22" fill="#c0392b"/><rect x="107" y="245" width="46" height="22" fill="#c0392b"/><rect x="102" y="108" width="56" height="14" fill="#1b2b40"/><rect x="112" y="76" width="36" height="32" rx="4" fill="#ffd166"/><polygon points="106,76 154,76 130,52" fill="#1b2b40"/></svg>';
  s.innerHTML='<div class="kicker">'+esc(o.k||"Be the bridge")+'</div><h2>'+md(o.h)+'</h2><div class="lvw">'+svg+'<div class="lvs">'+St.map(function(x,i){return '<button class="lvb" data-i="'+i+'"><b>'+esc(x.L)+'</b><span>'+esc(T(x.n))+'</span></button>'}).join("")+'</div><div class="lvd"><p class="lvh">'+md(o.hint||"Tap a step.")+'</p></div></div>';
  var d=s.querySelector(".lvd"),beam=s.querySelector(".lhbeam"),ang=[-28,-10,8,26];
  s.querySelectorAll(".lvb").forEach(function(b){b.onclick=function(e){stop(e);var i=+b.dataset.i,x=St[i];s.querySelectorAll(".lvb").forEach(function(y){y.classList.toggle("on",y===b)});beam.style.transform="rotate("+ang[i]+"deg)";
    d.innerHTML='<div class="lvn">'+esc(T(x.n))+'</div><p>'+md(x.d)+'</p><div class="lvk ok">'+esc(T("Say"))+'</div><p class="lvq">'+md(x.say)+'</p><div class="lvk no">'+esc(T("Skip"))+'</div><p>'+md(x.skip)+'</p>'}});
  s._leave=function(){s.querySelectorAll(".lvb").forEach(function(y){y.classList.remove("on")});beam.style.transform="";d.innerHTML='<p class="lvh">'+md(o.hint||"Tap a step.")+'</p>'};};

/* Text a friend: a friend texts; the class picks the next reply; feedback appears (Unit 2 Day 5) */
R.textpick=function(s,o){var Rd=o.rounds,k=0;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Text a friend")+'</div><h2>'+md(o.h)+'</h2><div class="tpw"><div class="tpph"><div class="tptop">'+esc(o.who||"Friend")+'</div><div class="tpth"></div></div><div class="tpr"><div class="tpq"></div><div class="tpo"></div><div class="tpf"></div><button class="tpn" style="display:none">'+esc(T("Next text"))+' ▶</button></div></div>';
  var th=s.querySelector(".tpth"),op=s.querySelector(".tpo"),fb=s.querySelector(".tpf"),nx=s.querySelector(".tpn"),q=s.querySelector(".tpq");
  function bub(t,me){var b=document.createElement("div");b.className="tpb "+(me?"me":"them");b.innerHTML=md(t);th.appendChild(b);th.scrollTop=9e9}
  function round(){var r=Rd[k];fb.innerHTML="";fb.className="tpf";nx.style.display="none";bub(r.them,false);q.textContent=T("Which reply is best?");op.innerHTML="";
    r.opts.forEach(function(x){var b=document.createElement("button");b.className="tpopt";b.innerHTML=md(x.t);b.onclick=function(e){stop(e);if(op._done)return;
      if(x.ok){op._done=1;b.classList.add("ok");bub(x.t,true);fb.className="tpf ok";fb.innerHTML=md(x.why);if(k<Rd.length-1)nx.style.display="";else{var e2=document.createElement("p");e2.className="tpend";e2.innerHTML=md(o.end||"");fb.appendChild(e2)}}
      else{b.classList.add("no");b.disabled=true;fb.className="tpf no";fb.innerHTML=md(x.why)}};op.appendChild(b)});op._done=0;}
  nx.onclick=function(e){stop(e);k++;round()};
  function reset(){k=0;th.innerHTML="";round()}
  reset();s._leave=reset;};

/* Trail map: numbered stops on a winding trail; tap a stop for its big idea */
R.trailmap=function(s,o){var P=o.stops,pts=[[70,330],[200,250],[120,160],[270,110],[400,170]],sum=[470,60];
  var path="M30 380 C60 350 60 340 70 330 S180 280 200 250 S100 190 120 160 S240 120 270 110 S390 140 400 170 S450 90 470 60";
  var svg='<svg class="tms" viewBox="0 0 520 400"><g class="tmtopo">'+[0,1,2,3,4,5].map(function(i){return '<ellipse cx="300" cy="150" rx="'+(60+i*45)+'" ry="'+(35+i*30)+'"/>'}).join("")+'</g><path d="'+path+'" class="tmpath"/><g class="tmsum" transform="translate('+sum[0]+','+sum[1]+')"><polygon points="-22,22 0,-14 22,22" /><line x1="0" y1="-14" x2="0" y2="-40"/><polygon class="tmflag" points="0,-40 22,-33 0,-26"/></g>'+
    P.map(function(x,i){var q=pts[i];return '<g class="tmst" data-i="'+i+'" transform="translate('+q[0]+','+q[1]+')"><circle r="20"/><text y="7">'+(i+1)+'</text></g>'}).join("")+'</svg>';
  s.innerHTML='<div class="kicker">'+esc(o.k||"Trail map")+'</div><h2>'+md(o.h)+'</h2><div class="tmw">'+svg+'<div class="tmd"><p class="tmh">'+md(o.hint||"Tap a trail stop.")+'</p></div></div>';
  var d=s.querySelector(".tmd");
  function show(i){var x=P[i];s.querySelectorAll(".tmst").forEach(function(g){g.classList.toggle("on",+g.getAttribute("data-i")===i);if(+g.getAttribute("data-i")<=i)g.classList.add("seen")});
    d.innerHTML='<div class="tmday">'+esc(x.day)+'</div><h3>'+md(x.t)+'</h3><p class="tmbig">'+md(x.big)+'</p><ul>'+x.keys.map(function(k){return '<li>'+md(k)+'</li>'}).join("")+'</ul>'}
  s.querySelectorAll(".tmst").forEach(function(g){g.addEventListener("click",function(e){stop(e);show(+g.getAttribute("data-i"))})});
  s._leave=function(){d.innerHTML='<p class="tmh">'+md(o.hint||"Tap a trail stop.")+'</p>';s.querySelectorAll(".tmst").forEach(function(g){g.classList.remove("on","seen")})};};

/* Game show: category board with point tiles, team scores saved on this computer */
R.gameshow=function(s,o){var C=o.cats,V=o.vals||[100,200,300],NT=o.teams||4,KEY="u2-gameshow-"+(o.id||"a");
  var st={used:{},sc:[]};try{st=JSON.parse(localStorage.getItem(KEY))||st}catch(e){}for(var t=0;t<NT;t++)if(st.sc[t]==null)st.sc[t]=0;
  function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
  s.innerHTML='<div class="kicker">'+esc(o.k||"Game show")+'</div><h2>'+md(o.h)+'</h2><div class="tqw"><div class="tqb" style="grid-template-columns:repeat('+C.length+',1fr)"></div><div class="tqt"></div><button class="tqr">↺ '+esc(T("Reset game"))+'</button></div><div class="tqq" style="display:none"><div class="tqqi"><div class="tqqc"></div><div class="tqqq"></div><div class="tqqo"></div><button class="tqshow">'+esc(T("Show answer"))+'</button><div class="tqa" style="display:none"></div><div class="tqaw" style="display:none"><span>'+esc(T("Points to every team that got it:"))+'</span></div><button class="tqx">✕ '+esc(T("Back to board"))+'</button></div></div>';
  var B=s.querySelector(".tqb"),TS=s.querySelector(".tqt"),Q=s.querySelector(".tqq"),cur=null;
  function board(){var h="";C.forEach(function(c){h+='<div class="tqc">'+esc(c.name)+'</div>'});
    V.forEach(function(v,r){C.forEach(function(c,ci){var id=ci+"-"+r;h+='<button class="tqtile'+(st.used[id]?' used':'')+'" data-c="'+ci+'" data-r="'+r+'">'+v+'</button>'})});B.innerHTML=h;
    B.querySelectorAll(".tqtile").forEach(function(b){b.addEventListener("click",function(e){stop(e);open(+b.getAttribute("data-c"),+b.getAttribute("data-r"))})});
    TS.innerHTML=st.sc.map(function(v,i){return '<div class="tqteam"><b>'+esc(T("Team"))+' '+(i+1)+'</b><span>'+v+'</span><button data-t="'+i+'" data-d="-100">−</button><button data-t="'+i+'" data-d="100">+</button></div>'}).join("");
    TS.querySelectorAll("button").forEach(function(b){b.addEventListener("click",function(e){stop(e);st.sc[+b.getAttribute("data-t")]+=+b.getAttribute("data-d");save();board()})});}
  function open(ci,r){var q=C[ci].qs[r];cur={id:ci+"-"+r,v:V[r]};
    Q.querySelector(".tqqc").textContent=T(C[ci].name)+" · "+V[r];Q.querySelector(".tqqq").innerHTML=md(q.q);
    Q.querySelector(".tqqo").innerHTML=(q.opts||[]).map(function(x,i){return '<div class="tqop"><b>'+"ABCD"[i]+'</b> '+md(x)+'</div>'}).join("");
    var a=Q.querySelector(".tqa");a.style.display="none";a.innerHTML=md(q.a);Q.querySelector(".tqshow").style.display="";
    var aw=Q.querySelector(".tqaw");aw.style.display="none";aw.querySelectorAll("button").forEach(function(b){b.remove()});
    for(var t=0;t<NT;t++){var b=document.createElement("button");b.textContent="+ "+T("Team")+" "+(t+1);b.setAttribute("data-t",t);b.onclick=function(e){stop(e);st.sc[+this.getAttribute("data-t")]+=cur.v;this.disabled=true;this.classList.add("got");save()};aw.appendChild(b)}
    var nb=document.createElement("button");nb.className="tqdone";nb.textContent=T("Done")+" ▶";nb.onclick=function(e){stop(e);close()};aw.appendChild(nb);
    Q.style.display="";}
  function close(){if(cur){st.used[cur.id]=1;save()}cur=null;Q.style.display="none";board()}
  Q.querySelector(".tqshow").addEventListener("click",function(e){stop(e);this.style.display="none";Q.querySelector(".tqa").style.display="";Q.querySelector(".tqaw").style.display=""});
  Q.querySelector(".tqx").addEventListener("click",function(e){stop(e);cur=null;Q.style.display="none"});
  Q.addEventListener("click",stop);
  s.querySelector(".tqr").addEventListener("click",function(e){stop(e);st={used:{},sc:[]};for(var t=0;t<NT;t++)st.sc[t]=0;save();board()});
  board();};
})();
