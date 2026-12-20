/* Health slide engine: render window.DECK = {unit, title, slides:[...]} */
(function(){
"use strict";
var D=window.DECK,stage,slides=[],cur=0,frag=0;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]});}
function md(s){return esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}
var COLORS=["var(--navy)","var(--teal)","var(--amber)","var(--c4)","var(--c5)","var(--c6)","var(--navy)"];
var R={};
/* Extension hook: add-on files (e.g. u7.js) loaded after deck.js can add renderers to DECK_R. */
window.DECK_R=R;window.DECK_H={esc:esc,md:md,el:el,countTo:countTo,timer:timer};
R.title=function(s,o){s.className+=" dark title";s.innerHTML='<div class="kicker">Health · '+esc(D.unit)+'</div><h1>'+md(o.h)+'</h1><div class="bar"></div><div class="sub">'+md(o.sub||"")+'</div>';};
R.question=function(s,o){s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"Big question")+'</div><div class="q">'+md(o.q)+'</div>'+(o.timer?timer(o.timer,o.tlabel||"Think, then tell a partner"):"");};
R.points=function(s,o){var h='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2>';var ul='<ul class="pts">'+o.pts.map(function(p){return '<li class="frag">'+md(p)+'</li>'}).join("")+'</ul>';
  if(o.img){s.innerHTML=h+'<div class="split'+(o.wide?" w":"")+'"><div>'+ul+'</div><div><img src="'+(o.src||"img/"+o.img+".png")+'" alt="'+esc(o.alt||"")+'">'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'')+'</div></div>';}
  else s.innerHTML=h+ul;};
R.video=function(s,o){var src="https://www.youtube.com/embed/"+encodeURIComponent(o.yt)+"?rel=0&modestbranding=1";s.innerHTML='<div class="kicker">'+esc(o.k||"Watch")+'</div><h2>'+md(o.h)+'</h2><div class="vid" style="position:relative;width:min(100%,calc(62vh*16/9));aspect-ratio:16/9;margin:8px auto 0;border-radius:14px;overflow:hidden;background:#000"><iframe src="'+src+'" title="'+esc(o.h)+'" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':"")+'<div style="text-align:center;margin-top:10px"><a class="ytbtn" href="https://youtu.be/'+encodeURIComponent(o.yt)+'" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:8px;padding:10px 20px;border-radius:999px;background:#c4302b;color:#fff;font-weight:800;text-decoration:none;font-size:clamp(15px,1.6vw,20px);box-shadow:0 4px 14px rgba(0,0,0,.25)">&#9654; Watch on YouTube</a><div class="cap" style="margin-top:4px;font-size:.8em;opacity:.8">Video not playing? Use this button.</div></div>';var yb=s.querySelector(".ytbtn");yb.onclick=function(e){e.stopPropagation()};};
R.image=function(s,o){s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="full"><img src="'+(o.src||"img/"+o.img+".png")+'" alt="'+esc(o.alt||o.h)+'"></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
R.stats=function(s,o){if(o.dark!==false)s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"By the numbers")+'</div><h2>'+md(o.h)+'</h2><div class="stats" style="grid-template-columns:repeat('+o.items.length+',1fr)">'+o.items.map(function(i){return '<div class="stat frag"><div class="n" data-count="'+i.n+'" data-pre="'+(i.pre||"")+'" data-suf="'+(i.suf||"")+'" data-dec="'+(i.dec||0)+'">'+(i.pre||"")+'0'+esc(TS(i.suf||""))+'</div><div class="l">'+md(i.l)+'</div></div>'}).join("")+'</div>'+(o.src?'<div class="cap" style="color:rgba(255,255,255,.7)">'+md(o.src)+'</div>':'');};
R.table=function(s,o){var r=o.rows;s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><table class="dt"><tr>'+r[0].map(function(c){return '<th>'+md(c)+'</th>'}).join("")+'</tr>'+r.slice(1).map(function(row){return '<tr class="frag">'+row.map(function(c){return '<td>'+md(c)+'</td>'}).join("")+'</tr>'}).join("")+'</table>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
R.quote=function(s,o){s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><div class="quote">'+md(o.q)+'</div><div class="src frag">'+md(o.src)+'</div>';};
R.mc=function(s,o){s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"Your turn: guess")+'</div><h2'+(o.q.length>85?' class="long"':'')+'>'+md(o.q)+'</h2><div class="choices">'+o.opts.map(function(x,i){return '<button class="choice" data-i="'+i+'">'+md(x)+'</button>'}).join("")+'</div><div class="reveal" style="display:none">'+md(o.why)+'</div>';
  s.querySelectorAll(".choice").forEach(function(b){b.onclick=function(e){e.stopPropagation();s.querySelectorAll(".choice").forEach(function(c,i){c.className="choice "+(i===o.a?"right":"wrong")});s.querySelector(".reveal").style.display="block";};});};
R.guess=function(s,o){s.className+=" dark";var mid=Math.round((o.min+o.max)/2);
  s.innerHTML='<div class="kicker">'+esc(o.k||"Guess first")+'</div><h2'+(o.q.length>85?' class="long"':'')+'>'+md(o.q)+'</h2><div class="guess"><div class="gnum"><span class="gv">'+mid+'</span>'+esc(o.unit||"")+'</div><input type="range" min="'+o.min+'" max="'+o.max+'" value="'+mid+'"><button class="gbtn">Lock in the class guess</button><div class="gres" style="display:none"><div>Our guess<b class="g1"></b></div><div style="background:#1b8a7c">The real number<b class="g2"></b></div></div><div class="reveal" style="display:none">'+md(o.why)+'</div></div>';
  var r=s.querySelector("input"),gv=s.querySelector(".gv");r.oninput=function(){gv.textContent=r.value};r.onclick=function(e){e.stopPropagation()};
  s.querySelector(".gbtn").onclick=function(e){e.stopPropagation();s.querySelector(".gres").style.display="grid";s.querySelector(".g1").textContent=r.value+(o.unit||"");countTo(s.querySelector(".g2"),o.ans,"",o.unit||"",0);s.querySelector(".reveal").style.display="block";this.style.display="none";};};
R.flips=function(s,o){s.innerHTML='<div class="kicker">'+esc(o.k||"Tap to flip")+'</div><h2>'+md(o.h)+'</h2><div class="flips'+(o.small?' fsm':'')+'" style="grid-template-columns:repeat('+(o.cols||3)+',1fr)">'+o.cards.map(function(c,i){return '<div class="flip"><div class="in"><div class="fa" style="background:'+(c.c||COLORS[i%COLORS.length])+'">'+md(c.f)+'<small>'+(o.hint||"TAP TO FLIP")+'</small></div><div class="ba">'+(c.t?'<b class="'+(["MYTH","RISK","CHECK IT","PASSIVE","AGGRESSIVE"].indexOf(c.t)>-1?"no":"")+'">'+esc(c.t)+'</b>':'')+'<span>'+md(c.b)+'</span></div></div></div>'}).join("")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  s.querySelectorAll(".flip").forEach(function(f){f.onclick=function(e){e.stopPropagation();f.classList.toggle("f")}});};
R.bars=function(s,o){if(o.dark)s.className+=" dark";var mx=o.max||Math.max.apply(null,o.items.map(function(i){return i.v}));
  s.innerHTML='<div class="kicker">'+esc(o.k||"The data")+'</div><h2>'+md(o.h)+'</h2><div class="bars">'+o.items.map(function(i,k){return '<div class="bar"><div>'+md(i.l)+'</div><div class="tr"><div class="fl" data-w="'+(i.v/mx*100)+'" style="background:'+(i.c||COLORS[k%COLORS.length])+'">'+esc(i.t||i.v)+'</div></div></div>'}).join("")+'</div>'+(o.src?'<div class="cap">'+md(o.src)+'</div>':'');
  s._enter=function(){setTimeout(function(){s.querySelectorAll(".fl").forEach(function(f){f.style.width=f.dataset.w+"%"})},150)};s._leave=function(){s.querySelectorAll(".fl").forEach(function(f){f.style.width=0})};};
R.vbars=function(s,o){var mx=o.max||Math.max.apply(null,o.items.map(function(i){return i.v}));
  s.innerHTML='<div class="kicker">'+esc(o.k||"The data")+'</div><h2>'+md(o.h)+'</h2><div class="vbars">'+o.items.map(function(i,k){return '<div class="vb"><div class="v">'+esc(i.t||i.v)+'</div><div class="col" data-h="'+(i.v/mx*100)+'" style="background:'+(i.c||COLORS[k%COLORS.length])+'"></div></div>'}).join("")+'</div><div class="vlab">'+o.items.map(function(i){return '<div>'+md(i.l)+'</div>'}).join("")+'</div>'+(o.src?'<div class="cap">'+md(o.src)+'</div>':'');
  s._enter=function(){setTimeout(function(){s.querySelectorAll(".vb").forEach(function(v){v.classList.add("go");v.querySelector(".col").style.height=(v.querySelector(".col").dataset.h*.82)+"%"})},150)};s._leave=function(){s.querySelectorAll(".vb").forEach(function(v){v.classList.remove("go");v.querySelector(".col").style.height=0})};};
R.line=function(s,o){var W=1100,H=420,xs=o.x,ys=o.y,mx=o.max||Math.max.apply(null,ys),x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs);
  function X(v){return 70+(v-x0)/(x1-x0)*(W-110)}function Y(v){return H-50-(v/mx)*(H-90)}
  var d=xs.map(function(x,i){return (i?"L":"M")+X(x).toFixed(1)+","+Y(ys[i]).toFixed(1)}).join(" ");
  var pts=xs.map(function(x,i){return '<circle cx="'+X(x)+'" cy="'+Y(ys[i])+'" r="7" fill="#1d3557"/>'+((o.label||[]).indexOf(i)>-1?'<text x="'+X(x)+'" y="'+(Y(ys[i])-18)+'" text-anchor="middle" font-size="26" font-weight="800" fill="#c0392b">'+ys[i]+(o.unit||"")+'</text>':'')}).join("");
  var ax=xs.map(function(x){return '<text x="'+X(x)+'" y="'+(H-14)+'" text-anchor="middle" font-size="18" fill="#4d5b69">'+x+'</text>'}).join("");
  s.innerHTML='<div class="kicker">'+esc(o.k||"The trend")+'</div><h2>'+md(o.h)+'</h2><svg class="line" viewBox="0 0 '+W+' '+H+'" style="width:100%;flex:1"><line x1="70" x2="'+(W-40)+'" y1="'+(H-50)+'" y2="'+(H-50)+'" stroke="#141d29" stroke-width="2"/><path class="ln" d="'+d+'" fill="none" stroke="#1d3557" stroke-width="6" stroke-linejoin="round"/>'+pts+ax+'</svg>'+(o.src?'<div class="cap">'+md(o.src)+'</div>':'');
  s._enter=function(){setTimeout(function(){s.querySelector("svg").classList.add("go")},150)};s._leave=function(){s.querySelector("svg").classList.remove("go")};};
R.flow=function(s,o){if(o.dark)s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"Step by step")+'</div><h2>'+md(o.h)+'</h2><div class="flow">'+o.steps.map(function(x,i){return '<div class="fs frag" style="background:'+(x.c||COLORS[i%COLORS.length])+'"><div class="k">'+(i+1)+'</div><div class="t">'+md(x.t)+'</div><div class="d">'+md(x.d||"")+'</div></div>'}).join("")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
R.poll=function(s,o){s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"Class poll: tap + for each vote")+'</div><h2'+(o.q.length>85?' class="long"':'')+'>'+md(o.q)+'</h2><div class="poll">'+o.opts.map(function(x,i){return '<div class="prow"><button data-i="'+i+'">+</button><div>'+md(x)+'</div><div class="tr"><div class="fl"></div></div><div class="pc">0</div></div>'}).join("")+'</div><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:14px">'+(o.after?'<button class="wbtn alt pans">Show the answer</button>':'')+'<button class="wbtn alt preset" style="font-size:18px;padding:10px 18px;opacity:.85">↺ Reset votes</button></div>'+(o.after?'<div class="reveal" style="display:none">'+md(o.after)+'</div>':'');
  var c=o.opts.map(function(){return 0});function draw(){var t=Math.max(1,c.reduce(function(a,b){return a+b},0));s.querySelectorAll(".prow").forEach(function(r,i){r.querySelector(".fl").style.width=(c[i]/t*100)+"%";r.querySelector(".pc").textContent=c[i]})}
  s.querySelectorAll(".prow button").forEach(function(b){b.onclick=function(e){e.stopPropagation();c[+b.dataset.i]++;draw()}});
  var a=s.querySelector(".pans");if(a)a.onclick=function(e){e.stopPropagation();s.querySelector(".reveal").style.display="block";a.style.display="none"};
  s.querySelector(".preset").onclick=function(e){e.stopPropagation();c=c.map(function(){return 0});draw();if(a){a.style.display="";s.querySelector(".reveal").style.display="none"}};};
