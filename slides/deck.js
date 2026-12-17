/* Health slide engine: render window.DECK = {unit, title, slides:[...]} */
(function(){
"use strict";
var D=window.DECK,stage,slides=[],cur=0,frag=0;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]});}
function md(s){return esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}
var COLORS=["var(--navy)","var(--teal)","var(--amber)","var(--c4)","var(--c5)","var(--c6)","var(--navy)"];
var R={};
R.title=function(s,o){s.className+=" dark title";s.innerHTML='<div class="kicker">Health · '+esc(D.unit)+'</div><h1>'+md(o.h)+'</h1><div class="bar"></div><div class="sub">'+md(o.sub||"")+'</div>';};
R.question=function(s,o){s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"Big question")+'</div><div class="q">'+md(o.q)+'</div>'+(o.timer?timer(o.timer,o.tlabel||"Think, then tell a partner"):"");};
R.points=function(s,o){var h='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2>';var ul='<ul class="pts">'+o.pts.map(function(p){return '<li class="frag">'+md(p)+'</li>'}).join("")+'</ul>';
  if(o.img){s.innerHTML=h+'<div class="split'+(o.wide?" w":"")+'"><div>'+ul+'</div><div><img src="img/'+o.img+'.png" alt="'+esc(o.alt||"")+'">'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'')+'</div></div>';}
  else s.innerHTML=h+ul;};
R.video=function(s,o){var src="https://www.youtube.com/embed/"+encodeURIComponent(o.yt)+"?rel=0&modestbranding=1";s.innerHTML='<div class="kicker">'+esc(o.k||"Watch")+'</div><h2>'+md(o.h)+'</h2><div class="vid" style="position:relative;width:min(100%,calc(62vh*16/9));aspect-ratio:16/9;margin:8px auto 0;border-radius:14px;overflow:hidden;background:#000"><iframe src="'+src+'" title="'+esc(o.h)+'" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':"")+'<div style="text-align:center;margin-top:10px"><a class="ytbtn" href="https://youtu.be/'+encodeURIComponent(o.yt)+'" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:8px;padding:10px 20px;border-radius:999px;background:#c4302b;color:#fff;font-weight:800;text-decoration:none;font-size:clamp(15px,1.6vw,20px);box-shadow:0 4px 14px rgba(0,0,0,.25)">&#9654; Watch on YouTube</a><div class="cap" style="margin-top:4px;font-size:.8em;opacity:.8">Video not playing? Use this button.</div></div>';var yb=s.querySelector(".ytbtn");yb.onclick=function(e){e.stopPropagation()};};
R.image=function(s,o){s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="full"><img src="img/'+o.img+'.png" alt="'+esc(o.alt||o.h)+'"></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
R.stats=function(s,o){if(o.dark!==false)s.className+=" dark";s.innerHTML='<div class="kicker">'+esc(o.k||"By the numbers")+'</div><h2>'+md(o.h)+'</h2><div class="stats" style="grid-template-columns:repeat('+o.items.length+',1fr)">'+o.items.map(function(i){return '<div class="stat frag"><div class="n" data-count="'+i.n+'" data-pre="'+(i.pre||"")+'" data-suf="'+(i.suf||"")+'" data-dec="'+(i.dec||0)+'">'+(i.pre||"")+'0'+(i.suf||"")+'</div><div class="l">'+md(i.l)+'</div></div>'}).join("")+'</div>'+(o.src?'<div class="cap" style="color:rgba(255,255,255,.7)">'+md(o.src)+'</div>':'');};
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
    s.querySelectorAll(".hbv").forEach(function(v,i){var t=+v.dataset.v,st=null;setTimeout(function(){function step(ts){if(!st)st=ts;var p=Math.min(1,(ts-st)/900);v.textContent=Math.round(t*p)+(o.unit||"%");if(p<1)requestAnimationFrame(step)}requestAnimationFrame(step)},120+i*350)});}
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
   '<div class="ivc"><label>'+esc(T("Spent on alcohol each week"))+' <b class="ivv"></b></label><input type="range" class="ivr" min="0" max="'+(o.max||150)+'" step="1" value="'+v+'">'+
   '<div class="ivp">'+(o.presets||[]).map(function(p,i){return '<button data-v="'+p.v+'"><b>'+esc(p.l)+'</b><small>'+md(p.d||"")+'</small></button>'}).join("")+'</div>'+
   '<button class="ivplay">▶ '+esc(T("Play"))+' '+A0+'–'+A1+'</button></div>'+
   '<div class="ivch"><svg viewBox="0 0 '+W+' '+H+'"><g class="ivgrid"></g><path class="ivinv" fill="rgba(250,204,21,.28)" stroke="#facc15" stroke-width="4" stroke-linejoin="round"/><path class="ivsp" fill="rgba(248,113,113,.35)" stroke="#f87171" stroke-width="3"/><line class="ivcur" stroke="rgba(255,255,255,.6)" stroke-width="2" stroke-dasharray="4 5"/></svg>'+
   '<div class="ivread"><div><small>'+esc(T("Age"))+'</small><b class="ivage"></b></div><div><small>'+esc(T("Spent on alcohol"))+'</small><b class="ivs"></b></div><div><small>'+esc(T("If invested instead"))+'</small><b class="ivi"></b></div></div></div>'+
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
/* helpers */
function timer(sec,label){return '<div class="timer"><button class="tb" data-s="'+sec+'">▶ '+label+' · '+Math.round(sec/60*10)/10+' min</button><b class="tv"></b></div>';}
function countTo(e,n,pre,suf,dec){var t0=null;function step(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/1100);var v=n*(1-Math.pow(1-p,3));e.textContent=pre+(dec?v.toFixed(dec):Math.round(v).toLocaleString())+suf;if(p<1)requestAnimationFrame(step)}requestAnimationFrame(step);}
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
function go(i,enter){cur=i;frag=0;show();if(slides[cur]._enter)slides[cur]._enter();}
function next(){var s=slides[cur];if(frag<s._frags.length){frag++;show();return;}if(cur<slides.length-1)go(cur+1);}
function prev(){if(frag>0){frag--;show();return;}if(cur>0){go(cur-1);frag=slides[cur]._frags.length;show();}}
function toggleNotes(){document.getElementById("notes").classList.toggle("on")}
function full(){if(!document.fullscreenElement)document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();else document.exitFullscreen()}
addEventListener("keydown",function(e){if(e.target.tagName==="INPUT")return;var k=e.key;if(k==="ArrowRight"||k===" "||k==="PageDown"){e.preventDefault();next()}else if(k==="ArrowLeft"||k==="PageUp"){e.preventDefault();prev()}else if(k==="n"||k==="N")toggleNotes();else if(k==="f"||k==="F")full();else if(k==="Home")go(0);else if(k==="End")go(slides.length-1);});
addEventListener("resize",function(){fit()});
document.addEventListener("click",function(e){if(e.target.closest("button,a,input,.flip,.choice,canvas"))return;if(e.clientX<innerWidth*.25)prev();else next();});
document.addEventListener("DOMContentLoaded",build);
})();