R.sim=function(s,o){s.className+=" teal";s.innerHTML='<div class="kicker">Today’s simulation · about '+(o.min||35)+' minutes</div><h2>'+md(o.h)+'</h2><div class="steps">'+o.steps.map(function(x){return '<span>'+md(x)+'</span>'}).join("")+'</div><div class="simcard"><a class="go" href="'+o.url+'" target="_blank" rel="noopener">Open it ▶</a><div><a href="'+o.url+'" target="_blank" rel="noopener">'+esc(o.url.replace("https://",""))+'</a><div style="font-size:18px;color:#4d5b69;margin-top:6px">Also in Schoology. Screenshot your results card when you finish.</div></div></div>';};
R.discuss=function(s,o){s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"Discuss")+'</div><h2>'+md(o.h||"Talk it out")+'</h2><ol class="disc">'+o.qs.map(function(q){return '<li class="frag">'+md(q)+'</li>'}).join("")+'</ol>'+(o.timer?timer(o.timer,"Table talk"):"");};
R.links=function(s,o){if(o.dark)s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2>'+(o.lead?'<p class="lead">'+md(o.lead)+'</p>':'')+'<div class="cards" style="grid-template-columns:repeat('+(o.cols||o.items.length)+',1fr)">'+o.items.map(function(i,k){return '<div class="card frag" style="background:'+(i.c||COLORS[k%COLORS.length])+'"><b>'+md(i.t)+'</b>'+md(i.d)+'<div style="margin-top:12px"><a class="ytbtn" href="'+esc(i.url)+'" target="_blank" rel="noopener" style="display:inline-block;background:#fff;color:#111;border-radius:999px;padding:8px 16px;font-weight:700;text-decoration:none;font-size:16px">'+esc(i.btn||"Open")+' ↗</a></div></div>'}).join("")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
/* Interactive horizontal bars: animate in, count up, tap a bar for details */
R.hbars=function(s,o){s.className+=" dark";
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="hbw"><div class="hbl">'+o.items.map(function(it,i){return '<button class="hbr" data-i="'+i+'"><span class="hbn">'+md(it.l)+'</span><span class="hbt"><span class="hbf" style="--c:'+(it.c||"var(--amber)")+'" data-w="'+it.v+'"></span><span class="hbv" data-v="'+it.v+'">0'+(o.unit||"%")+'</span></span></button>'}).join("")+'</div><div class="hbd" id="hbd"><div class="hbdk">'+esc(o.tap||"Tap a bar for the details")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".hbd");
  s.querySelectorAll(".hbr").forEach(function(b){b.onclick=function(){s.querySelectorAll(".hbr").forEach(function(x){x.classList.remove("on")});b.classList.add("on");var it=o.items[+b.dataset.i];d.innerHTML='<div class="hbdn" style="color:'+(it.c||"var(--amber)")+'">'+esc(it.t||it.v+(o.unit||"%"))+'</div><div class="hbdl">'+md(it.l)+'</div><p>'+md(it.d||"")+'</p>'+(it.src?'<div class="hbds">'+md(it.src)+'</div>':'');};});
  function run(){s.querySelectorAll(".hbf").forEach(function(f,i){f.style.width="0";setTimeout(function(){f.style.width=f.dataset.w+"%"},120+i*350)});
    s.querySelectorAll(".hbv").forEach(function(v,i){var t=+v.dataset.v,st=null;setTimeout(function(){function step(ts){if(!st)st=ts;var p=Math.min(1,(ts-st)/900);v.textContent=(t%1?(t*p).toFixed(t<1?1:t*10%1?2:1):Math.round(t*p))+(o.unit||"%");if(p<1)requestAnimationFrame(step)}requestAnimationFrame(step)},120+i*350)});}
  s._enter=function(){setTimeout(run,150)};};
/* Cost builder: tap each consequence to add it; animated stacked bar and running total */
R.costbuild=function(s,o){s.className+=" dark";
  var max=o.items.reduce(function(a,it){return a+it.v},0);
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="cbw"><div><div class="cbi">'+o.items.map(function(it,i){return '<button class="cbb" data-i="'+i+'" style="--c:'+it.c+'"><b>'+esc(it.l)+'</b><span>$'+it.v.toLocaleString("en-US")+'</span><small>'+md(it.d||"")+'</small></button>'}).join("")+'</div><div class="cbbar">'+o.items.map(function(it,i){return '<span class="cbs" data-i="'+i+'" style="background:'+it.c+';width:0"></span>'}).join("")+'</div><div class="cbctl"><button class="cbtn" id="cball">'+esc(o.all||"Add them all")+'</button><button class="cbtn" id="cbclr">'+esc(o.clear||"Start over")+'</button></div></div><div class="cbr"><div class="cblab">'+esc(o.totl||"Running total")+'</div><div class="cbtot">$0</div><div class="cbx">'+(o.extra||[]).map(function(x){return '<div class="cbxi frag"><b>'+md(x.t)+'</b><span>'+md(x.d)+'</span></div>'}).join("")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var on={},tot=s.querySelector(".cbtot"),cur=0,anim=null;
  function upd(){var t=0;o.items.forEach(function(it,i){var sp=s.querySelector('.cbs[data-i="'+i+'"]'),b=s.querySelector('.cbb[data-i="'+i+'"]');sp.style.width=on[i]?(it.v/max*100)+"%":"0";b.classList.toggle("on",!!on[i]);if(on[i])t+=it.v;});
    var from=cur,st=null;cancelAnimationFrame(anim);function step(ts){if(!st)st=ts;var p=Math.min(1,(ts-st)/600);cur=Math.round(from+(t-from)*p);tot.textContent="$"+cur.toLocaleString("en-US");if(p<1)anim=requestAnimationFrame(step)}anim=requestAnimationFrame(step);}
  s.querySelectorAll(".cbb").forEach(function(b){b.onclick=function(){var i=+b.dataset.i;on[i]=!on[i];upd();};});
  s.querySelector("#cball").onclick=function(){var k=0;o.items.forEach(function(it,i){if(!on[i]){setTimeout(function(){on[i]=true;upd()},k*350);k++;}})};
  s.querySelector("#cbclr").onclick=function(){on={};upd()};
};
R.cards=function(s,o){if(o.dark)s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="cards" style="grid-template-columns:repeat('+(o.cols||o.items.length)+',1fr)">'+o.items.map(function(i,k){return '<div class="card frag" style="background:'+(i.c||COLORS[k%COLORS.length])+'"><b>'+md(i.t)+'</b>'+md(i.d)+'</div>'}).join("")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
R.chat=function(s,o){s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="split"><div class="chat">'+o.msgs.map(function(m){return '<div class="bub frag '+(m[0]==="me"?"m":"t")+'">'+(m[0]!=="me"?'<b style="font-size:14px;display:block;opacity:.7">'+esc(m[0])+'</b>':'')+md(m[1])+'</div>'}).join("")+'</div><ul class="pts">'+o.pts.map(function(p){return '<li class="frag">'+md(p)+'</li>'}).join("")+'</ul></div>';};
/* Interactive age-crime curve: o.x ages, o.series [{l,c,y,n,peak,on}], o.stages [[age,text]], o.band [from,to,label] */
R.agecurve=function(s,o){s.className+=" dark";var W=820,H=400,L=78,B=44,T=46,Rt=18,xs=o.x,x0=10,x1=64;
  function X(v){return L+(v-x0)/(x1-x0)*(W-L-Rt)}function Y(v){return H-B-v/100*(H-B-T)}
  var g="";[0,25,50,75,100].forEach(function(v){g+='<line x1="'+L+'" x2="'+(W-Rt)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="rgba(255,255,255,.13)"/><text x="'+(L-10)+'" y="'+(Y(v)+6)+'" text-anchor="end" font-size="16" fill="rgba(255,255,255,.7)">'+v+'%</text>'});
  [10,15,20,25,30,40,50,60].forEach(function(a){g+='<text x="'+X(a)+'" y="'+(H-B+26)+'" text-anchor="middle" font-size="16" fill="rgba(255,255,255,.75)">'+a+'</text>'});
  var bd=o.band?'<rect x="'+X(o.band[0])+'" y="'+T+'" width="'+(X(o.band[1])-X(o.band[0]))+'" height="'+(H-B-T)+'" fill="url(#pfcg)"/><path d="M'+X(o.band[0])+' '+(T-6)+'V'+(T-14)+'H'+X(o.band[1])+'V'+(T-6)+'" fill="none" stroke="#c4a6ff" stroke-width="2.5"/><text class="bandl" x="'+((X(o.band[0])+X(o.band[1]))/2)+'" y="'+(T-22)+'" text-anchor="middle" font-size="15" font-weight="700" fill="#e9dcff">'+esc(o.band[2])+'</text>':"";
  var lines=o.series.map(function(r,i){var d=xs.map(function(x,j){return (j?"L":"M")+X(x).toFixed(1)+","+Y(r.y[j]).toFixed(1)}).join(" ");
    var pj=r.y.indexOf(100);return '<g class="ser" data-i="'+i+'"><path d="'+d+'" fill="none" stroke="'+r.c+'" stroke-width="'+(r.thick?6:4.5)+'" stroke-linejoin="round" stroke-linecap="round"'+(r.dash?' stroke-dasharray="10 8"':'')+'/><g class="pk"><circle cx="'+X(xs[pj])+'" cy="'+Y(100)+'" r="9" fill="'+r.c+'" stroke="#fff" stroke-width="3"/></g></g>'}).join("");
  var chips=o.series.map(function(r,i){return '<button class="acchip" data-i="'+i+'" style="--cc:'+r.c+'"><i></i><span>'+esc(r.l)+'</span><b class="acv"></b></button>'}).join("");
  s.innerHTML='<div class="kicker">'+esc(o.k||"Interactive data")+'</div><h2>'+md(o.h)+'</h2><div class="acw"><div class="acl"><svg viewBox="0 0 '+W+' '+H+'"><defs><linearGradient id="pfcg" x1="0" x2="1"><stop offset="0" stop-color="#b48cff" stop-opacity=".30"/><stop offset="1" stop-color="#b48cff" stop-opacity=".04"/></linearGradient><clipPath id="acclip"><rect class="cliprect" x="0" y="0" width="'+W+'" height="'+H+'"/></clipPath></defs>'+bd+g+
    '<text x="'+((L+W-Rt)/2)+'" y="'+(H-2)+'" text-anchor="middle" font-size="16" font-weight="700" fill="rgba(255,255,255,.85)">'+esc(o.xl||"Age")+'</text><text transform="translate(18,'+((T+H-B)/2)+') rotate(-90)" text-anchor="middle" font-size="15" font-weight="700" fill="rgba(255,255,255,.85)">'+esc(o.yl||"% of peak")+'</text>'+
    '<g clip-path="url(#acclip)">'+lines+'</g><line class="cur" y1="'+T+'" y2="'+(H-B)+'" stroke="#fff" stroke-width="2" stroke-dasharray="4 5"/></svg>'+
    '<div class="acctl"><button class="wbtn acplay">▶ Play ages 10 to 64</button><input type="range" min="10" max="64" step="1" value="64" aria-label="Age"><button class="wbtn alt acpk">Show peaks</button></div></div>'+
    '<div class="acr"><div class="acage"><small>Age</small><b class="acn">64</b></div><div class="acst"></div><div class="acchips">'+chips+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var on=o.series.map(function(r){return r.on!==false}),age=64,raf=null,pk=false,rng=s.querySelector("input"),cr=s.querySelector(".cliprect"),cur=s.querySelector(".cur");
  function val(r,a){for(var j=0;j<xs.length-1;j++){if(a<=xs[j+1]){if(a<xs[j])return r.y[j];var t=(a-xs[j])/(xs[j+1]-xs[j]);return Math.round(r.y[j]+t*(r.y[j+1]-r.y[j]))}}return r.y[xs.length-1]}
  function draw(){var ax=X(Math.max(x0,age));cr.setAttribute("width",ax);cur.setAttribute("x1",ax);cur.setAttribute("x2",ax);
    s.querySelector(".acn").textContent=Math.round(age);rng.value=Math.round(age);
    var st="";(o.stages||[]).forEach(function(x){if(age>=x[0])st=x[1]});s.querySelector(".acst").textContent=st;
    s.querySelectorAll(".ser").forEach(function(gg,i){var r=o.series[i];gg.style.display=on[i]?"":"none";gg.querySelector(".pk").style.display=pk&&age>=r.peak?"":"none"});
    s.querySelectorAll(".acchip").forEach(function(c,i){c.classList.toggle("off",!on[i]);c.querySelector(".acv").textContent=age<xs[0]?"":val(o.series[i],age)+"%"});}
  function stop(){if(raf){cancelAnimationFrame(raf);raf=null}s.querySelector(".acplay").textContent="▶ Play ages 10 to 64"}
  function play(){stop();age=x0;var t0=null;s.querySelector(".acplay").textContent="❚❚ Pause";function st(t){if(!t0)t0=t-((age-x0)/(x1-x0))*o.ms;var p=Math.min(1,(t-t0)/o.ms);age=x0+p*(x1-x0);draw();if(p<1)raf=requestAnimationFrame(st);else stop()}raf=requestAnimationFrame(st)}
  o.ms=o.ms||9000;
  s.querySelector(".acplay").onclick=function(e){e.stopPropagation();if(raf)stop();else play()};
  s.querySelector(".acpk").onclick=function(e){e.stopPropagation();pk=!pk;this.textContent=pk?"Hide peaks":"Show peaks";draw()};
  rng.oninput=function(){stop();age=+rng.value;draw()};rng.onclick=function(e){e.stopPropagation()};
  s.querySelectorAll(".acchip").forEach(function(c,i){c.onclick=function(e){e.stopPropagation();on[i]=!on[i];draw()}});
  s.querySelector("svg").addEventListener("click",function(e){e.stopPropagation();var b=this.getBoundingClientRect(),vx=(e.clientX-b.left)/b.width*W;stop();age=Math.max(x0,Math.min(x1,x0+(vx-L)/(W-L-Rt)*(x1-x0)));draw()});
  draw();s._enter=function(){play()};s._leave=function(){stop()};};
/* Interactive synapse */
R.synapse=function(s,o){s.className+=" dark";s.innerHTML='<div class="kicker">Interactive model</div><h2>'+md(o.h||"Run the synapse")+'</h2><div class="sim2"><canvas width="900" height="470"></canvas><div class="side"><button class="wbtn" data-m="n">1 · Natural reward</button><button class="wbtn" data-m="d">2 · Drug flood</button><button class="wbtn" data-m="t">3 · Tolerance</button><button class="wbtn" data-m="w">4 · Withdrawal</button><div class="meter"><div style="font-weight:800">Reward signal</div><div class="tube"><i></i></div><b class="sv">0</b></div></div></div>';
  var cv=s.querySelector("canvas"),cx=cv.getContext("2d"),dots=[],rec=8,blocked=false,raf;
  var cfg={n:[3,8,false,"A little dopamine, then pumps clear it."],d:[15,8,true,"A flood. Pumps blocked. Signal maxes out."],t:[15,5,true,"Same dose, fewer receptors: smaller signal."],w:[2,4,false,"No drug, fewer receptors: signal below normal."]};
  function set(m){var c=cfg[m];rec=c[1];blocked=c[2];dots=[];for(var i=0;i<c[0];i++)dots.push({x:150+Math.random()*600,y:120,vx:(Math.random()-.5)*2,vy:1+Math.random()*1.5});
    var sig=Math.min(rec,Math.round(c[0]*rec/8));s.querySelector(".meter i").style.height=(sig/8*100)+"%";s.querySelector(".sv").textContent=sig;
    s.querySelectorAll(".side .wbtn").forEach(function(b){b.classList.toggle("sel",b.dataset.m===m)});cap=c[3];}
  var cap="";function draw(){cx.fillStyle="#0f1a2b";cx.fillRect(0,0,900,470);cx.fillStyle="#3b5f8f";rr(60,20,780,80,30);cx.fillStyle="#2c5a3f";rr(60,380,780,70,20);
    cx.fillStyle="#fff";cx.font="bold 22px Arial";cx.textAlign="center";cx.fillText("SENDING NEURON",450,68);cx.fillText("RECEIVING NEURON",450,422);
    for(var i=0;i<8;i++){var x=135+i*90;cx.strokeStyle=i<rec?"#e0a100":"#56606e";cx.lineWidth=6;cx.beginPath();cx.moveTo(x-22,345);cx.lineTo(x-16,375);cx.lineTo(x+16,375);cx.lineTo(x+22,345);cx.stroke();if(i>=rec){cx.fillStyle="#8a94a3";cx.font="16px Arial";cx.fillText("gone",x,365)}}
    [30,870].forEach(function(x){cx.fillStyle=blocked?"#56606e":"#5ad1c1";rr(x-18,180,36,110,10);cx.fillStyle="#fff";cx.font="bold 22px Arial";cx.fillText(blocked?"✕":"↑",x,243)});
    dots.forEach(function(d){d.x+=d.vx;d.y+=d.vy;if(d.y>330||d.y<110)d.vy*=-1;if(d.x<80||d.x>820)d.vx*=-1;cx.fillStyle="#ffd166";cx.beginPath();cx.arc(d.x,d.y,9,0,7);cx.fill()});
    cx.fillStyle="#fff";cx.font="20px Arial";cx.fillText(cap,450,140);raf=requestAnimationFrame(draw);}
  function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.fill();}
  s.querySelectorAll(".side .wbtn").forEach(function(b){b.onclick=function(e){e.stopPropagation();set(b.dataset.m)}});
  s._enter=function(){set("n");draw()};s._leave=function(){cancelAnimationFrame(raf)};};
/* Interactive BAC */
R.bac=function(s,o){s.className+=" dark";s.innerHTML='<div class="kicker">Interactive model</div><h2>'+md(o.h||"Blood alcohol: try it")+'</h2><div class="bacw"><div><label>Body weight: <span class="lb"></span> lb</label><input type="range" class="w" min="100" max="250" step="5" value="150"><label>Standard drinks: <span class="dr"></span></label><input type="range" class="d" min="0" max="10" value="2"><label>Hours since first drink: <span class="hr"></span></label><input type="range" class="h" min="0" max="8" step=".5" value="1"><div style="margin-top:14px;display:flex;gap:10px"><button class="wbtn sel" data-r=".68">More muscle</button><button class="wbtn alt" data-r=".55">More body fat</button></div></div><div><div class="big">0.000</div><div class="gauge"><i></i><span style="left:'+(2/30*100)+'%">0.02</span><span style="left:'+(8/30*100)+'%">0.08</span></div><div class="eff"></div></div></div><div class="cap" style="color:rgba(255,255,255,.65)">Widmark estimate. Real BAC also depends on food, pace, medicines and genetics. Only time lowers it: about 0.015 per hour.</div>';
  var r=.68,E=[[.02,"Over Delaware’s 0.02 limit for drivers under 21"],[.05,"Judgment and self-control drop"],[.08,"Adult legal limit: poor coordination"],[.1,"Slurred speech, slow reactions"],[.15,"Major loss of balance, vomiting"],[.2,"Confusion, blackouts"],[.3,"Risk of passing out, alcohol poisoning, death"]];
  function up(){var w=+s.querySelector(".w").value,d=+s.querySelector(".d").value,h=+s.querySelector(".h").value;s.querySelector(".lb").textContent=w;s.querySelector(".dr").textContent=d;s.querySelector(".hr").textContent=h;
    var b=Math.max(0,d*14/(w*453.6*r)*100-.015*h);s.querySelector(".big").textContent=b.toFixed(3);var g=s.querySelector(".gauge i");g.style.width=Math.min(100,b/.3*100)+"%";g.style.background=b>=.08?"#c0392b":b>=.02?"#e0a100":"#5ad1c1";
    var e="Little effect you can feel. Not zero.";E.forEach(function(x){if(b>=x[0])e=x[1]});s.querySelector(".eff").textContent=e;}
  s.querySelectorAll("input").forEach(function(i){i.oninput=up;i.onclick=function(e){e.stopPropagation()}});
  s.querySelectorAll("[data-r]").forEach(function(b){b.onclick=function(e){e.stopPropagation();r=+b.dataset.r;s.querySelectorAll("[data-r]").forEach(function(x){x.className="wbtn"+(x===b?" sel":" alt")});up()}});up();};
/* Animated body-size + tolerance BAC sim: body scales with weight, plays a night hour by hour, keeps earlier runs as ghost lines */
function T(x){return window.I18N?window.I18N.tr(x):x}
function TS(x){var w=(x.match(/^\s*/)||[""])[0];return x.trim()?w+T(x.trim()):x}
function figure(id){return '<circle cx="120" cy="52" r="34"/><path d="M78 100 Q120 88 162 100 L176 214 Q120 226 64 214 Z"/><path d="M80 104 L48 200 L62 206 L92 128 Z M160 104 L192 200 L178 206 L148 128 Z"/><path d="M70 210 L170 210 L160 392 L132 392 L122 250 L118 250 L108 392 L80 392 Z"/>';}
R.bodybac=function(s,o){s.className+=" dark";
  var W=560,H=360,L=58,B=40,Tp=16,Rt=14,YM=.25,XM=8;
  function X(h){return L+h/XM*(W-L-Rt)}function Y(b){return H-B-Math.min(b,YM)/YM*(H-B-Tp)}
  var g="";[0,.05,.1,.15,.2,.25].forEach(function(v){g+='<line x1="'+L+'" x2="'+(W-Rt)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="rgba(255,255,255,.1)"/><text x="'+(L-8)+'" y="'+(Y(v)+5)+'" text-anchor="end" font-size="14" fill="rgba(255,255,255,.65)">'+v.toFixed(2)+'</text>'});
  for(var h=0;h<=XM;h+=2)g+='<text x="'+X(h)+'" y="'+(H-B+20)+'" text-anchor="'+(h===XM?"end":"middle")+'" font-size="14" fill="rgba(255,255,255,.7)">'+clock(h)+'</text>';
  g+='<line x1="'+L+'" x2="'+(W-Rt)+'" y1="'+Y(.08)+'" y2="'+Y(.08)+'" stroke="#f87171" stroke-width="2" stroke-dasharray="7 6"/><text x="'+(W-Rt-4)+'" y="'+(Y(.08)-6)+'" text-anchor="end" font-size="13" font-weight="700" fill="#f87171">0.08 adult limit</text>';
  g+='<line x1="'+L+'" x2="'+(W-Rt)+'" y1="'+Y(.02)+'" y2="'+Y(.02)+'" stroke="#facc15" stroke-width="2" stroke-dasharray="7 6"/><text x="'+(W-Rt-4)+'" y="'+(Y(.02)-6)+'" text-anchor="end" font-size="13" font-weight="700" fill="#facc15">0.02 under 21</text>';
  s.innerHTML='<div class="kicker">'+esc(o.k||"Interactive model")+'</div><h2>'+md(o.h)+'</h2><div class="bbw">'+
   '<div class="bbc"><label>'+esc(T("Body weight"))+' <b class="bbwv"></b></label><input type="range" class="bbw-w" min="100" max="250" step="5" value="'+(o.w||150)+'">'+
   '<div class="bbrow bbr"><button data-r=".68" class="sel">'+esc(T("More muscle"))+'</button><button data-r=".55">'+esc(T("More body fat"))+'</button></div>'+
   '<label>'+esc(T("Drinks"))+' <b class="bbdv"></b></label><input type="range" class="bbw-d" min="1" max="8" step="1" value="'+(o.d||4)+'">'+
   '<label>'+esc(T("Tolerance"))+'</label><div class="bbrow bbt"><button data-t="1" class="sel">'+esc(T("None"))+'</button><button data-t=".7">'+esc(T("Some"))+'</button><button data-t=".45">'+esc(T("High"))+'</button></div>'+
   '<div class="bbrow"><button class="bbplay">▶ '+esc(T("Play the night"))+'</button><button class="bbclr">'+esc(T("Clear lines"))+'</button></div></div>'+
   '<div class="bbfig"><div class="bbclock"></div><svg viewBox="0 0 240 400" class="bbsvg"><defs><clipPath id="bbclip"><g class="bbshape">'+figure()+'</g></clipPath></defs><g class="bbsway"><g class="bbscale"><g fill="#1e293b" stroke="rgba(255,255,255,.55)" stroke-width="3">'+figure()+'</g><g clip-path="url(#bbclip)"><rect class="bbfill" x="0" y="0" width="240" height="400" fill="#38bdf8" opacity=".35"/><g class="bbbub"></g></g><g class="bbeyes" fill="#fff"><circle cx="107" cy="48" r="5"/><circle cx="133" cy="48" r="5"/></g></g></g></svg><div class="bbcups"></div><div class="bbwater"></div></div>'+
   '<div class="bbch"><svg viewBox="0 0 '+W+' '+H+'">'+g+'<g class="bbghost"></g><path class="bbfelt" fill="none" stroke="#c4b5fd" stroke-width="3" stroke-dasharray="3 6" stroke-linecap="round"/><path class="bbline" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><circle class="bbdot" r="8" fill="#fff" cx="-20" cy="-20"/></svg>'+
   '<div class="bbread"><div><small>'+esc(T("Real BAC"))+'</small><b class="bbreal">0.000</b></div><div class="bbfw"><small>'+esc(T("Feels like"))+'</small><b class="bbfelt2">0.000</b></div><div class="bbeff"></div></div></div></div>'+
   '<div class="cap bbmsg"></div>';
  var q=function(c){return s.querySelector(c)},w,d,r=.68,tf=1,raf=null,tNow=0,ghosts=[],curve=[];
  var GC=["#38bdf8","#fb923c","#4ade80"];
  var E=[[0,"Little effect you can feel. Not zero."],[.02,"Relaxed, judgment starts to slip"],[.05,"Judgment and self-control drop"],[.08,"Poor coordination, slow reactions"],[.1,"Slurred speech, stumbling"],[.15,"Major loss of balance, vomiting"],[.2,"Confusion, blackouts"],[.3,"Risk of passing out, alcohol poisoning, death"]];
  function clock(h){var m=Math.round((21+h)*60)%(24*60),hh=Math.floor(m/60),mm=m%60,ap=hh>=12?"PM":"AM";hh=hh%12||12;return hh+":"+("0"+mm).slice(-2)+" "+ap}
  function model(){var dt=1/60,pts=[],abs=0,el=0,gr=w*453.6*r,pace=.4;for(var t=0;t<=XM+1e-9;t+=dt){abs=0;for(var i=0;i<d;i++){var st=i*pace;abs+=14*Math.max(0,Math.min(1,(t-st)/.75))}var raw=abs/gr*100;var b=raw-el;if(b>0)el+=.015*dt;else{el=raw;b=0}pts.push([t,Math.max(0,b)])}return pts}
  function path(p,k,f){var out="";for(var i=0;i<p.length;i+=2){if(p[i][0]>k)break;out+=(out?"L":"M")+X(p[i][0]).toFixed(1)+","+Y(p[i][1]*(f||1)).toFixed(1)}return out}
  function at(t){var i=Math.min(curve.length-1,Math.round(t*60));return curve[i][1]}
  function color(b){return b>=.08?"#ef4444":b>=.02?"#f59e0b":"#38bdf8"}
  function effect(b){var e="";E.forEach(function(x){if(b>=x[0])e=x[1]});return T(e)}
  function readParams(){w=+q(".bbw-w").value;d=+q(".bbw-d").value;q(".bbwv").textContent=w+" lb";q(".bbdv").textContent=d;
    var sc=.72+(w-100)/150*.62;q(".bbscale").setAttribute("transform","translate(120 392) scale("+sc.toFixed(3)+" "+(.96+(w-100)/150*.06).toFixed(3)+") translate(-120 -392)");
    q(".bbshape").setAttribute("transform",q(".bbscale").getAttribute("transform"));
    var L2=Math.round(w*.4536*r);q(".bbwater").textContent=T("Body water about")+" "+L2+" L";
    var c="";for(var i=0;i<d;i++)c+='<span class="bbcup" data-i="'+i+'"></span>';q(".bbcups").innerHTML=c;q(".bbfw").style.display=tf<1?"":"none";}
  function draw(){var b=at(tNow),f=b*tf;q(".bbline").setAttribute("d",path(curve,tNow));q(".bbline").setAttribute("stroke",color(Math.max.apply(null,curve.slice(0,Math.round(tNow*60)+1).map(function(p){return p[1]}))));
    q(".bbfelt").setAttribute("d",tf<1?path(curve,tNow,tf):"");q(".bbdot").setAttribute("cx",X(tNow));q(".bbdot").setAttribute("cy",Y(b));q(".bbdot").setAttribute("fill",color(b));
    q(".bbreal").textContent=b.toFixed(3);q(".bbreal").style.color=color(b);q(".bbfelt2").textContent=f.toFixed(3);
    q(".bbeff").innerHTML='<b>'+esc(T("Body:"))+'</b> '+esc(effect(b))+(tf<1?'<br><b>'+esc(T("Looks and feels:"))+'</b> '+esc(effect(f)):"");
    q(".bbclock").textContent=clock(tNow);q(".bbfill").setAttribute("fill",color(b));q(".bbfill").setAttribute("opacity",(.25+Math.min(1,b/.2)*.6).toFixed(2));
    s.querySelectorAll(".bbcup").forEach(function(c,i){c.classList.toggle("on",tNow>=i*.4)});
    var m="";if(tf<1&&b>=.02)m=T("Tolerance hides the warning signs. The BAC, the slower reactions and the damage to the liver and brain are the same. Needing more drinks to feel it is a warning sign of alcohol use disorder.");
    else if(b>=.08)m=T("Over the adult legal limit. Only time brings it down: about 0.015 per hour.");
    else m=T("Alcohol spreads through the water in the body. A bigger body has more water, so the same drinks make a lower BAC.");
    q(".bbmsg").textContent=m;sway=Math.min(1,f/.15);}
  var sway=0,ph=0,sr=null;function swayLoop(){ph+=.05;q(".bbsway").setAttribute("transform","rotate("+(Math.sin(ph)*sway*9).toFixed(2)+" 120 392)");var bub="";if(sway>0){for(var i=0;i<6;i++){var y=380-((ph*40+i*67)%330);bub+='<circle cx="'+(90+((i*37)%60))+'" cy="'+y.toFixed(0)+'" r="'+(3+i%3)+'" fill="rgba(255,255,255,.35)"/>'}}q(".bbbub").innerHTML=bub;sr=requestAnimationFrame(swayLoop)}
  function stop(){if(raf){cancelAnimationFrame(raf);raf=null}q(".bbplay").textContent="▶ "+T("Play the night")}
  function lab(){return w+" lb · "+d+" "+T("drinks")+(r<.6?" · "+T("more body fat"):"")}
  function keepGhost(){if(!curve.length)return;var l=lab();ghosts=ghosts.filter(function(x){return x.l!==l});ghosts.push({d:path(curve,XM),c:GC[ghosts.length%GC.length],l:l});if(ghosts.length>3)ghosts.shift();ghosts.forEach(function(x,i){x.c=GC[i]});
    q(".bbghost").innerHTML=ghosts.map(function(x,i){var pk=0;return '<path d="'+x.d+'" fill="none" stroke="'+x.c+'" stroke-width="3" opacity=".55"/><text x="'+(W-Rt-4)+'" y="'+(Tp+18+i*18)+'" text-anchor="end" font-size="14" font-weight="700" fill="'+x.c+'">'+esc(x.l)+'</text>'}).join("")}
  function play(){stop();readParams();curve=model();tNow=0;var t0=null,ms=o.ms||9000;q(".bbplay").textContent="❚❚ "+T("Pause");
    function st(ts){if(!t0)t0=ts;tNow=Math.min(XM,(ts-t0)/ms*XM);draw();if(tNow<XM)raf=requestAnimationFrame(st);else{raf=null;q(".bbplay").textContent="▶ "+T("Play the night")}}raf=requestAnimationFrame(st)}
  var pend=false;function changed(){stop();if(!pend){keepGhost();pend=true}readParams();curve=model();tNow=XM;draw()}
  s.querySelectorAll("input").forEach(function(i){i.oninput=changed;i.onchange=function(){pend=false};i.onclick=function(e){e.stopPropagation()}});
  s.querySelectorAll(".bbr button").forEach(function(b){b.onclick=function(e){e.stopPropagation();if(+b.dataset.r===r)return;keepGhost();pend=true;r=+b.dataset.r;s.querySelectorAll(".bbr button").forEach(function(x){x.classList.toggle("sel",x===b)});changed();pend=false}});
  s.querySelectorAll(".bbt button").forEach(function(b){b.onclick=function(e){e.stopPropagation();tf=+b.dataset.t;s.querySelectorAll(".bbt button").forEach(function(x){x.classList.toggle("sel",x===b)});readParams();draw()}});
  q(".bbplay").onclick=function(e){e.stopPropagation();if(raf)stop();else play()};
  q(".bbclr").onclick=function(e){e.stopPropagation();ghosts=[];q(".bbghost").innerHTML=""};
  readParams();curve=model();tNow=0;draw();
  s._enter=function(){if(!sr)swayLoop();setTimeout(play,400)};s._leave=function(){stop();cancelAnimationFrame(sr);sr=null};};
/* Tap-an-organ body map: o.items [{id:brain|mouth|heart|liver|stomach|cancer,l,t,d,src,c}] */
R.bodymap=function(s,o){s.className+=" dark";
  var P={brain:[120,40,"M96 40 Q96 14 120 14 Q144 14 144 40 Q144 52 120 52 Q96 52 96 40Z"],mouth:[120,82,"M112 74 h16 v30 h-16z"],heart:[132,138,"M132 150 L118 136 Q112 126 122 122 Q128 120 132 128 Q136 120 142 122 Q152 126 146 136Z"],liver:[104,170,"M86 160 Q110 150 128 162 Q118 182 94 180 Q84 174 86 160Z"],stomach:[138,180,"M130 166 Q150 160 152 178 Q152 196 136 196 Q126 194 130 182Z"],cancer:[120,300,""]};
  var spots=o.items.map(function(it,i){var p=P[it.id];if(!p||!p[2])return "";return '<g class="bmo" data-i="'+i+'" style="--c:'+it.c+'">'+(p[2]?'<path d="'+p[2]+'" fill="'+it.c+'" opacity=".85"/>':'')+'<circle class="bmp" cx="'+p[0]+'" cy="'+p[1]+'" r="14" fill="none" stroke="'+it.c+'" stroke-width="3"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="6" fill="#fff"/></g>'}).join("");
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="bmw"><svg viewBox="0 0 240 400" class="bmsvg"><g fill="#1e293b" stroke="rgba(255,255,255,.5)" stroke-width="3">'+figure()+'</g>'+spots+'</svg>'+
    '<div class="bml">'+o.items.map(function(it,i){return '<button class="bmb" data-i="'+i+'" style="--c:'+it.c+'"><i></i>'+esc(it.l)+'</button>'}).join("")+'</div>'+
    '<div class="hbd bmd"><div class="hbdk">'+esc(o.tap||"Tap an organ or a name")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".bmd");
  function pick(i){var it=o.items[i];s.querySelectorAll(".bmb,.bmo").forEach(function(x){x.classList.toggle("on",+x.dataset.i===i)});
    d.innerHTML='<div class="hbdn" style="color:'+it.c+'">'+md(it.t)+'</div><div class="hbdl">'+md(it.l)+'</div><p>'+md(it.d)+'</p>'+(it.src?'<div class="hbds">'+md(it.src)+'</div>':'');}
  s.querySelectorAll(".bmb,.bmo").forEach(function(b){b.onclick=function(e){e.stopPropagation();pick(+b.dataset.i)}});};
/* Choropleth with a year slider: o.map "world"|"us" (data from data/alcohol-maps.js), o.sel default area, o.bins, o.unit */
R.alcmap=function(s,o){s.className+=" dark";var M=(window.ALC_MAPS||{})[o.map];if(!M){s.innerHTML='<h2>'+md(o.h)+'</h2><p>Map data did not load.</p>';return}
  var RAMP=["#5a3a14","#7c4a12","#a15a10","#c86c0e","#e8850c","#f7a823","#fcd34d"],bins=o.bins,ny=M.y1-M.y0+1,yr=o.year||M.y1,sel=o.sel,raf=null;
  function bin(v){if(v==null)return -1;for(var i=0;i<bins.length;i++)if(v<bins[i])return i;return bins.length}
  function col(v){var b=bin(v);return b<0?"#334155":RAMP[b]}
  var DN=null;try{if(window.I18N&&I18N.lang==="es"&&window.Intl&&Intl.DisplayNames)DN=new Intl.DisplayNames(["es"],{type:"region"})}catch(e){}
  function nm(x){if(DN&&x.a2){try{return DN.of(x.a2)}catch(e){}}return T(x.n)}
  function val(id,y){var a=M.vals[id];return a?a[y-M.y0]:null}
  function perWeek(v){var L=o.map==="us"?v*3.785:v;return L*789/14/52}
  var paths=M.shapes.map(function(x,i){return '<path data-i="'+i+'" d="'+x.d+'"/>'}).join("");
  var leg=RAMP.slice(0,bins.length+1).map(function(c,i){return '<span><i style="background:'+c+'"></i>'+(i===0?"&lt;"+bins[0]:i===bins.length?bins[i-1]+"+":bins[i-1]+"–"+bins[i])+'</span>'}).join("")+'<span><i style="background:#334155"></i>'+esc(T("No data"))+'</span>';
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="amw"><div class="amm"><svg viewBox="0 0 '+M.w+' '+M.h+'" class="amsvg">'+paths+'</svg><div class="amtip"></div>'+
    '<div class="amctl"><button class="wbtn amplay">▶ '+esc(T("Play"))+' '+M.y0+'–'+M.y1+'</button><input type="range" min="'+M.y0+'" max="'+M.y1+'" value="'+yr+'" aria-label="Year"><b class="amyr"></b></div><div class="amleg"><b>'+esc(o.unit)+'</b>'+leg+'</div></div>'+
    '<div class="amd"></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var svg=s.querySelector("svg"),P=[].slice.call(svg.querySelectorAll("path")),rng=s.querySelector("input"),tip=s.querySelector(".amtip"),dp=s.querySelector(".amd");
  function spark(id){var W=300,H=110,a=M.vals[id]||[],ref=o.ref?(M.vals[o.ref]||M[o.ref]):null,all=a.concat(ref||[]).filter(function(v){return v!=null}),mx=Math.max.apply(null,all.concat([1]))*1.1;
    function X(i){return 8+i/(ny-1)*(W-16)}function Y(v){return H-18-v/mx*(H-30)}
    function line(arr,c,wd,da){var d="";arr.forEach(function(v,i){if(v==null)return;d+=(d?"L":"M")+X(i).toFixed(1)+","+Y(v).toFixed(1)});return d?'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+wd+'"'+(da?' stroke-dasharray="5 5"':'')+' stroke-linejoin="round"/>':""}
    var v=val(id,yr),k=yr-M.y0;
    return '<svg viewBox="0 0 '+W+' '+H+'" class="amsp">'+(ref&&id!==o.ref?line(ref,"rgba(255,255,255,.55)",2,1):"")+line(a,"#fcd34d",3)+(v!=null?'<circle cx="'+X(k)+'" cy="'+Y(v)+'" r="6" fill="#fcd34d" stroke="#08122a" stroke-width="2"/>':"")+'<text x="8" y="'+(H-2)+'" font-size="13" fill="rgba(255,255,255,.7)">'+M.y0+'</text><text x="'+(W-8)+'" y="'+(H-2)+'" text-anchor="end" font-size="13" fill="rgba(255,255,255,.7)">'+M.y1+'</text></svg>'+(ref&&id!==o.ref?'<div class="amk"><i></i>'+esc(T(o.refl))+'</div>':"");}
  function detail(){if(sel==null){dp.innerHTML='<div class="hbdk">'+esc(T("Tap a place on the map."))+'</div>';return}
    var sh=M.shapes.filter(function(x){return x.id===sel})[0],v=val(sel,yr);if(!sh)return;
    dp.innerHTML='<div class="amn">'+esc(nm(sh))+'</div><div class="amy">'+yr+'</div>'+(v==null?'<p>'+esc(T("No data for this year."))+'</p>':'<div class="amv">'+v.toFixed(o.map==="us"?2:1)+' <small>'+esc(T(o.short))+'</small></div><div class="amw2">≈ '+Math.round(perWeek(v))+' '+esc(T("standard drinks a week"))+'</div><div class="amnote">'+esc(T(o.per))+'</div>')+spark(sel)+(o.notes2&&o.notes2[sel]?'<p class="amx">'+md(o.notes2[sel])+'</p>':'');}
  function paint(){s.querySelector(".amyr").textContent=yr;rng.value=yr;P.forEach(function(p,i){var x=M.shapes[i];p.setAttribute("fill",col(val(x.id,yr)));p.classList.toggle("on",x.id===sel)});detail();}
  P.forEach(function(p,i){var x=M.shapes[i];
    p.onclick=function(e){e.stopPropagation();sel=x.id;paint()};
    p.onmousemove=function(e){var b=s.querySelector(".amm").getBoundingClientRect(),k=b.width/s.querySelector(".amm").offsetWidth,v=val(x.id,yr);tip.style.display="block";tip.style.left=((e.clientX-b.left)/k+14)+"px";tip.style.top=((e.clientY-b.top)/k-10)+"px";tip.innerHTML='<b>'+esc(nm(x))+'</b> '+(v==null?esc(T("no data")):v.toFixed(o.map==="us"?2:1)+" "+esc(T(o.short)))};
    p.onmouseleave=function(){tip.style.display="none"};});
  function stop(){if(raf){clearInterval(raf);raf=null}s.querySelector(".amplay").textContent="▶ "+T("Play")+" "+M.y0+"–"+M.y1}
  s.querySelector(".amplay").onclick=function(e){e.stopPropagation();if(raf){stop();return}yr=M.y0;paint();this.textContent="❚❚ "+T("Pause");raf=setInterval(function(){if(yr>=M.y1){stop();return}yr++;paint()},Math.max(180,7000/ny))};
  rng.oninput=function(){stop();yr=+rng.value;paint()};rng.onclick=function(e){e.stopPropagation()};
  paint();s._leave=stop;};
/* Tap-through timeline: o.events [{y,t,d,c}] */
R.timeline=function(s,o){if(o.dark)s.className+=" dark";var ev=o.events;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Timeline")+'</div><h2>'+md(o.h)+'</h2><div class="tlw"><div class="tlline"></div><div class="tlrow" style="grid-template-columns:repeat('+ev.length+',1fr)">'+ev.map(function(e,i){return '<button class="tlb" data-i="'+i+'" style="--c:'+(e.c||COLORS[i%COLORS.length])+'"><span class="tly">'+esc(e.y)+'</span><span class="tld"></span><span class="tlt">'+md(e.t)+'</span></button>'}).join("")+'</div><div class="tlbox"></div><div class="tlnav"><button class="cbtn tlp">◀ Back</button><button class="cbtn tln">Next ▶</button></div></div>'+(o.src?'<div class="cap">'+md(o.src)+'</div>':'');
  var cur=0,bs=[].slice.call(s.querySelectorAll(".tlb")),box=s.querySelector(".tlbox");
  function sel(i){cur=Math.max(0,Math.min(ev.length-1,i));bs.forEach(function(b,k){b.classList.toggle("on",k===cur);b.classList.toggle("seen",k<=cur)});box.style.setProperty("--c",ev[cur].c||COLORS[cur%COLORS.length]);box.innerHTML='<div class="tlh"><span>'+esc(ev[cur].y)+'</span> · <span>'+md(ev[cur].t)+'</span></div><div>'+md(ev[cur].d)+'</div>';}
  bs.forEach(function(b){b.onclick=function(e){e.stopPropagation();sel(+b.dataset.i)}});
  s.querySelector(".tlp").onclick=function(e){e.stopPropagation();sel(cur-1)};s.querySelector(".tln").onclick=function(e){e.stopPropagation();sel(cur+1)};
  s._enter=function(){sel(0)};sel(0);};
/* Lethal-dose size comparison on a penny, drawn to scale. o.items [{l,mg,t,d,c}], pile size from mass (powder cone) */
R.doses=function(s,o){s.className+=" dark";var PX=13;/* px per mm: penny 19.05 mm */
  function pile(mg){var V=mg/0.5,r=Math.cbrt(V/(0.2*Math.PI));return r}/* mm, bulk density ~0.5 mg/mm3, cone h=0.6r */
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="dsw" style="grid-template-columns:repeat('+o.items.length+',1fr)">'+o.items.map(function(it){var R_=19.05/2*PX,r=Math.max(.35,pile(it.mg))*PX,cx=R_+10,cy=R_+10,W=2*R_+20;
    return '<div class="ds frag"><svg viewBox="0 0 '+W+' '+W+'" class="pen"><defs><radialGradient id="cu" cx="40%" cy="35%"><stop offset="0" stop-color="#f0b27a"/><stop offset=".7" stop-color="#c77a3c"/><stop offset="1" stop-color="#8e4f22"/></radialGradient></defs><circle cx="'+cx+'" cy="'+cy+'" r="'+R_+'" fill="url(#cu)" stroke="#6e3b16" stroke-width="3"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(R_-14)+'" fill="none" stroke="rgba(110,59,22,.45)" stroke-width="2"/><text x="'+cx+'" y="'+(cy+R_*.62)+'" text-anchor="middle" font-size="20" font-weight="800" fill="rgba(90,45,15,.55)">LIBERTY · 1¢</text>'+
      '<ellipse cx="'+cx+'" cy="'+(cy+r*.25)+'" rx="'+r+'" ry="'+(r*.55)+'" fill="'+(it.c||"#fff")+'" stroke="rgba(0,0,0,.25)" stroke-width="1"/><path d="M'+(cx-r)+','+(cy+r*.25)+' Q'+cx+','+(cy-r*.9)+' '+(cx+r)+','+(cy+r*.25)+'" fill="'+(it.c||"#fff")+'"/>'+(r<12?'<circle cx="'+cx+'" cy="'+cy+'" r="'+(r+16)+'" fill="none" stroke="#ff5b4d" stroke-width="3" stroke-dasharray="6 5"/>':'')+'</svg><div class="dsn">'+md(it.l)+'</div><div class="dsm">'+md(it.t)+'</div><div class="dsd">'+md(it.d||"")+'</div></div>'}).join("")+'</div>'+(o.src?'<div class="cap" style="color:rgba(255,255,255,.75)">'+md(o.src)+'</div>':'');};
/* Chocolate chip cookie problem: o.n cookies, o.chips total, o.per chips per mg step, o.deadly threshold (chips) */
R.cookies=function(s,o){s.className+=" dark";var N=o.n||12,T=o.chips||60,DL=o.deadly||8,MG=o.mg||0.25;
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="ckw"><div class="ckside"><div class="bowl"><div class="dough"></div><div class="bchips"></div></div><div class="ckmsg"></div><div class="ckctl"><button class="cbtn ck1">1 · Mix the dough</button><button class="cbtn ck2" disabled>2 · Scoop '+N+' cookies</button><button class="cbtn ck3" disabled>3 · Now make it pills</button><button class="cbtn ck4" disabled>↺ New batch</button></div></div><div class="ckgrid">'+Array.apply(null,Array(N)).map(function(_,i){return '<div class="ckc"><div class="ck"><span class="imp">M<br>30</span></div><div class="ckl"></div></div>'}).join("")+'</div><div class="cklayer"></div></div><div class="ckres"></div>';
  var W=s.querySelector(".ckw"),L=s.querySelector(".cklayer"),bowl=s.querySelector(".bowl"),msg=s.querySelector(".ckmsg"),res=s.querySelector(".ckres"),cks=[].slice.call(s.querySelectorAll(".ckc")),
      b1=s.querySelector(".ck1"),b2=s.querySelector(".ck2"),b3=s.querySelector(".ck3"),b4=s.querySelector(".ck4"),chips=[],counts=[],pills=false,timers=[];
  function T_(x){return window.I18N?I18N.tr(x):x}
  function say(x){msg.innerHTML=md(T_(x))}
  function later(f,ms){timers.push(setTimeout(f,ms))}
  function clear(){timers.forEach(clearTimeout);timers=[];}
  function rel(el){var a=W.getBoundingClientRect(),b=el.getBoundingClientRect(),k=a.width/W.offsetWidth;return {x:(b.left-a.left)/k,y:(b.top-a.top)/k,w:b.width/k,h:b.height/k}}
  function place(c,x,y,ms){c.el.style.transition=ms?"transform "+ms+"ms cubic-bezier(.5,0,.3,1)":"none";c.el.style.transform="translate("+x+"px,"+y+"px)"}
  function bowlPt(cx,cy,r){var B=rel(bowl),a=Math.random()*6.283,d=Math.sqrt(Math.random())*r;return [B.x+B.w*cx+Math.cos(a)*d*B.w*.5,B.y+B.h*cy+Math.sin(a)*d*B.h*.36]}
  function reset(){clear();L.innerHTML="";chips=[];pills=false;W.classList.remove("pills","scooped");res.innerHTML="";
    cks.forEach(function(c){c.classList.remove("in","bad");c.querySelector(".ckl").textContent=""});
    /* clumps: most chips mix in alone or in pairs, some stay stuck in clumps of 3-5 */
    var SZ=[1,1,1,2,2,3,4,5],left=T,cl=0;while(left>0){var n=Math.min(left,SZ[Math.floor(Math.random()*SZ.length)]);for(var j=0;j<n;j++){var e=document.createElement("i");e.className="chip";L.appendChild(e);chips.push({el:e,cl:cl})}cl++;left-=n}
    var nC=cl;chips.forEach(function(c){var p=bowlPt(.5,.18,.35);c.p=p;place(c,p[0],p[1],0)});
    counts=[];var home=[];for(var q=0;q<nC;q++)home.push(Math.floor(Math.random()*N));
    chips.forEach(function(c){c.to=home[c.cl]});for(var i=0;i<N;i++)counts[i]=chips.filter(function(c){return c.to===i}).length;
    b1.disabled=false;b2.disabled=b3.disabled=true;b4.disabled=true;say(o.s0||"The baker pours "+T+" chips on top of the dough. Goal: **5 chips in every cookie.**");}
  b1.onclick=function(e){e.stopPropagation();b1.disabled=true;bowl.classList.add("mixing");
    var cen={};chips.forEach(function(c){if(!cen[c.cl])cen[c.cl]=bowlPt(.5,.55,.8);var p=cen[c.cl];place(c,p[0]+(Math.random()-.5)*16,p[1]+(Math.random()-.5)*12,900)});
    later(function(){bowl.classList.remove("mixing");b2.disabled=false;say(o.s1||"Mixed! It **looks** even… but look closely: some chips are still stuck together in clumps.")},950);};
  b2.onclick=function(e){e.stopPropagation();b2.disabled=true;W.classList.add("scooped");
    cks.forEach(function(c,i){later(function(){c.classList.add("in");var R_=rel(c.querySelector(".ck")),mine=chips.filter(function(x){return x.to===i});
      mine.forEach(function(x){var a=Math.random()*6.283,d=Math.sqrt(Math.random())*R_.w*.36;place(x,R_.x+R_.w/2+Math.cos(a)*d-6,R_.y+R_.h/2+Math.sin(a)*d-6,700)});
      later(function(){lab(i)},700)},i*180)});
    later(function(){var hi=Math.max.apply(null,counts),lo=Math.min.apply(null,counts);say((o.s2||"Same bowl, same baker, same recipe, but the cookies came out different.")+" "+T_("Fewest chips: "+lo+". Most: "+hi+"."));b3.disabled=false;b4.disabled=false},N*180+800);};
  function lab(i){var n=counts[i],l=cks[i].querySelector(".ckl"),bad=pills&&n>=DL;cks[i].classList.toggle("bad",bad);
    l.textContent=pills?T_((n*MG).toFixed(2)+" mg")+(bad?" · "+T_("DEADLY"):""):T_(n+(n===1?" chip":" chips"));}
  b3.onclick=function(e){e.stopPropagation();pills=!pills;W.classList.toggle("pills",pills);b3.textContent=T_(pills?"Back to cookies":"3 · Now make it pills");cks.forEach(function(c,i){if(c.classList.contains("in"))lab(i)});
    var bad=counts.filter(function(n){return n>=DL}).length;
    if(pills){say(o.s3||"Now the dough is filler powder and the chips are **fentanyl**. Each speck = "+MG+" mg. About **2 mg can kill**.");res.innerHTML=md(T_("This batch: **"+bad+" of "+N+"** pills have a deadly dose, and they all look exactly the same."))}
    else{say(o.s2||"");res.innerHTML=""}};
  b4.onclick=function(e){e.stopPropagation();var wasP=pills;reset();if(wasP){b1.onclick(e);later(function(){b2.onclick(e)},1000);later(function(){b3.onclick(e)},1000+N*180+900)}};
  s._enter=function(){setTimeout(reset,60)};s._leave=clear;};
/* invest: money spent on alcohol vs. the same money invested (ages a0..a1, effective yearly return o.rate) */
R.invest=function(s,o){s.className+=" dark";
  var A0=o.a0||21,A1=o.a1||65,RT=o.rate||.07,W=600,H=330,L=78,B=36,Tp=14,Rt=16,v=o.v||20,ageNow=A1,raf=null;
  var rm=Math.pow(1+RT,1/12)-1;
  function fv(per,yrs){var m=per*52/12,n=Math.round(yrs*12);return rm?m*(Math.pow(1+rm,n)-1)/rm:m*n}
  function spent(per,yrs){return per*52*yrs}
  function $(n){return "$"+Math.round(n).toLocaleString("en-US")}
  function X(a){return L+(a-A0)/(A1-A0)*(W-L-Rt)}
  var mx=1;function Y(d){return H-B-d/mx*(H-B-Tp)}
  function nice(x){var p=Math.pow(10,Math.floor(Math.log10(x))),f=x/p;return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p}
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="ivw">'+
   '<div class="ivc"><label>'+esc(T(o.l1||"Spent on alcohol each week"))+' <b class="ivv"></b></label><input type="range" class="ivr" min="0" max="'+(o.max||150)+'" step="1" value="'+v+'">'+
   '<div class="ivp">'+(o.presets||[]).map(function(p,i){return '<button data-v="'+p.v+'"><b>'+esc(p.l)+'</b><small>'+md(p.d||"")+'</small></button>'}).join("")+'</div>'+
   '<button class="ivplay">▶ '+esc(T("Play"))+' '+A0+'–'+A1+'</button></div>'+
   '<div class="ivch"><svg viewBox="0 0 '+W+' '+H+'"><g class="ivgrid"></g><path class="ivinv" fill="rgba(250,204,21,.28)" stroke="#facc15" stroke-width="4" stroke-linejoin="round"/><path class="ivsp" fill="rgba(248,113,113,.35)" stroke="#f87171" stroke-width="3"/><line class="ivcur" stroke="rgba(255,255,255,.6)" stroke-width="2" stroke-dasharray="4 5"/></svg>'+
   '<div class="ivread"><div><small>'+esc(T("Age"))+'</small><b class="ivage"></b></div><div><small>'+esc(T(o.l2||"Spent on alcohol"))+'</small><b class="ivs"></b></div><div><small>'+esc(T("If invested instead"))+'</small><b class="ivi"></b></div></div></div>'+
   '<div class="ivside"><div class="cblab">'+esc(T("Instead, it could become"))+'</div><div class="ivuse">'+(o.uses||[]).map(function(u){return '<div class="cbxi"><b>'+md(u.t)+'</b><span>'+md(u.d)+'</span></div>'}).join("")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var q=function(c){return s.querySelector(c)};
  function grid(){var top=Math.max(1000,fv(v,A1-A0)),stp=nice(top/4);mx=Math.ceil(top/stp)*stp;var g="";for(var k=0;k*stp<=mx+1e-6;k++){var d=k*stp;g+='<line x1="'+L+'" x2="'+(W-Rt)+'" y1="'+Y(d)+'" y2="'+Y(d)+'" stroke="rgba(255,255,255,.1)"/><text x="'+(L-8)+'" y="'+(Y(d)+5)+'" text-anchor="end" font-size="14" fill="rgba(255,255,255,.65)">'+(d>=1e6?"$"+(d/1e6).toFixed(d%1e6?1:0)+"M":d>=1000?"$"+Math.round(d/1000)+"k":"$"+d)+'</text>'}
    for(var a=A0;a<=A1;a+=(a===A0?9:10)){var aa=a===A0?A0:a;if(aa!==A0&&A1-aa<8)continue;g+='<text x="'+X(aa)+'" y="'+(H-B+22)+'" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.7)">'+T("age")+' '+aa+'</text>'}
    if((A1-A0)%10)g+='<text x="'+X(A1)+'" y="'+(H-B+22)+'" text-anchor="end" font-size="14" fill="rgba(255,255,255,.7)">'+T("age")+' '+A1+'</text>';
    q(".ivgrid").innerHTML=g}
  function area(f,upto){var d="M"+X(A0)+","+Y(0);for(var a=A0;a<=upto+1e-9;a+=.25)d+="L"+X(a).toFixed(1)+","+Y(f(v,a-A0)).toFixed(1);var e=Math.min(upto,A1);d+="L"+X(e).toFixed(1)+","+Y(f(v,e-A0)).toFixed(1)+"L"+X(e).toFixed(1)+","+Y(0)+"Z";return d}
  function draw(){q(".ivv").textContent=$(v)+" "+T("a week")+" · "+$(v*52)+" "+T("a year");q(".ivinv").setAttribute("d",area(fv,ageNow));q(".ivsp").setAttribute("d",area(spent,ageNow));
    var x=X(ageNow);q(".ivcur").setAttribute("x1",x);q(".ivcur").setAttribute("x2",x);q(".ivcur").setAttribute("y1",Tp);q(".ivcur").setAttribute("y2",H-B);
    q(".ivage").textContent=Math.floor(ageNow);q(".ivs").textContent=$(spent(v,ageNow-A0));q(".ivi").textContent=$(fv(v,ageNow-A0));
    s.querySelectorAll(".ivp button").forEach(function(b){b.classList.toggle("sel",+b.dataset.v===v)})}
  function stop(){if(raf){cancelAnimationFrame(raf);raf=null}q(".ivplay").textContent="▶ "+T("Play")+" "+A0+"–"+A1}
  function play(){stop();ageNow=A0;var t0=null,ms=o.ms||6000;q(".ivplay").textContent="❚❚ "+T("Pause");function st(t){if(!t0)t0=t;ageNow=Math.min(A1,A0+(t-t0)/ms*(A1-A0));draw();if(ageNow<A1)raf=requestAnimationFrame(st);else stop()}raf=requestAnimationFrame(st)}
  q(".ivr").oninput=function(){stop();v=+this.value;grid();ageNow=A1;draw()};
  s.querySelectorAll(".ivp button").forEach(function(b){b.onclick=function(e){e.stopPropagation();v=+b.dataset.v;q(".ivr").value=v;grid();play()}});
  q(".ivplay").onclick=function(e){e.stopPropagation();if(raf)stop();else play()};
  grid();draw();s._enter=function(){setTimeout(play,250)};s._leave=stop;};
/* ===== Unit 5 Day 1 (house edge) renderers: dicegame, drift, churn ===== */
var PIPS={1:[[50,50]],2:[[28,28],[72,72]],3:[[28,28],[50,50],[72,72]],4:[[28,28],[72,28],[28,72],[72,72]],5:[[28,28],[72,28],[50,50],[28,72],[72,72]],6:[[28,26],[72,26],[28,50],[72,50],[28,74],[72,74]]};
function die(n){return '<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="18" fill="#fff" stroke="#0b2545" stroke-width="4"/>'+PIPS[n].map(function(p){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="9" fill="#0b2545"/>'}).join("")+'</svg>'}
/* Table dice game: pick a number, bet 1 coin, house pays o.pay to 1 on a match (fair would be 5 to 1) */
R.dicegame=function(s,o){s.className+=" dark";var P=o.pay||4,C0=o.coins||10,coins=C0,pick=6,rolls=0,wins=0,busy=false;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Table game")+'</div><h2>'+md(o.h)+'</h2><div class="dgw"><div class="dgr"><ol>'+o.rules.map(function(r){return '<li>'+md(r)+'</li>'}).join("")+'</ol><button class="dgm">'+esc(T("Show the house math"))+'</button><div class="dgmath"></div></div>'+
   '<div class="dgt"><div class="dgl">'+esc(T("Online table (absent? play here)"))+'</div><div class="dgpick">'+[1,2,3,4,5,6].map(function(n){return '<button data-n="'+n+'">'+n+'</button>'}).join("")+'</div>'+
   '<div class="dgd">'+die(6)+'</div><div class="dgmsg">'+esc(T("Pick your number, then roll."))+'</div>'+
   '<div class="dgb"><button class="dg1">'+esc(T("Roll once"))+'</button><button class="dg10">'+esc(T("Roll 10 times"))+'</button><button class="dg100">'+esc(T("Roll 100 times"))+'</button><button class="dgre">↺</button></div>'+
   '<div class="dgs"><div><small>'+esc(T("Coins"))+'</small><b class="dgc"></b></div><div><small>'+esc(T("Rolls"))+'</small><b class="dgn"></b></div><div><small>'+esc(T("Wins"))+'</small><b class="dgw2"></b></div></div></div></div>';
  var q=function(c){return s.querySelector(c)};
  function upd(){q(".dgc").textContent=coins;q(".dgn").textContent=rolls;q(".dgw2").textContent=wins;s.querySelectorAll(".dgpick button").forEach(function(b){b.classList.toggle("on",+b.dataset.n===pick)})}
  function one(){var r=1+Math.floor(Math.random()*6);rolls++;if(r===pick){coins+=P;wins++}else coins-=1;return r}
  function roll(n){if(busy)return;if(n===1){busy=true;var k=0,iv=setInterval(function(){q(".dgd").innerHTML=die(1+Math.floor(Math.random()*6));if(++k>7){clearInterval(iv);var r=one();q(".dgd").innerHTML=die(r);q(".dgmsg").innerHTML=r===pick?'<b class="g">'+esc(T("Match! The house pays you"))+' '+P+'.</b>':esc(T("No match. The house takes your coin."));busy=false;upd()}},70);return}
    var start=coins,last=1;for(var i=0;i<n;i++)last=one();q(".dgd").innerHTML=die(last);var d=coins-start;q(".dgmsg").innerHTML=n+' '+esc(T("rolls"))+': <b class="'+(d>=0?"g":"r")+'">'+(d>=0?"+":"")+d+' '+esc(T("coins"))+'</b>';upd()}
  s.querySelectorAll(".dgpick button").forEach(function(b){b.onclick=function(e){e.stopPropagation();pick=+b.dataset.n;upd()}});
  q(".dg1").onclick=function(e){e.stopPropagation();roll(1)};q(".dg10").onclick=function(e){e.stopPropagation();roll(10)};q(".dg100").onclick=function(e){e.stopPropagation();roll(100)};
  q(".dgre").onclick=function(e){e.stopPropagation();coins=C0;rolls=0;wins=0;q(".dgmsg").textContent=T("Pick your number, then roll.");upd()};
  q(".dgm").onclick=function(e){e.stopPropagation();q(".dgmath").innerHTML=md(o.math||"")};upd();};
/* Roulette drift: 20 players bet $10 on red every spin; watch the group slide toward the expected-value line */
R.drift=function(s,o){s.className+=" dark";var N=o.players||20,BET=o.bet||10,W=720,H=380,L=70,B=34,Tp=14,Rt=14,pl,n,hist,tm=null,last=null;
  var REDS=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
  s.innerHTML='<div class="kicker">'+esc(o.k||"Live demo")+'</div><h2>'+md(o.h)+'</h2><div class="drw"><div class="drl"><svg viewBox="0 0 '+W+' '+H+'"><g class="drg"></g><g class="drp"></g><path class="drev" fill="none" stroke="#ffd166" stroke-width="4" stroke-dasharray="10 7"/></svg>'+
   '<div class="drb"><button data-k="1">'+esc(T("Spin once"))+'</button><button data-k="10">+10 '+esc(T("spins"))+'</button><button data-k="100">+100 '+esc(T("spins"))+'</button><button data-k="1000" class="drgo">▶ '+esc(T("Play to 1,000 spins"))+'</button><button data-k="0">↺</button></div></div>'+
   '<div class="drd"><div class="drpk"></div><div class="drrow"><small>'+esc(T("Spins so far"))+'</small><b class="drn">0</b></div><div class="drrow"><small>'+esc(T("Players ahead"))+'</small><b class="dra g">0</b></div><div class="drrow"><small>'+esc(T("Players behind"))+'</small><b class="drbh r">0</b></div><div class="drrow"><small>'+esc(T("Casino’s take from all 20"))+'</small><b class="drc">$0</b></div><p class="drnote">'+md(o.note||"")+'</p></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var q=function(c){return s.querySelector(c)};
  function reset(){clearInterval(tm);pl=[];hist=[];for(var i=0;i<N;i++){pl.push(0);hist.push([0])}n=0;last=null;draw()}
  function spin(){var r=Math.floor(Math.random()*38);last=r;n++;for(var i=0;i<N;i++){var x=Math.floor(Math.random()*38),red=x<37&&x>0&&REDS.indexOf(x)>-1;pl[i]+=red?BET:-BET;hist[i].push(pl[i])}}
  function draw(){var xm=Math.max(10,n),mn=0,mx=0;hist.forEach(function(h){h.forEach(function(v){if(v<mn)mn=v;if(v>mx)mx=v})});var ev=-BET*2/38*xm;mn=Math.min(mn,ev)*1.08;mx=Math.max(mx,BET*3)*1.08;
    function X(i){return L+i/xm*(W-L-Rt)}function Y(v){return Tp+(mx-v)/(mx-mn)*(H-B-Tp)}
    var g='',st=Math.pow(10,Math.floor(Math.log10((mx-mn)/4)));if((mx-mn)/st>8)st*=2.5;if((mx-mn)/st>8)st*=2;
    for(var v=Math.ceil(mn/st)*st;v<=mx;v+=st)g+='<line x1="'+L+'" x2="'+(W-Rt)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="rgba(255,255,255,'+(v===0?.5:.12)+')"/><text x="'+(L-8)+'" y="'+(Y(v)+5)+'" text-anchor="end" font-size="14" fill="rgba(255,255,255,.7)">'+(v<0?"−$":"$")+Math.abs(Math.round(v)).toLocaleString()+'</text>';
    g+='<text x="'+(W-Rt)+'" y="'+(H-8)+'" text-anchor="end" font-size="14" fill="rgba(255,255,255,.7)">'+xm.toLocaleString()+' '+T("spins")+'</text><text x="'+L+'" y="'+(H-8)+'" font-size="14" fill="rgba(255,255,255,.7)">0</text>';
    q(".drg").innerHTML=g;
    var stp=Math.max(1,Math.floor(n/300));q(".drp").innerHTML=hist.map(function(h){var d="";for(var i=0;i<h.length;i+=stp)d+=(i?"L":"M")+X(i).toFixed(1)+","+Y(h[i]).toFixed(1);if((h.length-1)%stp)d+="L"+X(h.length-1).toFixed(1)+","+Y(h[h.length-1]).toFixed(1);var c=h[h.length-1]>0?"#4ade80":h[h.length-1]<0?"#f87171":"#cbd5e1";return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="2" stroke-opacity=".75"/>'}).join("");
    q(".drev").setAttribute("d","M"+X(0)+","+Y(0)+"L"+X(xm)+","+Y(ev));
    var a=pl.filter(function(v){return v>0}).length,b=pl.filter(function(v){return v<0}).length,c=-pl.reduce(function(x,y){return x+y},0);
    q(".drn").textContent=n.toLocaleString();q(".dra").textContent=a;q(".drbh").textContent=b;q(".drc").textContent=(c<0?"−$":"$")+Math.abs(c).toLocaleString();
    q(".drpk").innerHTML=last===null?'<span class="pk">?</span>':'<span class="pk" style="background:'+(last===0||last===37?"#15803d":REDS.indexOf(last)>-1?"#c0392b":"#111")+'">'+(last===37?"00":last)+'</span>'}
  function go(k){clearInterval(tm);if(k===0){reset();return}if(k===1){spin();draw();return}var tgt=k===1000?Math.max(1000,n):n+k,per=k===1000?10:Math.max(1,k/20);tm=setInterval(function(){for(var i=0;i<per&&n<tgt;i++)spin();draw();if(n>=tgt)clearInterval(tm)},40)}
  s.querySelectorAll(".drb button").forEach(function(b){b.onclick=function(e){e.stopPropagation();go(+b.dataset.k)}});
  reset();s._leave=function(){clearInterval(tm)};};
/* Churn: re-betting the same chips; a small edge charged again and again */
R.churn=function(s,o){s.className+=" dark";var E=o.edge||0.0526,S0=o.start||100,MX=o.max||15,r=0,tm=null;
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="chw"><div class="chc"><label>'+esc(T("Times you re-bet your chips"))+' <b class="chv"></b></label><input type="range" class="chr" min="0" max="'+MX+'" step="1" value="0"><button class="chplay">▶ '+esc(T("Play"))+'</button>'+
   '<div class="chout"><div><small>'+esc(T("Chips you still have (on average)"))+'</small><b class="chl"></b></div><div><small>'+esc(T("Kept by the house"))+'</small><b class="chk"></b></div></div><p class="chnote"></p></div><div class="chbars"></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var q=function(c){return s.querySelector(c)};
  q(".chbars").innerHTML=Array.apply(null,{length:MX+1}).map(function(_,i){var v=S0*Math.pow(1-E,i);return '<div class="chb" data-i="'+i+'"><i style="height:'+(v/S0*100)+'%"></i><span>'+i+'</span></div>'}).join("");
  function draw(){var v=S0*Math.pow(1-E,r);q(".chv").textContent=r;q(".chl").textContent="$"+v.toFixed(2);q(".chk").textContent=Math.round(100-v/S0*100)+"%";
    s.querySelectorAll(".chb").forEach(function(b){b.classList.toggle("on",+b.dataset.i<=r)});
    var nt=(o.marks||[]).filter(function(x){return r>=x.at}).pop();q(".chnote").innerHTML=nt?md(nt.t):""}
  q(".chr").oninput=function(){clearInterval(tm);r=+this.value;draw()};q(".chr").onclick=function(e){e.stopPropagation()};
  q(".chplay").onclick=function(e){e.stopPropagation();clearInterval(tm);r=0;draw();tm=setInterval(function(){if(r>=MX){clearInterval(tm);return}r++;q(".chr").value=r;draw()},450)};
  draw();s._leave=function(){clearInterval(tm)};};
/* Reels: a demo slot machine with near misses and losses disguised as wins */
R.reels=function(s,o){s.className+=" dark";var BET=o.bet||5,C0=o.credits||200,cr,n,cel,ahead,nm,net,busy=false,truth=false;
  var SY=["🍒","🍋","🔔","⭐","💎","7️⃣"];
  /* outcome table: [type, chance, pays] -- about a 7% house edge, like Nevada slots in 2025 */
  var OUT=o.table||[["jack",0.0005,300],["big",0.03,50],["win",0.21,10],["ldw",0.30,3],["near",0.25,0]];
  s.innerHTML='<div class="kicker">'+esc(o.k||"Live demo")+'</div><h2>'+md(o.h)+'</h2><div class="rlw"><div class="rlm"><div class="rlbulbs"></div><div class="rlr"><span>7️⃣</span><span>7️⃣</span><span>7️⃣</span></div><div class="rlmsg">'+esc(T("Press Spin. Each spin bets 5 credits."))+'</div>'+
   '<div class="rlb"><button class="rl1">'+esc(T("Spin"))+'</button><button class="rl10">'+esc(T("Spin 10 times"))+'</button><button class="rl100">'+esc(T("Spin 1,000 times"))+'</button><button class="rlre">↺</button></div>'+
   '<label class="rlt noadv"><input type="checkbox" class="rltc"> '+esc(T("Show the truth (net result of each spin)"))+'</label></div>'+
   '<div class="rls"><div><small>'+esc(T("Spins"))+'</small><b class="rln"></b></div><div><small>'+esc(T("Times the machine celebrated"))+'</small><b class="rlcel g"></b></div><div><small>'+esc(T("Spins that actually made money"))+'</small><b class="rlah"></b></div><div><small>'+esc(T("Near misses (paid 0)"))+'</small><b class="rlnm r"></b></div><div><small>'+esc(T("Credits"))+'</small><b class="rlcr"></b></div><p class="rlnote">'+md(o.note||"")+'</p></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var q=function(c){return s.querySelector(c)};
  function pick(){var x=Math.random(),a=0;for(var i=0;i<OUT.length;i++){a+=OUT[i][1];if(x<a)return OUT[i]}return ["loss",1,0]}
  function face(t){var r=function(){return SY[Math.floor(Math.random()*5)]};
    if(t==="jack")return ["7️⃣","7️⃣","7️⃣"];if(t==="big")return ["💎","💎","💎"];
    if(t==="win"){var a=SY[Math.floor(Math.random()*4)];return [a,a,a]}
    if(t==="ldw"){var u=function(){return SY[1+Math.floor(Math.random()*4)]};return ["🍒",u(),u()]}
    if(t==="near")return ["7️⃣","7️⃣",SY[Math.floor(Math.random()*5)]];
    var f;do{f=[r(),r(),r()]}while(f[0]===f[1]&&f[1]===f[2]||f[0]==="🍒");return f}
  function upd(){q(".rln").textContent=n;q(".rlcel").textContent=cel;q(".rlah").textContent=ahead;q(".rlnm").textContent=nm;q(".rlcr").textContent=cr}
  function one(){var t=pick(),p=t[2];n++;cr+=p-BET;if(p>0)cel++;if(p>BET)ahead++;if(t[0]==="near")nm++;return [t[0],p]}
  function msg(t,p){var d=p-BET,tr=truth?' <span class="'+(d>0?"g":"r")+'">('+esc(T("you bet"))+' '+BET+': '+(d>0?"+":d<0?"−":"")+Math.abs(d)+')</span>':'';
    if(t==="near")return '<b class="rlso">'+esc(T("SO CLOSE!"))+'</b>'+(truth?' <span class="r">('+esc(T("a full loss"))+': −'+BET+')</span>':'');
    if(p>0)return '<b class="rlwin">'+esc(T("WIN"))+' '+p+'!</b>'+tr;return esc(T("No win."))+(truth?' <span class="r">(−'+BET+')</span>':'')}
  function flash(on){q(".rlm").classList.toggle("rlon",on)}
  function spin(k){if(busy)return;if(k===1){busy=true;var res=one(),f=face(res[0]),c=0,sp=s.querySelectorAll(".rlr span");flash(false);
      var iv=setInterval(function(){c++;for(var i=0;i<3;i++){if(c<8+i*5)sp[i].textContent=SY[Math.floor(Math.random()*6)];else sp[i].textContent=f[i]}
        if(c>=18){clearInterval(iv);q(".rlmsg").innerHTML=msg(res[0],res[1]);if(res[1]>0)flash(true);busy=false;upd()}},60);return}
    var st=cr,c0=cel,a0=ahead,last;for(var i=0;i<k;i++)last=one();var f2=face(last[0]),sp2=s.querySelectorAll(".rlr span");for(var j=0;j<3;j++)sp2[j].textContent=f2[j];
    var d=cr-st;q(".rlmsg").innerHTML=k+' '+esc(T("spins"))+': '+esc(T("the machine celebrated"))+' <b class="g">'+(cel-c0)+'</b> '+esc(T("times"))+', '+esc(T("you made money on"))+' <b>'+(ahead-a0)+'</b>. '+esc(T("Net"))+': <b class="'+(d>=0?"g":"r")+'">'+(d>=0?"+":"−")+Math.abs(d)+'</b>';flash(false);upd()}
  function reset(){cr=C0;n=0;cel=0;ahead=0;nm=0;flash(false);q(".rlmsg").textContent=T("Press Spin. Each spin bets 5 credits.");upd()}
  q(".rl1").onclick=function(e){e.stopPropagation();spin(1)};q(".rl10").onclick=function(e){e.stopPropagation();spin(10)};q(".rl100").onclick=function(e){e.stopPropagation();spin(1000)};q(".rlre").onclick=function(e){e.stopPropagation();reset()};
  q(".rlt").onclick=function(e){e.stopPropagation()};q(".rltc").onchange=function(){truth=this.checked};
  q(".rlbulbs").innerHTML=new Array(15).join("<i></i>");reset();};
/* Phone app: a fictional betting app; tap each part to reveal the tactic */
R.phoneapp=function(s,o){s.className+=" dark";var it=o.items||[];
  s.innerHTML='<div class="kicker">'+esc(o.k||"Tap the app")+'</div><h2>'+md(o.h)+'</h2><div class="paw"><div class="pph"><div class="ppn"></div><div class="ppsc">'+
   it.map(function(x,i){return '<button class="ppi ppi-'+(x.kind||"row")+'" data-i="'+i+'">'+md(x.ui)+'</button>'}).join("")+'</div></div>'+
   '<div class="ppd"><div class="ppc">'+esc(T("Tactics found"))+': <b class="ppf">0</b> / '+it.length+'</div><div class="ppx">'+esc(T(o.tap||"Tap any part of the app to see the tactic."))+'</div><button class="ppall">'+esc(T("Show all tactics"))+'</button></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var q=function(c){return s.querySelector(c)},seen={};
  function show(i){var x=it[i];seen[i]=1;s.querySelectorAll(".ppi").forEach(function(b){b.classList.toggle("on",+b.dataset.i===i);if(seen[b.dataset.i])b.classList.add("seen")});
    q(".ppx").innerHTML='<div class="ppt">'+md(x.t)+'</div><div>'+md(x.d)+'</div>';q(".ppf").textContent=Object.keys(seen).length}
  s.querySelectorAll(".ppi").forEach(function(b){b.onclick=function(e){e.stopPropagation();show(+b.dataset.i)}});
  q(".ppall").onclick=function(e){e.stopPropagation();q(".ppx").innerHTML=it.map(function(x){return '<div class="ppl"><b>'+md(x.t)+'</b> '+md(x.d)+'</div>'}).join("");it.forEach(function(_,i){seen[i]=1});s.querySelectorAll(".ppi").forEach(function(b){b.classList.add("seen")});q(".ppf").textContent=it.length}};
/* Parlay: each leg is a -110 bet; payout grows, real chance shrinks faster */
R.parlay=function(s,o){s.className+=" dark";var BET=o.bet||10,MX=o.max||10,n=o.start||2;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Interactive")+'</div><h2>'+md(o.h)+'</h2><div class="plw"><div class="plc"><label>'+esc(T("Legs in the parlay"))+' <b class="pln"></b></label><input type="range" class="plr noadv" min="1" max="'+MX+'" value="'+n+'"><div class="pllegs"></div></div>'+
   '<div class="pls"><div><small>'+esc(T("The app pays on a $10 bet"))+'</small><b class="plp g"></b></div><div><small>'+esc(T("Your real chance to hit"))+'</small><b class="plch"></b></div><div><small>'+esc(T("A fair payout would be"))+'</small><b class="plf"></b></div><div><small>'+esc(T("House edge"))+'</small><b class="ple r"></b></div></div></div>'+
   '<p class="plnote">'+md(o.note||"")+'</p>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var q=function(c){return s.querySelector(c)};
  function fmt(v){return "$"+Math.round(v).toLocaleString()}
  function upd(){var d=Math.pow(1+100/110,n),p=Math.pow(.5,n),edge=1-d*p;q(".pln").textContent=n;
    q(".plp").textContent=fmt(BET*d);q(".plch").textContent=(p>=.01?(Math.round(p*1000)/10)+"%":"1 "+T("in")+" "+Math.round(1/p).toLocaleString());q(".plf").textContent=fmt(BET*Math.pow(2,n));q(".ple").textContent=(Math.round(edge*1000)/10)+"%";
    var h="";for(var i=0;i<n;i++)h+='<span>'+T("Leg")+' '+(i+1)+' · 50%</span>';q(".pllegs").innerHTML=h}
  q(".plr").oninput=function(){n=+this.value;upd()};q(".plr").onclick=function(e){e.stopPropagation()};upd()};
/* Beat the House: whole-class review game. Teams score when right; the House scores when nobody gets it. */
R.gameshow=function(s,o){s.className+=" dark";var qs=o.qs,i=0,shown=false,TM=o.teams||["Team 1","Team 2","Team 3","Team 4"],sc=TM.map(function(){return 0}),hs=0;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Review game")+'</div><h2>'+md(o.h)+'</h2><div class="gsw"><div class="gsq"><div class="gsc"></div><div class="gst"></div><div class="gso"></div><div class="gsy"></div><div class="gsn"><button class="gsp">◀</button><button class="gsr">'+esc(T("Reveal the answer"))+'</button><button class="gsx">'+esc(T("Next question"))+' ▶</button></div></div>'+
   '<div class="gsb"><h3>'+esc(T("Scoreboard"))+'</h3>'+TM.map(function(t,k){return '<div class="gst2" data-k="'+k+'"><span>'+esc(T(t))+'</span><button class="gm">−</button><b>0</b><button class="gp">+</button></div>'}).join("")+
   '<div class="gst2 house" data-k="h"><span>🏠 '+esc(T("The House"))+'</span><button class="gm">−</button><b>0</b><button class="gp">+</button></div><div class="gsv"></div></div></div>';
  var q=function(c){return s.querySelector(c)},L="ABCD";
  function show(){var x=qs[i];shown=false;q(".gsc").textContent=T("Question")+" "+(i+1)+" / "+qs.length+(x.c?" · "+T(x.c):"");q(".gst").innerHTML=md(x.q);
    q(".gso").innerHTML=x.opts.map(function(t,k){return '<div><i>'+L[k]+'</i><span>'+md(t)+'</span></div>'}).join("");q(".gsy").innerHTML="";q(".gsr").disabled=false}
  function tally(){var tot=sc.reduce(function(a,b){return a+b},0);s.querySelectorAll(".gst2").forEach(function(r){var k=r.getAttribute("data-k");r.querySelector("b").textContent=k==="h"?hs:sc[+k]});
    q(".gsv").innerHTML=esc(T("Class total"))+' <b>'+tot+'</b> · '+esc(T("House"))+' <b>'+hs+'</b><br>'+esc(tot>hs?T("The class is beating the house."):tot<hs?T("The house is winning. Can you come back?"):T("Tied with the house."))}
  q(".gsr").onclick=function(){var x=qs[i];if(shown)return;shown=true;s.querySelectorAll(".gso div").forEach(function(d,k){d.className=k===x.a?"ok":"dim"});q(".gsy").innerHTML=md(x.why||"")};
  q(".gsx").onclick=function(){if(i<qs.length-1){i++;show()}};q(".gsp").onclick=function(){if(i>0){i--;show()}};
  s.querySelectorAll(".gst2").forEach(function(r){var k=r.getAttribute("data-k");r.querySelector(".gp").onclick=function(){if(k==="h")hs++;else sc[+k]++;tally()};r.querySelector(".gm").onclick=function(){if(k==="h")hs=Math.max(0,hs-1);else sc[+k]=Math.max(0,sc[+k]-1);tally()}});
  show();tally()};
/* helpers */
/* ===== Unit 4 Day 6 (social media influence) renderers: hero, trend, payladder, algofeed, dopa, decode ===== */
R.hero=function(s,o){s.className+=" hero";
  var rnd=function(){var x=7;return function(){x=(x*16807)%2147483647;return x/2147483647}}(),sc="";
  for(var i=0,a=0;i<70;i++){a+=0.55+rnd()*0.5;var r=18+rnd()*34;sc+=(i?"L":"M")+(250+Math.cos(a)*r*1.25).toFixed(1)+","+(338+Math.sin(a)*r*0.9).toFixed(1)}
  var scrap=function(x,y,w,h,rot,c){var l="";for(var j=14;j<h-6;j+=9)l+='<rect x="'+(x+10)+'" y="'+(y+j)+'" width="'+(w-20-((j*7)%23))+'" height="3.2" fill="#1b1916" opacity=".28"/>';return '<g transform="rotate('+rot+' '+(x+w/2)+' '+(y+h/2)+')"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(c||"#efe4cf")+'" stroke="#cbbb9c"/>'+l+'</g>'};
  var tiles=[[440,300,"#d8432f",'<path d="M0 6c-5-9-19-5-14 7 3 7 14 15 14 15s11-8 14-15c5-12-9-16-14-7z" fill="#fff" transform="translate(28,18)"/>'],
    [396,392,"#2f80ed",'<path d="M14 22h8v20h-8zM24 42h16c3 0 5-2 5-5l2-11c1-3-1-5-4-5h-9l1-7c1-4-4-5-6-1l-5 10z" fill="#fff"/>'],
    [474,402,"#f4c95d",'<path d="M12 14h32a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H26l-9 8v-8h-5a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z" fill="#1b1916"/>'],
    [450,496,"#d6336c",'<circle cx="28" cy="28" r="15" fill="none" stroke="#fff" stroke-width="4"/><circle cx="22" cy="25" r="2.4" fill="#fff"/><circle cx="34" cy="25" r="2.4" fill="#fff"/><path d="M20 37c4-5 12-5 16 0" stroke="#fff" stroke-width="3" fill="none"/>']];
  var art='<svg class="heroart" viewBox="0 0 560 620" aria-hidden="true">'+
    scrap(20,40,190,120,-6)+scrap(330,20,200,150,5,"#e6d8bd")+scrap(10,430,170,150,4,"#e6d8bd")+scrap(360,540,180,80,-4)+
    '<g class="ransom" font-family="Alfa Slab One,Georgia,serif" font-size="34"><g transform="rotate(-8 60 120)"><rect x="34" y="92" width="40" height="46" fill="#1b1916"/><text x="54" y="128" text-anchor="middle" fill="#efe4cf">F</text></g><g transform="rotate(6 100 120)"><rect x="78" y="96" width="38" height="44" fill="#d8432f"/><text x="97" y="131" text-anchor="middle" fill="#fff">E</text></g><g transform="rotate(-4 140 120)"><rect x="120" y="90" width="40" height="48" fill="#efe4cf" stroke="#1b1916" stroke-width="2"/><text x="140" y="127" text-anchor="middle" fill="#1b1916">E</text></g><g transform="rotate(9 182 120)"><rect x="164" y="94" width="40" height="46" fill="#2f80ed"/><text x="184" y="130" text-anchor="middle" fill="#fff">D</text></g></g>'+
    '<path d="M150 620 L158 476 C112 446 104 382 132 318 C160 258 236 236 300 252 C342 262 362 300 366 334 L382 368 C386 376 378 380 370 380 L372 398 C374 410 366 414 360 416 L358 434 C354 452 330 456 306 452 L306 488 C352 500 404 540 420 620 Z" fill="#1f2a44"/>'+
    '<path class="scrib" d="'+sc+'" fill="none" stroke="#d8432f" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>'+
    '<g class="strings" stroke="#d8432f" stroke-width="2.4" fill="none"><path d="M214 92 L214 318"/><path d="M246 98 L240 300"/><path d="M276 98 L270 306"/><path d="M304 92 L298 330"/></g>'+
    '<g class="hand" fill="#1f2a44"><path d="M180 0 L330 0 L326 40 C318 60 312 66 304 70 L306 94 C306 100 300 100 300 94 L296 74 L282 76 L280 100 C280 106 272 106 272 100 L270 78 L254 78 L250 102 C250 108 242 108 242 102 L242 78 L226 74 L218 96 C216 102 208 100 210 94 L214 70 C200 60 186 40 180 0 Z"/></g>'+
    '<g transform="rotate(-14 410 470)"><rect x="372" y="420" width="78" height="134" rx="12" fill="#1b1916"/><rect x="378" y="432" width="66" height="106" rx="6" fill="#efe4cf"/><ellipse cx="411" cy="484" rx="26" ry="15" fill="#fff" stroke="#1b1916" stroke-width="2"/><circle class="iris" cx="411" cy="484" r="10" fill="#2f5d8a"/><circle cx="411" cy="484" r="4.5" fill="#1b1916"/><path d="M386 470 Q411 452 436 470" stroke="#1b1916" stroke-width="2" fill="none"/></g>'+
    '<path d="M340 470 C352 462 372 462 384 470 L392 498 C380 506 360 506 346 500 Z" fill="#1f2a44"/>'+
    tiles.map(function(t,k){return '<g class="tile t'+k+'" transform="translate('+t[0]+','+t[1]+')"><rect width="56" height="56" rx="12" fill="'+t[2]+'" stroke="#1b1916" stroke-width="2"/>'+t[3]+'</g>'}).join("")+'</svg>';
  s.innerHTML='<div class="herow"><div class="herot"><div class="kicker">Health · '+esc(D.unit)+'</div><h1>'+md(o.h)+'</h1><div class="herobar"></div><div class="sub">'+md(o.sub||"")+'</div></div>'+art+'</div>';};

/* Multi-series trend chart: tap a year for the values; chips toggle series */
R.trend=function(s,o){s.className+=" dark";var W=780,H=380,L=62,B=40,Tp=26,Rt=24,xs=o.x,mx=o.max||100,u=o.unit||"%";
  function X(i){return L+i/(xs.length-1)*(W-L-Rt)}function Y(v){return H-B-v/mx*(H-B-Tp)}
  var g="",st=mx/(o.ticks||5);for(var v=0;v<=mx+.001;v+=st)g+='<line x1="'+L+'" x2="'+(W-Rt)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="rgba(255,255,255,.12)"/><text x="'+(L-10)+'" y="'+(Y(v)+5)+'" text-anchor="end" font-size="15" fill="rgba(255,255,255,.7)">'+(o.pre||"")+Math.round(v)+u+'</text>';
  xs.forEach(function(x,i){g+='<text x="'+X(i)+'" y="'+(H-B+24)+'" text-anchor="middle" font-size="16" fill="rgba(255,255,255,.8)">'+x+'</text>'});
  var ser=o.series.map(function(r,k){var d=r.y.map(function(y,i){return (i?"L":"M")+X(i).toFixed(1)+","+Y(y).toFixed(1)}).join(" ");
    return '<g class="tser" data-k="'+k+'"><path class="tln" d="'+d+'" fill="none" stroke="'+r.c+'" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>'+r.y.map(function(y,i){return '<circle class="tpt" data-i="'+i+'" cx="'+X(i)+'" cy="'+Y(y)+'" r="6" fill="'+r.c+'" stroke="#1b1916" stroke-width="2"/>'}).join("")+'</g>'}).join("");
  var hits=xs.map(function(x,i){var w=(W-L-Rt)/(xs.length-1);return '<rect class="thit" data-i="'+i+'" x="'+(X(i)-w/2)+'" y="'+Tp+'" width="'+w+'" height="'+(H-B-Tp)+'" fill="transparent"/>'}).join("");
  s.innerHTML='<div class="kicker">'+esc(o.k||"The trend")+'</div><h2>'+md(o.h)+'</h2><div class="trw"><div class="trl"><svg viewBox="0 0 '+W+' '+H+'">'+g+'<line class="tcur" y1="'+Tp+'" y2="'+(H-B)+'" stroke="#fff8ea" stroke-width="2" stroke-dasharray="4 5" style="display:none"/>'+ser+hits+'</svg><div class="trchips">'+o.series.map(function(r,k){return '<button class="trchip" data-k="'+k+'" style="--cc:'+r.c+'"><i></i>'+esc(r.l)+'</button>'}).join("")+'<button class="trchip trplay">▶ '+esc(o.play||"Play the years")+'</button></div></div><div class="trd"><div class="hbdk">'+esc(o.tap||"Tap a year on the chart")+'</div></div></div>'+(o.src?'<div class="cap">'+md(o.src)+'</div>':'');
  var on=o.series.map(function(){return true}),d=s.querySelector(".trd"),cur=s.querySelector(".tcur"),tm=null;
  function pick(i){cur.style.display="";cur.setAttribute("x1",X(i));cur.setAttribute("x2",X(i));s.querySelectorAll(".tpt").forEach(function(p){p.setAttribute("r",+p.dataset.i===i?10:6)});
    d.innerHTML='<div class="hbdn" style="color:var(--gold)">'+xs[i]+'</div>'+o.series.map(function(r,k){return on[k]?'<div class="trv"><i style="background:'+r.c+'"></i><span>'+esc(r.l)+'</span><b>'+(o.pre||"")+r.y[i]+u+'</b></div>':''}).join("")+((o.yn||{})[xs[i]]?'<p>'+md(o.yn[xs[i]])+'</p>':'');}
  s.querySelectorAll(".thit").forEach(function(h){h.onclick=function(e){e.stopPropagation();clearInterval(tm);pick(+h.dataset.i)};h.onmouseenter=function(){pick(+h.dataset.i)}});
  s.querySelectorAll(".trchip[data-k]").forEach(function(c){c.onclick=function(e){e.stopPropagation();var k=+c.dataset.k;on[k]=!on[k];c.classList.toggle("off",!on[k]);s.querySelector('.tser[data-k="'+k+'"]').style.display=on[k]?"":"none"}});
  s.querySelector(".trplay").onclick=function(e){e.stopPropagation();clearInterval(tm);var i=0;pick(0);tm=setInterval(function(){i++;if(i>=xs.length){clearInterval(tm);return}pick(i)},900)};
  s._enter=function(){s.querySelectorAll(".tln").forEach(function(p){var L2=p.getTotalLength();p.style.transition="none";p.style.strokeDasharray=L2;p.style.strokeDashoffset=L2;p.getBoundingClientRect();p.style.transition="stroke-dashoffset 2s ease";p.style.strokeDashoffset=0});};
  s._leave=function(){clearInterval(tm)};};

/* Influencer pay: follower slider -> per-post rate by tier, yearly estimate on a log ladder */
R.payladder=function(s,o){s.className+=" dark";
  var TI={ig:[[1e4,"Nano",10,100],[1e5,"Micro",100,500],[1e6,"Macro",5000,10000],[1e12,"Mega",10000,null]],tt:[[1e4,"Nano",50,200],[1e5,"Micro",200,800],[1e6,"Macro",800,5000],[1e12,"Mega",5000,50000]]};
  var marks=o.marks||[];
  function money(n){if(n>=1e9)return "$"+(n/1e9).toFixed(n>=1e10?0:2).replace(/\.?0+$/,"")+"B";if(n>=1e6)return "$"+(n/1e6).toFixed(n>=1e7?0:1).replace(/\.0$/,"")+"M";if(n>=1e4)return "$"+Math.round(n/1e3)+"K";return "$"+Math.round(n).toLocaleString("en-US")}
  function LX(v){return Math.max(0,Math.min(100,(Math.log10(Math.max(v,100))-2)/7*100))}
  s.innerHTML='<div class="kicker">'+esc(o.k||"Follow the money")+'</div><h2>'+md(o.h)+'</h2><div class="pyw"><div class="pyc"><label>'+esc(T("Followers"))+': <b class="pyf"></b> <span class="pyt"></span></label><input type="range" class="pys" min="0" max="100" value="25" aria-label="Followers"><div class="bbrow"><button class="sel" data-p="ig">Instagram post</button><button data-p="tt">TikTok video</button></div><label>'+esc(T("Paid posts per month"))+': <b class="pyn"></b></label><input type="range" class="pyk" min="1" max="12" value="4" aria-label="Paid posts per month"><div class="pyout"><small>'+esc(T("Typical rate per paid post"))+'</small><b class="pyr"></b><small>'+esc(T("A full year of brand deals at that pace"))+'</small><b class="pyy"></b></div></div>'+
    '<div class="pyl"><div class="pylt">'+esc(T("Yearly earnings ladder (each step is 10× bigger)"))+'</div><div class="pytr"><div class="pyband"></div>'+marks.map(function(m,i){return '<button class="pym" data-i="'+i+'" style="left:'+LX(m.v)+'%;--c:'+(m.c||"var(--gold)")+'"><i></i><span>'+esc(m.t)+'</span></button>'}).join("")+'</div><div class="pyax">'+["$100","$1K","$10K","$100K","$1M","$10M","$100M","$1B"].map(function(t,i){return '<span style="left:'+(i/7*100)+'%">'+t+'</span>'}).join("")+'</div><div class="pyd hbd"><div class="hbdk">'+esc(o.tap||"Tap a marker on the ladder")+'</div></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var p="ig",sl=s.querySelector(".pys"),k=s.querySelector(".pyk"),d=s.querySelector(".pyd");
  function up(){var f=Math.round(Math.pow(10,3+(+sl.value)/100*5)),t=TI[p].filter(function(x){return f<x[0]})[0],n=+k.value;
    s.querySelector(".pyf").textContent=f>=1e6?(f/1e6).toFixed(f>=1e7?0:1).replace(/\.0$/,"")+"M":f>=1e3?Math.round(f/1e3)+"K":f;s.querySelector(".pyt").textContent="· "+T(t[1]);s.querySelector(".pyn").textContent=n;
    s.querySelector(".pyr").textContent=money(t[2])+(t[3]?"–"+money(t[3]):"+");var lo=t[2]*n*12,hi=(t[3]||t[2]*5)*n*12;s.querySelector(".pyy").textContent=money(lo)+"–"+money(hi)+(t[3]?"":"+");
    var b=s.querySelector(".pyband");b.style.left=LX(lo)+"%";b.style.width=Math.max(1.2,LX(hi)-LX(lo))+"%";}
  sl.oninput=k.oninput=up;[sl,k].forEach(function(x){x.onclick=function(e){e.stopPropagation()}});
  s.querySelectorAll("[data-p]").forEach(function(b){b.onclick=function(e){e.stopPropagation();p=b.dataset.p;s.querySelectorAll("[data-p]").forEach(function(x){x.classList.toggle("sel",x===b)});up()}});
  s.querySelectorAll(".pym").forEach(function(b){b.onclick=function(e){e.stopPropagation();s.querySelectorAll(".pym").forEach(function(x){x.classList.toggle("on",x===b)});var m=marks[+b.dataset.i];d.innerHTML='<div class="hbdn" style="color:'+(m.c||"var(--gold)")+'">'+esc(m.n||money(m.v))+'</div><div class="hbdl">'+md(m.t)+'</div><p>'+md(m.d||"")+'</p>'+(m.src?'<div class="hbds">'+md(m.src)+'</div>':'')}});
  up();};

/* Algorithm feed: watch or scroll past; the feed learns and narrows */
R.algofeed=function(s,o){s.className+=" dark";var TP=o.topics,N=o.n||12;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Interactive model")+'</div><h2>'+md(o.h)+'</h2><div class="afw"><div class="afph"><div class="afn">'+esc(T("For You"))+' <span class="afc"></span></div><div class="afpost"></div><div class="afbtn"><button class="cbtn afw1">👀 '+esc(T("Watch it all"))+'</button><button class="cbtn afs1">⏭ '+esc(T("Scroll past"))+'</button></div></div><div class="afr"><div class="afrt">'+esc(T("What the algorithm thinks you like"))+'</div>'+TP.map(function(t,i){return '<div class="afb"><span>'+t.e+' '+esc(t.l)+'</span><span class="aft"><i style="background:'+t.c+'"></i></span><b>0%</b></div>'}).join("")+'<div class="afmsg"></div><div class="afctl"><button class="cbtn afbot">🤖 '+esc(o.bot||"Bot: watch only one topic")+'</button><button class="cbtn afrs">↺ '+esc(T("Start over"))+'</button></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var w,cnt,curT,ci,bt=null,msg=s.querySelector(".afmsg");
  function share(){var t=w.reduce(function(a,b){return a+b},0);return w.map(function(x){return x/t})}
  function draw(){var sh=share();s.querySelectorAll(".afb").forEach(function(b,i){b.querySelector("i").style.width=(sh[i]*100)+"%";b.querySelector("b").textContent=Math.round(sh[i]*100)+"%"});s.querySelector(".afc").textContent=cnt+" / "+N;}
  function pickT(){var sh=share().map(function(x){return Math.pow(x,1.6)}),t=sh.reduce(function(a,b){return a+b},0),r=Math.random()*t;for(var i=0;i<sh.length;i++){r-=sh[i];if(r<=0)return i}return sh.length-1}
  function show(){curT=pickT();var t=TP[curT],c=t.p[ci[curT]++%t.p.length];var p=s.querySelector(".afpost");p.style.setProperty("--c",t.c);p.innerHTML='<div class="afimg">'+t.e+'</div><div class="afcap"><b>@'+esc(t.u)+'</b> '+esc(T(c))+'</div>';p.classList.remove("in");p.getBoundingClientRect();p.classList.add("in");}
  function act(watch){if(cnt>=N)return;w[curT]*=watch?2.1:0.7;cnt++;draw();
    if(cnt>=N){var sh=share(),m=sh.indexOf(Math.max.apply(null,sh));msg.innerHTML=T("After")+" "+N+" "+T("swipes, your feed is")+" <b>"+Math.round(sh[m]*100)+"%</b> "+esc(TP[m].e+" "+T(TP[m].l))+". "+esc(T(o.end||"You never told it what you like. It watched what you watched."));s.querySelector(".afpost").innerHTML='<div class="afimg">🔁</div><div class="afcap">'+esc(T("Feed locked in. Press Start over to try a different you."))+'</div>';return}
    show();}
  function reset(){clearInterval(bt);bt=null;w=TP.map(function(){return 1});cnt=0;ci=TP.map(function(){return 0});msg.textContent=T(o.start||"Tap Watch or Scroll past. Don’t decide on purpose: react like you really would.");draw();show();}
  s.querySelector(".afw1").onclick=function(e){e.stopPropagation();act(true)};s.querySelector(".afs1").onclick=function(e){e.stopPropagation();act(false)};
  s.querySelector(".afrs").onclick=function(e){e.stopPropagation();reset()};
  s.querySelector(".afbot").onclick=function(e){e.stopPropagation();reset();var tg=o.botTopic||0;msg.textContent=T("Bot account: watches every")+" "+TP[tg].e+" "+T(TP[tg].l)+" "+T("post to the end and skips everything else.");bt=setInterval(function(){if(cnt>=N){clearInterval(bt);return}act(curT===tg)},650)};
  s._enter=reset;s._leave=function(){clearInterval(bt)};};

/* Dopamine model: predictable vs random rewards; prediction-error bars */
R.dopa=function(s,o){s.className+=" dark";var MAXN=24;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Interactive model")+'</div><h2>'+md(o.h)+'</h2><div class="dpw"><div class="dpl"><div class="bbrow"><button class="sel" data-m="r">🎰 '+esc(T("Random rewards (real apps)"))+'</button><button data-m="p">📏 '+esc(T("Same reward every time"))+'</button></div><div class="dpph"><div class="dpn">🔔</div><div class="dprw">'+esc(T("Tap Check"))+'</div></div><div class="bbrow"><button class="bbplay dpck">📱 '+esc(T("Check"))+'</button><button class="dpauto">⏩ '+esc(T("Check 20 times"))+'</button><button class="bbclr dprs">↺</button></div></div><div class="dpr"><div class="dprt">'+esc(T("Surprise signal each check (model)"))+'</div><svg class="dpsvg" viewBox="0 0 600 260"><line x1="0" x2="600" y1="130" y2="130" stroke="rgba(255,255,255,.5)" stroke-width="2"/><text x="6" y="22" font-size="15" fill="#f4c95d">'+esc(T("better than expected ↑"))+'</text><text x="6" y="252" font-size="15" fill="#ff8a7f">'+esc(T("worse than expected ↓"))+'</text><g class="dpb"></g></svg><div class="dpm"><span>'+esc(T("Pull to check again"))+'</span><span class="aft"><i></i></span><b>0</b></div><div class="dpx"></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var mode="r",E,hist,tm=null,x=s.querySelector(".dpx");
  function reward(){if(mode==="p")return [0.4,"❤️ 5 likes"];var r=Math.random();if(r<0.5)return [0,T("nothing new")];if(r<0.85)return [0.3,"❤️ "+(1+Math.floor(Math.random()*4))+" likes"];return [1,"🔥 "+(20+Math.floor(Math.random()*40))+" likes + a DM!"]}
  function draw(){var bw=600/MAXN;s.querySelector(".dpb").innerHTML=hist.map(function(v,i){var h=Math.abs(v)*115;return '<rect x="'+(i*bw+3)+'" y="'+(v>=0?130-h:130)+'" width="'+(bw-6)+'" height="'+Math.max(2,h)+'" rx="3" fill="'+(v>=0?"#f4c95d":"#ff8a7f")+'"/>'}).join("");
    var last=hist.slice(-6),pull=last.length?Math.min(1,last.reduce(function(a,b){return a+Math.abs(b)},0)/last.length*2.2):0;s.querySelector(".dpm i").style.width=(pull*100)+"%";s.querySelector(".dpm b").textContent=Math.round(pull*100);}
  function check(){var rw=reward(),pe=rw[0]-E;E+=0.35*pe;hist.push(pe);if(hist.length>MAXN)hist.shift();s.querySelector(".dprw").textContent=rw[1];var n=s.querySelector(".dpn");n.classList.remove("pop");n.getBoundingClientRect();n.classList.add("pop");draw();
    x.textContent=mode==="r"?T("Random: the brain can’t predict the next check, so surprise keeps firing. That keeps you checking."):(hist.length>5?T("Same reward every time: the brain learns it, the surprise fades and checking gets boring."):T("Keep checking and watch the bars."));}
  function reset(){clearInterval(tm);E=0.2;hist=[];draw();s.querySelector(".dprw").textContent=T("Tap Check");x.textContent=T(o.start||"Each bar is a check. Tall bars mean a surprise.");}
  s.querySelectorAll("[data-m]").forEach(function(b){b.onclick=function(e){e.stopPropagation();mode=b.dataset.m;s.querySelectorAll("[data-m]").forEach(function(q){q.classList.toggle("sel",q===b)});reset()}});
  s.querySelector(".dpck").onclick=function(e){e.stopPropagation();clearInterval(tm);check()};
  s.querySelector(".dprs").onclick=function(e){e.stopPropagation();reset()};
  s.querySelector(".dpauto").onclick=function(e){e.stopPropagation();clearInterval(tm);var k=0;tm=setInterval(function(){check();if(++k>=20)clearInterval(tm)},260)};
  s._enter=reset;s._leave=function(){clearInterval(tm)};};

/* Decode a post: tap the hidden tactics */
R.decode=function(s,o){s.className+=" dark";var P=o.post,H=o.spots;
  function sp(i,txt){return '<span class="dcs" data-i="'+i+'">'+md(txt)+'<em>'+(i+1)+'</em></span>'}
  var cap=P.caption.replace(/\[(\d+):([^\]]+)\]/g,function(_,i,t){return sp(+i,t)});
  var img=P.img.replace(/\[(\d+):([^\]]+)\]/g,function(_,i,t){return sp(+i,t)});
  s.innerHTML='<div class="kicker">'+esc(o.k||"Decode the post")+'</div><h2>'+md(o.h)+'</h2><div class="dcw"><div class="dcph"><div class="dchd"><span class="dcav" style="background:'+(P.av||"#d6336c")+'">'+esc(P.ini||"")+'</span><div><b>'+esc(P.user)+'</b>'+(P.check?' <span class="dcv">✔</span>':'')+'<small>'+md(P.sub||"")+'</small></div></div><div class="dcimg" style="background:'+(P.bg||"linear-gradient(135deg,#f6d365,#fda085)")+'">'+img+'</div><div class="dclk">'+(P.likes||"").replace(/\[(\d+):([^\]]+)\]/g,function(_,i,t){return sp(+i,t)})+'</div><div class="dccap">'+cap+'</div><div class="dccm">'+(P.comments||[]).map(function(c){return '<div>'+c.replace(/\[(\d+):([^\]]+)\]/g,function(_,i,t){return sp(+i,t)})+'</div>'}).join("")+'</div></div><div class="dcr"><div class="dccount">'+esc(T("Tactics found"))+': <b>0</b> / '+H.length+'</div><div class="dcd hbd"><div class="hbdk">'+esc(o.tap||"Tap anything on the post that looks like a sales move.")+'</div></div><div class="dcl"></div><button class="cbtn dcall">'+esc(T("Show all tactics"))+'</button></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var f={};function reveal(i,quiet){f[i]=1;s.querySelectorAll('.dcs[data-i="'+i+'"]').forEach(function(e){e.classList.add("on")});s.querySelector(".dccount b").textContent=Object.keys(f).length;
    s.querySelector(".dcl").innerHTML=H.map(function(h,k){return f[k]?'<span class="dct"><em>'+(k+1)+'</em>'+esc(h.t)+'</span>':''}).join("");
    if(!quiet)s.querySelector(".dcd").innerHTML='<div class="hbdn" style="color:var(--gold);font-size:30px">'+(i+1)+'. '+esc(H[i].t)+'</div><p>'+md(H[i].d)+'</p>';}
  s.querySelectorAll(".dcs").forEach(function(e){e.onclick=function(ev){ev.stopPropagation();reveal(+e.dataset.i)}});
  s.querySelector(".dcall").onclick=function(e){e.stopPropagation();H.forEach(function(h,i){reveal(i,true)});s.querySelector(".dcd").innerHTML='<p>'+md(o.all||"")+'</p>'};
  s._enter=function(){};};
/* Blood pressure checker: two sliders, live category (AAP 2017 categories for ages 13+) */
R.bpcheck=function(s,o){s.className+=" dark";
  var C=o.cats;
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="bpw"><div class="bpc"><label>'+esc(o.sl||"Top number (systolic)")+' <b class="bps">118</b></label><input type="range" class="bpa" min="90" max="160" value="118"><label>'+esc(o.dl||"Bottom number (diastolic)")+' <b class="bpd">76</b></label><input type="range" class="bpb" min="50" max="105" value="76"><div class="bpq">'+(o.quick||[]).map(function(q){return '<button data-s="'+q[0]+'" data-d="'+q[1]+'">'+q[0]+'/'+q[1]+'</button>'}).join("")+'</div></div><div class="bpr"><div class="bpread"><span class="x1">118</span>/<span class="x2">76</span></div><div class="bpcat"></div><div class="bpwhy"></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var a=s.querySelector(".bpa"),b=s.querySelector(".bpb");
  function cat(sy,di){if(sy>=140||di>=90)return 3;if(sy>=130||di>=80)return 2;if(sy>=120)return 1;return 0}
  function upd(){var sy=+a.value,di=+b.value,k=cat(sy,di),c=C[k];s.querySelector(".bps").textContent=sy;s.querySelector(".bpd").textContent=di;s.querySelector(".x1").textContent=sy;s.querySelector(".x2").textContent=di;
    var e=s.querySelector(".bpcat");e.textContent=c.l;e.style.background=c.c;s.querySelector(".bpwhy").innerHTML=md(c.d);}
  [a,b].forEach(function(r){r.oninput=upd;r.onclick=function(e){e.stopPropagation()}});
  s.querySelectorAll(".bpq button").forEach(function(q){q.onclick=function(e){e.stopPropagation();a.value=q.dataset.s;b.value=q.dataset.d;upd()}});
  upd();};
/* Range bar: colored bands on a scale; tap a reading to drop a marker on it */
R.rangebar=function(s,o){if(o.dark)s.className+=" dark";var lo=o.min,hi=o.max;function P(v){return Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100))}
  var prev=lo,bands=o.bands.map(function(b){var w=P(b.to)-P(prev),h='<div class="rbb" style="width:'+w+'%;background:'+b.c+'"><span>'+esc(b.l)+'</span></div>';prev=b.to;return h}).join("");
  var ticks=o.bands.slice(0,-1).map(function(b){return '<i style="left:'+P(b.to)+'%">'+b.to+'</i>'}).join("");
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="rbw"><div class="rbbar">'+bands+'<div class="rbm" style="display:none"><b></b></div></div><div class="rbt">'+ticks+'</div><div class="rbr">'+o.readings.map(function(r,i){return '<button data-i="'+i+'">'+md(r.l)+'</button>'}).join("")+'</div><div class="rbmsg">'+esc(o.tap||"Tap a reading to place it on the bar")+'</div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var m=s.querySelector(".rbm");
  s.querySelectorAll(".rbr button").forEach(function(b){b.onclick=function(e){e.stopPropagation();var r=o.readings[+b.dataset.i];s.querySelectorAll(".rbr button").forEach(function(x){x.classList.remove("on")});b.classList.add("on");m.style.display="block";m.style.left=P(r.v)+"%";m.querySelector("b").textContent=r.v+(o.unit||"");s.querySelector(".rbmsg").innerHTML=md(r.d||"")}});};
/* Transit line: stations on a colored line; tap a station for its card (Unit 3 Day 1) */
R.metro=function(s,o){if(o.dark)s.className+=" dark";var n=o.stops.length;
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="mtw"><div class="mtl"><span class="mtr" style="--c:'+(o.c||"var(--amber)")+'"></span>'+o.stops.map(function(st,i){return '<button class="mts" data-i="'+i+'" style="left:'+(n>1?(4+i*92/(n-1)):50)+'%;--sc:'+(st.c||o.c||"var(--amber)")+'"><i></i><span>'+md(st.t)+'</span></button>'}).join("")+'</div><div class="mtd"><div class="mtk">'+esc(o.tap||"Tap a stop")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".mtd");
  s.querySelectorAll(".mts").forEach(function(b){b.onclick=function(e){e.stopPropagation();s.querySelectorAll(".mts").forEach(function(x){x.classList.remove("on")});b.classList.add("on");b.classList.add("seen");var st=o.stops[+b.dataset.i];d.innerHTML='<div class="mtn" style="color:'+(st.c||o.c||"var(--amber)")+'">'+md(st.t)+'</div><p>'+md(st.d)+'</p>'+(st.ex?'<div class="mtx">'+md(st.ex)+'</div>':'');};});
  s._enter=function(){var r=s.querySelector(".mtr");r.style.width="0";setTimeout(function(){r.style.width="100%"},120);s.querySelectorAll(".mts").forEach(function(b,i){b.classList.remove("in");setTimeout(function(){b.classList.add("in")},300+i*260)})};};
/* Contact tracing network (Unit 3 Day 2). Step through days with and without tracing. */
R.tracer=function(s,o){s.className+=" dark";var W=940,H=430,G=[],E=[],mode=0,day=0;
  function add(g,x,y,p,miss){G.push({g:g,x:x,y:y,p:p,miss:!!miss});if(p!=null)E.push([p,G.length-1]);return G.length-1}
  var a=add(0,70,H/2,null);var g1=[];for(var i=0;i<5;i++)g1.push(add(1,250,45+i*85,a,i===4));
  var g2=[];g1.forEach(function(p,i){for(var j=0;j<2;j++)g2.push(add(2,480,28+(i*2+j)*41.5,p))});
  g2.forEach(function(p,i){var n=i%3===0?2:1;for(var j=0;j<n;j++)add(3,720+(j*110),G[p].y+(n>1?(j?14:-14):0),p)});
  var CAP=o.caps||{n:["Day 1: one person is sick but doesn't know it yet.","Day 2: everyone they spent time with is now infected.","Day 3: each of those people spread it to their own contacts.","Day 4: the outbreak keeps doubling. Nobody was warned."],t:["Day 1: one person is sick but doesn't know it yet.","Day 2: they test positive. Tracers call their close contacts, who stay home. One contact (a stranger on the bus) is missed.","Day 3: only the missed contact spreads it. Tracers find that person's contacts too.","Day 4: the chain is broken. Everyone exposed is home and watching for symptoms."]};
  s.innerHTML='<div class="kicker">'+esc(o.k||"Watch it spread")+'</div><h2>'+md(o.h)+'</h2><div class="trw"><div class="trb"><button class="cbtn tm on" data-m="0">No tracing</button><button class="cbtn tm" data-m="1">With contact tracing</button><button class="cbtn tnx">Next day ▶</button><button class="cbtn trs">↺ Restart</button><div class="trc"><b class="tsk">1</b><span>sick</span></div><div class="trc q"><b class="tqu">0</b><span>home in quarantine</span></div></div><svg viewBox="0 0 '+W+' '+H+'" class="trsvg"></svg><div class="trcap"></div></div><div class="trkey"><span><i style="background:#ef4444"></i>Sick</span><span><i style="background:#cbd5e1"></i>Healthy</span><span><i style="background:#38bdf8"></i>Traced, staying home</span></div>';
  var sv=s.querySelector(".trsvg");
  function state(k){var gen=G[k].g;if(mode===0)return gen<=day?"s":"h";
    if(gen===0)return day>=0?"s":"h";if(gen===1){if(G[k].miss)return day>=1?"s":"h";return day>=1?(day>=2?"qs":"s"):"h"}
    if(gen===2){var par=G[G[k].p];if(par.miss)return day>=2?(day>=3?"qs":"s"):"h";return "h"}return "h"}
  function draw(){var h="",sk=0,qu=0;E.forEach(function(e){var A=G[e[0]],B=G[e[1]],st=state(e[1]);h+='<line x1="'+A.x+'" y1="'+A.y+'" x2="'+B.x+'" y2="'+B.y+'" class="'+(st!=="h"?"hot":"")+'"/>'});
    G.forEach(function(n,k){var st=state(k);if(st==="s"||st==="qs")sk++;if(st==="qs")qu++;var f=st==="h"?"#cbd5e1":"#ef4444";h+='<g class="trn'+(st!=="h"?" on":"")+'"><circle cx="'+n.x+'" cy="'+n.y+'" r="'+(n.g===0?17:12)+'" fill="'+f+'"/>'+(st==="qs"?'<circle cx="'+n.x+'" cy="'+n.y+'" r="'+(n.g===0?24:18)+'" fill="none" stroke="#38bdf8" stroke-width="4"/>':'')+'</g>'});
    sv.innerHTML=h;s.querySelector(".tsk").textContent=sk;s.querySelector(".tqu").textContent=qu;s.querySelector(".trcap").textContent=(mode?CAP.t:CAP.n)[day];}
  s.querySelectorAll(".tm").forEach(function(b){b.onclick=function(e){e.stopPropagation();mode=+b.dataset.m;day=0;s.querySelectorAll(".tm").forEach(function(x){x.classList.toggle("on",x===b)});draw()}});
  s.querySelector(".tnx").onclick=function(e){e.stopPropagation();if(day<3)day++;draw()};s.querySelector(".trs").onclick=function(e){e.stopPropagation();day=0;draw()};
  s._enter=function(){day=0;draw()};draw();};
/* Herd immunity: 200 people, set % vaccinated, release one case. o.dis [{l,r}] */
R.herd=function(s,o){s.className+=" dark";var N=200,COLS=20,DIS=o.dis||[{l:"Flu-like (each case exposes 2)",r:2},{l:"Measles-like (each case exposes 15)",r:15}],r0=DIS[DIS.length-1].r,pct=o.start||50,P=[],tm=null,rounds=0;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Try it")+'</div><h2>'+md(o.h)+'</h2><div class="hdw"><div class="hdside"><label>Vaccinated: <b class="hpv">'+pct+'</b>%</label><input type="range" class="hpr" min="0" max="100" step="5" value="'+pct+'"><div class="hdis">'+DIS.map(function(d,i){return '<button class="cbtn hd'+(i===DIS.length-1?' on':'')+'" data-r="'+d.r+'">'+md(d.l)+'</button>'}).join("")+'</div><button class="wbtn hgo">Release one case ▶</button><div class="hres"></div></div><div class="hgrid"></div></div><div class="trkey"><span><i style="background:#38bdf8"></i>Vaccinated</span><span><i style="background:#e2e8f0"></i>Not protected</span><span><i style="background:#facc15"></i>Too young or too sick to get the vaccine</span><span><i style="background:#ef4444"></i>Sick</span><span><i style="background:#64748b"></i>Recovered</span></div>';
  var grid=s.querySelector(".hgrid"),res=s.querySelector(".hres");
  function setup(){clearInterval(tm);tm=null;P=[];var nv=Math.round(N*pct/100),idx=[];for(var i=0;i<N;i++)idx.push(i);idx.sort(function(){return Math.random()-.5});
    var cant={};for(var c=0;c<8;c++)cant[idx[N-1-c]]=1;for(var i=0;i<N;i++)P.push({v:false,c:!!cant[i],st:0});var k=0;idx.forEach(function(j){if(!P[j].c&&k<nv){P[j].v=true;k++}});
    grid.innerHTML=P.map(function(){return '<i></i>'}).join("");paint();res.innerHTML="";}
  function paint(){var cs=grid.children;P.forEach(function(p,i){cs[i].style.background=p.st===1?"#ef4444":p.st===2?"#64748b":p.v?"#38bdf8":p.c?"#facc15":"#e2e8f0"})}
  function run(){setup();var sus=P.map(function(p,i){return i}).filter(function(i){return !P[i].v});if(!sus.length){res.innerHTML='<b>Everyone is protected.</b>';return}
    var z=sus[Math.floor(Math.random()*sus.length)];P[z].st=1;paint();rounds=0;
    tm=setInterval(function(){rounds++;var nw=[];P.forEach(function(p,i){if(p.st===1){for(var k=0;k<r0;k++){var t=Math.floor(Math.random()*N);if(!P[t].v&&P[t].st===0&&nw.indexOf(t)<0)nw.push(t)}p.st=2}});nw.forEach(function(t){P[t].st=1});paint();
      if(!nw.length){clearInterval(tm);tm=null;var sick=P.filter(function(p){return p.st===2}).length,unp=P.filter(function(p){return !p.v}).length,cs=P.filter(function(p){return p.c&&p.st===2}).length;
        res.innerHTML='<b class="hn">'+sick+'</b> <span>of '+unp+' unprotected people got sick.</span><br><span>'+cs+' of 8 people who could not get the vaccine got sick.</span>'}},420);}
  var pr=s.querySelector(".hpr");pr.oninput=function(){pct=+pr.value;s.querySelector(".hpv").textContent=pct;setup()};pr.onclick=function(e){e.stopPropagation()};
  s.querySelectorAll(".hd").forEach(function(b){b.onclick=function(e){e.stopPropagation();r0=+b.dataset.r;s.querySelectorAll(".hd").forEach(function(x){x.classList.toggle("on",x===b)});setup()}});
  s.querySelector(".hgo").onclick=function(e){e.stopPropagation();run()};
  s._enter=function(){setup()};s._leave=function(){clearInterval(tm);tm=null};setup();};
/* Live forecast for one place (Open-Meteo, no key): US AQI, UV index, feels-like temperature. Falls back to a sample day. */
R.forecast=function(s,o){s.className+=" dark";var LAT=o.lat||39.74,LON=o.lon||-75.55;
  function aqiCat(v){return v<=50?["Good","#22c55e"]:v<=100?["Moderate","#facc15"]:v<=150?["Unhealthy for sensitive groups","#f97316"]:v<=200?["Unhealthy","#ef4444"]:v<=300?["Very unhealthy","#a855f7"]:["Hazardous","#7f1d1d"]}
  function uvCat(v){return v<3?["Low","#22c55e"]:v<6?["Moderate","#facc15"]:v<8?["High","#f97316"]:v<11?["Very high","#ef4444"]:["Extreme","#a855f7"]}
  function hiCat(v){return v<80?["No heat risk","#22c55e"]:v<90?["Caution","#facc15"]:v<103?["Extreme caution","#f97316"]:v<125?["Danger","#ef4444"]:["Extreme danger","#7f1d1d"]}
  s.innerHTML='<div class="kicker">'+esc(o.k||"Live right now")+'</div><h2>'+md(o.h)+'</h2><div class="fcw"><div class="fct" data-t="a"><div class="fcl">Air Quality Index</div><div class="fcn">--</div><div class="fcc"><span>Loading…</span></div></div><div class="fct" data-t="u"><div class="fcl">UV index</div><div class="fcn">--</div><div class="fcc"><span>Loading…</span></div></div><div class="fct" data-t="h"><div class="fcl">Feels like (°F)</div><div class="fcn">--</div><div class="fcc"><span>Loading…</span></div></div></div><div class="cap fcs"><span>Live data for Wilmington, DE from Open-Meteo. Check the official forecast at AirNow.gov.</span></div>';
  function put(t,v,cat){var e=s.querySelector('.fct[data-t="'+t+'"]');e.querySelector(".fcn").textContent=v;e.querySelector(".fcc").innerHTML="<span>"+cat[0]+"</span>";e.style.setProperty("--fc",cat[1]);}
  function sample(){put("a",o.sa||165,aqiCat(o.sa||165));put("u",o.su||9,uvCat(o.su||9));put("h",o.sh||104,hiCat(o.sh||104));s.querySelector(".fcs").innerHTML="<span>Live data didn’t load (the school network may block it). Showing a sample summer day instead.</span>";}
  var done=false;function load(){if(done)return;done=true;
    var q="latitude="+LAT+"&longitude="+LON+"&timezone=America%2FNew_York";
    Promise.all([fetch("https://air-quality-api.open-meteo.com/v1/air-quality?"+q+"&current=us_aqi,uv_index").then(function(r){return r.json()}),fetch("https://api.open-meteo.com/v1/forecast?"+q+"&current=apparent_temperature&temperature_unit=fahrenheit").then(function(r){return r.json()})])
    .then(function(d){var a=Math.round(d[0].current.us_aqi),u=Math.round(d[0].current.uv_index*10)/10,h=Math.round(d[1].current.apparent_temperature);if(isNaN(a)||isNaN(h))throw 0;put("a",a,aqiCat(a));put("u",u,uvCat(u));put("h",h,hiCat(h));})
    .catch(sample);}
  s._enter=load;};
/* Newsroom fact-check: tap a claim to stamp it TRUE / FALSE / MISLEADING (Unit 3 Day 4). */
R.stamps=function(s,o){s.innerHTML='<div class="kicker">'+esc(o.k||"Fact check")+'</div><h2>'+md(o.h)+'</h2><div class="stw" style="grid-template-columns:repeat('+(o.cols||3)+',1fr)">'+o.items.map(function(c){var v=c.v.toLowerCase();return '<div class="stc noadv" data-v="'+esc(v)+'"><div class="stq">'+md(c.c)+'</div><div class="stn"><span>'+md(c.n)+'</span></div><div class="stp st-'+esc(v)+'"><span>'+esc(c.v)+'</span></div><div class="sth"><span>'+esc(o.hint||"Tap to check")+'</span></div></div>'}).join("")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  s.querySelectorAll(".stc").forEach(function(c){c.onclick=function(e){e.stopPropagation();c.classList.toggle("on")}});};
R.budget=function(s,o){var per=o.per||100000,ct=o.items.map(function(){return 0});
  s.innerHTML='<div class="kicker">'+esc(o.k||"Budget")+'</div><h2>'+md(o.h)+'</h2><div class="bgw">'+o.items.map(function(c,i){return '<div class="bgc" style="--bc:'+(c.c||COLORS[i%COLORS.length])+'"><div class="bgt">'+md(c.t)+'</div><div class="bgd">'+md(c.d||"")+'</div><div class="bgbar"><i></i></div><div class="bgr"><button class="bgb noadv" data-i="'+i+'" data-d="-1">−</button><b class="bgn">0</b><button class="bgb noadv" data-i="'+i+'" data-d="1">+</button></div><div class="bgm"><span>$0</span></div></div>'}).join("")+'</div><div class="bgtot"><span>'+esc(T("Class total"))+':</span> <b class="bgall">$0</b> <span class="bgdots">0</span> <span>'+esc(T("dots"))+'</span> <button class="bgb bgclr noadv">'+esc(T("Reset"))+'</button></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  function money(n){return "$"+n.toLocaleString("en-US")}
  function draw(){var tot=ct.reduce(function(a,b){return a+b},0),mx=Math.max.apply(null,ct.concat([1]));s.querySelectorAll(".bgc").forEach(function(c,i){c.querySelector(".bgn").textContent=ct[i];c.querySelector(".bgbar i").style.width=(100*ct[i]/mx)+"%";c.querySelector(".bgm span").textContent=money(ct[i]*per);c.classList.toggle("top",ct[i]>0&&ct[i]===mx)});s.querySelector(".bgall").textContent=money(tot*per);s.querySelector(".bgdots").textContent=tot}
  s.querySelectorAll(".bgb").forEach(function(b){b.onclick=function(e){e.stopPropagation();if(b.classList.contains("bgclr")){ct=ct.map(function(){return 0})}else{var i=+b.getAttribute("data-i");ct[i]=Math.max(0,ct[i]+(+b.getAttribute("data-d")))}draw()}});draw();};
R.agenda=function(s,o){s.innerHTML='<div class="kicker">'+esc(o.k||"Agenda")+'</div><h2>'+md(o.h)+'</h2><div class="agw"><div class="agh"><span>'+md(o.body||"")+'</span></div>'+o.items.map(function(c,i){return '<div class="agi"><div class="agn">'+(i+1)+'.</div><div class="agx"><div class="agt">'+md(c.t)+'</div><div class="agd"><span>'+md(c.d)+'</span></div></div></div>'}).join("")+(o.stamp?'<div class="agst"><span>'+esc(o.stamp)+'</span></div>':'')+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var w=s.querySelector(".agw"),n=0,items=s.querySelectorAll(".agi");w.classList.add("noadv");w.onclick=function(e){e.stopPropagation();if(n<items.length){items[n].classList.add("on");n++}else w.classList.add("done")};};
/* Class debate (one per unit): a motion, two sides with starter points, before/after hand votes, and round timers.
   {type:"debate", k, h:"motion", yes:[...], no:[...], yesL, noL, rules} */
R.debate=function(s,o){s.className+=" dark";
  if(!document.getElementById("db-css")){var st=document.createElement("style");st.id="db-css";st.textContent=
    ".dbg{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:10px 0 12px}.dbs{border-radius:16px;padding:14px 18px;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.18)}"+
    ".dbs.yes{border-color:#3ccf7a}.dbs.no{border-color:#ff8a65}.dbl{font-weight:800;font-size:.8em;letter-spacing:.08em;text-transform:uppercase;margin-bottom:4px}.dbs.yes .dbl{color:#3ccf7a}.dbs.no .dbl{color:#ff8a65}"+
    ".dbs ul{margin:0;padding-left:1.1em;font-size:.95em;line-height:1.35}.dbs li{margin:4px 0}.dbv{display:flex;gap:12px;flex-wrap:wrap;align-items:center;font-size:.85em;margin:8px 0}"+
    ".dbv .dvl{font-weight:800;min-width:4.5em}.dbv button{font:inherit;font-weight:700;padding:6px 14px;border-radius:999px;border:2px solid rgba(255,255,255,.35);background:transparent;color:inherit;cursor:pointer}"+
    ".dbv button.y{border-color:#3ccf7a}.dbv button.n{border-color:#ff8a65}.dbv b{display:inline-block;min-width:1.6em;text-align:center}.dbr{font-size:.78em;opacity:.85;margin:4px 0 8px}"+
    ".dbt{display:flex;gap:14px;flex-wrap:nowrap;align-items:center}.dbt .timer{margin:0;flex:0 0 auto;width:auto}.dbt .tb{font-size:.7em}";document.head.appendChild(st);}
  var side=function(c,l,pts){return '<div class="dbs '+c+'"><div class="dbl">'+esc(l)+'</div><ul>'+pts.map(function(p){return '<li class="frag">'+md(p)+'</li>'}).join("")+'</ul></div>'};
  var vrow=function(l,k){return '<div class="dbv"><span class="dvl">'+esc(l)+'</span><button class="y" data-k="'+k+'y"><span>+ '+esc(o.yesL||"Agree")+'</span> <b>0</b></button><button class="n" data-k="'+k+'n"><span>+ '+esc(o.noL||"Disagree")+'</span> <b>0</b></button></div>'};
  s.innerHTML='<div class="kicker">'+esc(o.k||"Class debate")+'</div><h2>'+md(o.h)+'</h2>'+
    '<div class="dbg">'+side("yes",o.yesL||"Agree",o.yes||[])+side("no",o.noL||"Disagree",o.no||[])+'</div>'+
    vrow("Before","b")+'<div class="dbr">'+md(o.rules||"Rules: one speaker at a time. Use **one fact** from this unit. Answer the other side’s **best** point, not its worst.")+'</div>'+
    '<div class="dbt">'+timer(60,"Opening")+timer(45,"Rebuttal")+timer(30,"Closing")+'</div>'+vrow("After","a");
  s.querySelectorAll(".dbv button").forEach(function(b){b.onclick=function(e){e.stopPropagation();var n=b.querySelector("b");n.textContent=+n.textContent+1;};
    b.oncontextmenu=function(e){e.preventDefault();e.stopPropagation();var n=b.querySelector("b");n.textContent=Math.max(0,+n.textContent-1);};});};
function timer(sec,label){return '<div class="timer"><button class="tb" data-s="'+sec+'">▶ '+label+' · '+(sec<60?sec+' sec':Math.round(sec/60*10)/10+' min')+'</button><b class="tv"></b></div>';}
function countTo(e,n,pre,suf,dec){var t0=null;function step(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/1100);var v=n*(1-Math.pow(1-p,3));e.textContent=pre+(dec?v.toFixed(dec):Math.round(v).toLocaleString())+TS(suf);if(p<1)requestAnimationFrame(step)}requestAnimationFrame(step);}
/* Extra renderers from other files (e.g. u8.js): window.DECK_EXT = [function(H){ H.R.name=function(s,o){...} }] */
(window.DECK_EXT||[]).forEach(function(f){f({R:R,md:md,esc:esc,el:el,timer:timer,COLORS:COLORS,T:T})});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){slides.forEach(function(s){if(s._fitted){s._fitted=0;[].forEach.call(s.children,function(c){c.style.zoom=""})}});if(slides[cur])autofit(slides[cur])});
function build(){stage=document.getElementById("stage");if(D.theme)document.body.className+=" th-"+D.theme;
  D.slides.forEach(function(o,i){var s=el("section","slide");(R[o.type]||R.points)(s,o);
    s.insertAdjacentHTML("beforeend",'<div class="foot"><span>Health · '+esc(D.unit)+' · '+esc(D.short||"")+'</span><span>'+(i+1)+' / '+D.slides.length+'</span></div>');
    s._notes=o.notes||"";s._frags=[].slice.call(s.querySelectorAll(".frag"));stage.appendChild(s);slides.push(s);
    s.querySelectorAll(".tb").forEach(function(b){b.onclick=function(e){e.stopPropagation();var left=+b.dataset.s,tv=b.parentNode.querySelector(".tv");clearInterval(b._iv);b._iv=setInterval(function(){left--;tv.textContent=Math.floor(left/60)+":"+("0"+left%60).slice(-2);if(left<=0){clearInterval(b._iv);tv.textContent="Time!"}},1000);};});});
  document.body.insertAdjacentHTML("beforeend",'<div id="hud"><i></i></div><div id="notes"></div><div id="help">→ next · ← back · N notes · F full screen</div><div id="ctl"><button id="pv">◀</button><button id="nx">▶</button><button id="nt">Notes</button><button id="fu">Full screen</button></div>');
  document.getElementById("pv").onclick=function(e){e.stopPropagation();prev()};document.getElementById("nx").onclick=function(e){e.stopPropagation();next()};
  document.getElementById("nt").onclick=function(e){e.stopPropagation();toggleNotes()};document.getElementById("fu").onclick=function(e){e.stopPropagation();full()};
  var h=parseInt((location.hash||"").slice(1));go(isNaN(h)?0:Math.max(0,Math.min(slides.length-1,h-1)),false);fit();setTimeout(function(){var x=document.getElementById("help");if(x)x.style.display="none"},6000);}
function fit(){var k=Math.min(innerWidth/1280,innerHeight/720);stage.style.transform="translate(-50%,-50%) scale("+k+")";}
function show(){slides.forEach(function(s,i){var on=i===cur;if(s.classList.contains("on")&&!on&&s._leave)s._leave();s.classList.toggle("on",on)});var s=slides[cur];
  s._frags.forEach(function(f,i){f.classList.toggle("vis",i<frag)});
  s.querySelectorAll(".stat .n").forEach(function(n,i){var st=n.closest(".stat");if(st.classList.contains("vis")&&!n._done){n._done=1;countTo(n,+n.dataset.count,n.dataset.pre,n.dataset.suf,+n.dataset.dec)}if(!st.classList.contains("vis"))n._done=0});
  document.querySelector("#hud i").style.width=((cur+1)/slides.length*100)+"%";document.getElementById("notes").innerHTML=s._notes?"<b>Speaker notes:</b> "+s._notes:"<b>Speaker notes:</b> none for this slide.";history.replaceState(null,"","#"+(cur+1));}
/* Auto-fit: if a slide's content runs into the footer (long Spanish text, big tables), shrink that slide's content a step at a time (never below 72%). */
function autofit(s){if(s._fitted)return;var ft=s.querySelector(".foot");if(!ft||!s.offsetHeight)return;s._fitted=1;
  var kids=[].filter.call(s.children,function(c){if(c===ft)return false;var p=getComputedStyle(c).position;return p!=="absolute"&&p!=="fixed"});
  function over(){var lim=ft.getBoundingClientRect().top;return kids.some(function(c){return c.getBoundingClientRect().bottom>lim+1})}
  var z=1;while(over()&&z>0.72){z=Math.round((z-0.04)*100)/100;kids.forEach(function(c){c.style.zoom=z})}}
function go(i,enter){cur=i;frag=0;show();if(slides[cur]._enter)slides[cur]._enter();var s=slides[cur];requestAnimationFrame(function(){autofit(s)});}
function next(){var s=slides[cur];if(frag<s._frags.length){frag++;show();return;}if(cur<slides.length-1)go(cur+1);}
function prev(){if(frag>0){frag--;show();return;}if(cur>0){go(cur-1);frag=slides[cur]._frags.length;show();}}
function toggleNotes(){document.getElementById("notes").classList.toggle("on")}
function full(){if(!document.fullscreenElement)document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();else document.exitFullscreen()}
addEventListener("keydown",function(e){if(e.target.tagName==="INPUT")return;var k=e.key;if(k==="ArrowRight"||k===" "||k==="PageDown"){e.preventDefault();next()}else if(k==="ArrowLeft"||k==="PageUp"){e.preventDefault();prev()}else if(k==="n"||k==="N")toggleNotes();else if(k==="f"||k==="F")full();else if(k==="Home")go(0);else if(k==="End")go(slides.length-1);});
addEventListener("resize",function(){fit()});
document.addEventListener("click",function(e){if(e.target.closest("button,a,input,.flip,.choice,canvas,.noadv"))return;if(e.clientX<innerWidth*.25)prev();else next();});
/* Extension point: extra renderer files (e.g. deck-u2.js) add types to R before build runs */
window.DECKX={R:R,D:D,md:md,esc:esc,el:el,T:T,timer:timer,countTo:countTo};
document.addEventListener("DOMContentLoaded",build);
})();
