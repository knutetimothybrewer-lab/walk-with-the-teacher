/* Unit 6 (Injury Prevention) slide renderers. Load before deck.js. */
(window.DECK_EXT=window.DECK_EXT||[]).push(function(h){var R=h.R;
var esc=h.esc,md=h.md;
function stop(e){e.stopPropagation()}

/* Four Corners: o.items [{s,v,d}] statement, verdict, data. o.corners labels (4). Students walk to a corner, then reveal. */
R.corners=function(s,o){s.className+=" dark";var C=o.corners||["Agree","Disagree","Not sure","It depends"],W=o.where||["Front left","Front right","Back left","Back right"],i=0,seen={};
  s.innerHTML='<div class="kicker">'+esc(o.k||"Four Corners: walk to your answer")+'</div><h2>'+md(o.h||"Myth or fact?")+'</h2><div class="crn"><div><div class="stmt"></div><div class="cg">'+C.map(function(c,k){return '<div class="cc">'+esc(c)+'<span>'+esc(W[k])+'</span></div>'}).join("")+'</div><div class="ans"></div><div class="row"><button class="wbtn rv">Reveal the data</button><button class="wbtn alt nx">Next statement ▶</button></div></div><div class="nav">'+o.items.map(function(x,k){return '<button data-i="'+k+'">'+(k+1)+'. '+esc(x.short||x.s)+'</button>'}).join("")+'</div></div>'+(o.timer?h.timer(o.timer,"Defend your corner"):"");
  var st=s.querySelector(".stmt"),an=s.querySelector(".ans"),nb=s.querySelectorAll(".nav button");
  function show(k){i=k;var x=o.items[k];st.innerHTML="“"+md(x.s)+"”";an.style.display="none";an.innerHTML='<b>'+esc(x.v)+'</b> '+md(x.d);
    nb.forEach(function(b,j){b.classList.toggle("on",j===k);b.classList.toggle("done",!!seen[j]&&j!==k)});}
  s.querySelector(".rv").onclick=function(e){stop(e);an.style.display="block";seen[i]=1};
  s.querySelector(".nx").onclick=function(e){stop(e);show((i+1)%o.items.length)};
  nb.forEach(function(b){b.onclick=function(e){stop(e);show(+b.dataset.i)}});
  show(0);};

/* Crash lab: speed slider + belt toggle; animated crash into a wall; peak force on the body (illustrative model).
   Belted: body stops over the car's crumple zone + belt stretch (o.dBelt m). Unbelted: body keeps moving, then stops on the dash/windshield over o.dHit m. */
R.crashlab=function(s,o){s.className+=" dark";var dB=o.dBelt||0.7,dH=o.dHit||0.06,mph=30,belt=true,busy=false,runs=[];
  s.innerHTML='<div class="kicker">'+esc(o.k||"Crash lab: an illustrative physics model")+'</div><h2>'+md(o.h)+'</h2><div class="cl"><svg viewBox="0 0 760 380" aria-label="crash animation"></svg><div class="ctl">'+
   '<label>Speed: <span class="sp">30</span> mph</label><input type="range" min="10" max="70" step="5" value="30">'+
   '<div class="seg"><button class="on" data-b="1">Belted</button><button data-b="0">Unbelted</button></div>'+
   '<button class="go">Crash test ▶</button><div class="out"><span class="o1">Pick a speed and press Crash test.</span></div><div class="log"></div></div></div>';
  var svg=s.querySelector("svg"),sp=s.querySelector(".sp"),rg=s.querySelector("input"),out=s.querySelector(".out"),log=s.querySelector(".log");
  rg.onclick=stop;rg.oninput=function(){mph=+rg.value;sp.textContent=mph};
  s.querySelectorAll(".seg button").forEach(function(b){b.onclick=function(e){stop(e);belt=b.dataset.b==="1";s.querySelectorAll(".seg button").forEach(function(x){x.classList.toggle("on",x===b)})}});
  function scene(cx,bx,by,crumple){var wall='<rect x="660" y="80" width="40" height="230" fill="#8a8a8a"/><g fill="#ffd000">'+[0,1,2,3,4,5].map(function(k){return '<rect x="660" y="'+(80+k*40)+'" width="40" height="20"/>'}).join("")+'</g>';
    var road='<rect x="0" y="300" width="760" height="80" fill="#2b2b2b"/><g fill="#ffd000">'+[0,1,2,3,4,5,6].map(function(k){return '<rect x="'+(k*110+10)+'" y="336" width="60" height="6"/>'}).join("")+'</g>';
    var cw=250-crumple;
    var car='<g transform="translate('+cx+',0)"><rect x="0" y="210" width="'+cw+'" height="70" rx="14" fill="#f4f3ee" stroke="#111" stroke-width="4"/><path d="M40 210 L80 160 L'+(cw-70)+' 160 L'+(cw-30)+' 210 Z" fill="#cfe3f2" stroke="#111" stroke-width="4"/><circle cx="55" cy="282" r="24" fill="#111"/><circle cx="'+(cw-55)+'" cy="282" r="24" fill="#111"/><line x1="'+(cw-36)+'" y1="160" x2="'+(cw-12)+'" y2="210" stroke="#111" stroke-width="4"/></g>';
    var dummy='<g transform="translate('+bx+','+by+')"><circle cx="0" cy="0" r="17" fill="#ffd000" stroke="#111" stroke-width="3"/><path d="M-17 0a17 17 0 0 1 17-17V0z M17 0a17 17 0 0 1-17 17V0z" fill="#111"/><rect x="-14" y="18" width="28" height="44" rx="8" fill="#ffd000" stroke="#111" stroke-width="3"/></g>';
    var beltg=belt?'<line x1="'+(cx+118)+'" y1="190" x2="'+(bx+12)+'" y2="'+(by+60)+'" stroke="#d62828" stroke-width="6"/>':"";
    svg.innerHTML='<rect width="760" height="380" fill="#1b1b1b"/>'+road+wall+car+dummy+beltg;}
  scene(40,180,175,0);
  s.querySelector(".go").onclick=function(e){stop(e);if(busy)return;busy=true;
    var v=mph*0.44704,g=v*v/(2*(belt?dB:dH)*9.81),fall=v*v/(2*9.81),stories=fall/3.05,t0=null;
    var stopX=660-250;/* car front touches wall at x=660 */
    function frame(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/900);var cx=40+(stopX-40)*p,cr=0,bx=cx+140,by=175;
      if(p>=1){var q=Math.min(1,(t-t0-900)/500);cr=40*q;cx=stopX+cr;bx=cx+140+(belt?18*q:Math.min(70,(250-cr)-150)*q+20*q);by=175-(belt?0:22*q);}
      scene(cx,bx,by,cr);if(t-t0<1400)requestAnimationFrame(frame);else{busy=false;
        var ns=Math.max(1,Math.round(stories));out.innerHTML='<b>'+Math.round(g)+' g</b>peak force on the body at '+mph+' mph, '+(belt?'belted':'unbelted')+'.<br>Same energy as falling from about <i>'+ns+(ns>1?' stories':' story')+'</i>.';
        runs.unshift(mph+' mph · '+(belt?'belted':'unbelted')+'|'+Math.round(g)+' g');log.innerHTML=runs.slice(0,8).map(function(r){var a=r.split("|");return '<div><span>'+esc(a[0])+'</span><b>'+esc(a[1])+'</b></div>'}).join("");}}
    requestAnimationFrame(frame);};
};
/* Eyes off the road: speed x seconds -> distance traveled blind, compared to a football field (360 ft incl. end zones) */
R.eyesoff=function(s,o){s.className+=" dark";var mph=o.mph||55,sec=o.sec||5;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Eyes off the road")+'</div><h2>'+md(o.h)+'</h2><div class="rx"><div><label style="font-size:22px;font-weight:800">Speed: <span class="v1">'+mph+'</span> mph</label><input type="range" class="r1" min="15" max="75" step="5" value="'+mph+'" style="width:100%;accent-color:var(--gold)">'+
   '<label style="font-size:22px;font-weight:800;display:block;margin-top:14px">Eyes off the road: <span class="v2">'+sec+'</span> seconds</label><input type="range" class="r2" min="1" max="10" step="1" value="'+sec+'" style="width:100%;accent-color:var(--gold)">'+
   '<div class="road" style="margin-top:22px"><div class="car"></div></div><div class="bar2 fb1" style="background:#ff3b3b;width:0"></div><div class="bar2" style="background:#1f7a4d;width:'+(360/1100*100)+'%;opacity:.8"></div><div style="font-size:16px;opacity:.75;margin-top:4px">Red: distance driven blind. Green: one football field with end zones (360 ft).</div></div>'+
   '<div><div class="big"><span class="ft">0</span> ft</div><div class="txt" style="font-size:26px;line-height:1.3;margin-top:10px"></div></div></div>';
  var r1=s.querySelector(".r1"),r2=s.querySelector(".r2");
  function up(){mph=+r1.value;sec=+r2.value;s.querySelector(".v1").textContent=mph;s.querySelector(".v2").textContent=sec;var ft=Math.round(mph*5280/3600*sec);
    s.querySelector(".ft").textContent=ft;s.querySelector(".fb1").style.width=Math.min(100,ft/1100*100)+"%";var f=(ft/360);
    s.querySelector(".txt").innerHTML="That’s about <b>"+f.toFixed(1)+"</b> football fields with your eyes closed.";var c=s.querySelector(".car");c.style.transition="none";c.style.left="10px";setTimeout(function(){c.style.transition="left 1.4s linear";c.style.left=Math.min(92,ft/1100*100)+"%"},30);}
  [r1,r2].forEach(function(r){r.onclick=stop;r.oninput=up});s._enter=function(){setTimeout(up,200)};};

/* Ruler drop: distance the ruler fell (cm) -> reaction time t = sqrt(2d/g); distance a car at o.mph travels before you react */
R.ruler=function(s,o){s.className+=" dark";var mph=o.mph||55;
  var rows=[5,10,15,20,25,30,35].map(function(cm){var t=Math.sqrt(2*cm/100/9.81);return '<tr><td>'+cm+' cm</td><td>'+t.toFixed(2)+' s</td><td>'+Math.round(mph*5280/3600*t)+' ft</td></tr>'}).join("");
  s.innerHTML='<div class="kicker">'+esc(o.k||"Ruler drop: reaction time")+'</div><h2>'+md(o.h)+'</h2><div class="rx"><div><table><tr><td><b>Ruler fell</b></td><td><b>Reaction time</b></td><td><b>Car at '+mph+' mph goes</b></td></tr>'+rows+'</table></div>'+
   '<div><label style="font-size:22px;font-weight:800">Class average, focused: <span class="a">12</span> cm</label><input type="range" class="ra" min="2" max="40" value="12" style="width:100%;accent-color:#44e0ff">'+
   '<label style="font-size:22px;font-weight:800;display:block;margin-top:12px">Class average, texting: <span class="b">22</span> cm</label><input type="range" class="rb" min="2" max="40" value="22" style="width:100%;accent-color:#ff3b3b">'+
   '<div class="res" style="font-size:24px;line-height:1.35;margin-top:16px"></div></div></div>'+(o.cap?'<div class="cap" style="color:rgba(255,255,255,.7)">'+md(o.cap)+'</div>':'');
  var ra=s.querySelector(".ra"),rb=s.querySelector(".rb");
  function t(cm){return Math.sqrt(2*cm/100/9.81)}
  function up(){var a=+ra.value,b=+rb.value;s.querySelector(".a").textContent=a;s.querySelector(".b").textContent=b;var ta=t(a),tb=t(b),fa=Math.round(mph*5280/3600*ta),fbb=Math.round(mph*5280/3600*tb);
    s.querySelector(".res").innerHTML="Focused: <b>"+ta.toFixed(2)+" s</b> = <b>"+fa+" ft</b> at "+mph+" mph.<br>Texting: <b>"+tb.toFixed(2)+" s</b> = <b>"+fbb+" ft</b>.<br>Texting added <b>"+Math.max(0,fbb-fa)+" ft</b> before your foot even moves.";}
  [ra,rb].forEach(function(r){r.onclick=stop;r.oninput=up});up();};


/* 911 call checklist: scenario cards on the left (cycle), tap-to-check items on the right (each reveals why the dispatcher asks) */
R.ck911=function(s,o){s.className+=" dark";var ci=0,C=o.cases||[];
  s.innerHTML='<div class="kicker">'+esc(o.k||"Call 911")+'</div><h2>'+md(o.h)+'</h2><div class="c911"><div>'+(C.length?'<div class="card911"><b class="ct"></b><span class="cd"></span></div><div class="row"><button class="wbtn cp">◀</button><button class="wbtn cn">'+esc(o.next||"Next scenario ▶")+'</button></div>':'')+(o.timer?h.timer(o.timer,o.tlabel||"Role-play"):'')+'</div>'+
   '<div><ul>'+o.items.map(function(x){return '<li><b>'+md(x.t)+'</b><small>'+md(x.d)+'</small></li>'}).join("")+'</ul><div class="cnt"></div></div></div>'+(o.cap?'<div class="cap" style="color:rgba(255,255,255,.75)">'+md(o.cap)+'</div>':'');
  var L=s.querySelectorAll("li"),cnt=s.querySelector(".cnt");
  function count(){var n=s.querySelectorAll("li.ok").length;cnt.textContent=n+" of "+L.length+" covered"}
  L.forEach(function(li){li.onclick=function(e){e.stopPropagation();li.classList.toggle("ok");count()}});count();
  function show(){if(!C.length)return;var c=C[ci];s.querySelector(".ct").textContent=(ci+1)+". "+c.t;s.querySelector(".cd").innerHTML=md(c.d);L.forEach(function(li){li.classList.remove("ok")});count()}
  if(C.length){s.querySelector(".cn").onclick=function(e){e.stopPropagation();ci=(ci+1)%C.length;show()};s.querySelector(".cp").onclick=function(e){e.stopPropagation();ci=(ci+C.length-1)%C.length;show()};show();}};


/* House-at-night hazard hunt (needs ../u6-sim/house.js). Tap a glowing spot to reveal the hazard and the fix. */
R.hazards=function(s,o){s.className+=" dark";var H=window.U6House,P=H.SPOTS,found={};
  s.innerHTML='<div class="kicker">'+esc(o.k||"Hazard hunt")+'</div><h2>'+md(o.h)+'</h2><div class="hz"><div>'+H.svg(P)+'</div><div><div class="info"><b>'+esc(o.start||"Tap a glowing spot")+'</b>'+md(o.lead||"Each one is a real way people get hurt at home. Find all of them.")+'</div><div class="cnt"></div></div></div>';
  var info=s.querySelector(".info"),cnt=s.querySelector(".cnt");
  function count(){cnt.textContent=Object.keys(found).length+" of "+P.length+" found"}count();
  s.querySelectorAll(".spot").forEach(function(g){g.onclick=function(e){e.stopPropagation();var i=+g.dataset.i,p=P[i];found[i]=1;g.querySelector(".ring").setAttribute("stroke","#7CFFB2");g.querySelector(".ring").setAttribute("fill","rgba(124,255,178,.18)");
    info.innerHTML='<b>'+esc(p.t)+'</b>'+esc(p.d);count();}});};


/* Legal or Not? stand-up vote: one statement at a time, Reveal shows the verdict and the reason. items:[{s,v:true|false,d}] */
R.verdict=function(s,o){var I=o.items,i=0;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Legal or not?")+'</div><h2>'+md(o.h)+'</h2><div class="vd"><div class="sc"></div><div class="row"><button class="wbtn rv">'+esc(o.reveal||"Reveal")+'</button><button class="wbtn alt pv">◀</button><button class="wbtn alt nx">'+esc(o.next||"Next ▶")+'</button>'+(o.timer?h.timer(o.timer,o.tlabel||"Vote"):'')+'<span class="pg"></span></div><div class="ans"><span class="vt"></span> <span class="vx"></span></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var sc=s.querySelector(".sc"),an=s.querySelector(".ans"),vt=s.querySelector(".vt"),vx=s.querySelector(".vx"),pg=s.querySelector(".pg");
  function show(){var x=I[i];sc.textContent=x.s;an.style.display="none";pg.textContent=(i+1)+" / "+I.length;}
  s.querySelector(".rv").onclick=function(e){e.stopPropagation();var x=I[i];vt.textContent=x.v?(o.yes||"LEGAL"):(o.no||"NOT LEGAL");vt.style.cssText="display:inline-block;color:#fff;font-weight:800;border-radius:6px;padding:0 10px;margin-right:6px;background:"+(x.v?"#0b6e4f":"#d62828");vx.textContent=x.d;an.style.display="block";};
  s.querySelector(".nx").onclick=function(e){e.stopPropagation();i=(i+1)%I.length;show()};
  s.querySelector(".pv").onclick=function(e){e.stopPropagation();i=(i+I.length-1)%I.length;show()};show();};


/* Game-show board: one category per column, 100/200/300 tiles, question overlay with A-D and Reveal, team scores (+/- 100). qs:[{c,p,q,o:[4],a,w}] */
R.board=function(s,o){s.className+=" dark";var Q=o.qs,C=[],TM=o.teams||["Team 1","Team 2","Team 3","Team 4"],sc=TM.map(function(){return 0}),L="ABCD",cur=-1;
  Q.forEach(function(x){if(C.indexOf(x.c)<0)C.push(x.c)});var P=[100,200,300];
  var cells=C.map(function(c){return '<div class="ch">'+esc(c)+'</div>'}).join("");
  P.forEach(function(p){C.forEach(function(c){var k=-1;Q.forEach(function(x,j){if(x.c===c&&x.p===p)k=j});cells+='<button class="t" data-k="'+k+'">'+p+'</button>'})});
  s.innerHTML='<div class="kicker">'+esc(o.k||"Game show")+'</div><h2>'+md(o.h)+'</h2><div class="gb" style="grid-template-columns:repeat('+C.length+',1fr);grid-template-rows:auto repeat(3,1fr)">'+cells+'</div>'+
   '<div class="teams">'+TM.map(function(t,k){return '<div data-k="'+k+'"><span>'+esc(t)+'</span><span><b>0</b><button class="m">−</button><button class="p">+</button></span></div>'}).join("")+'</div>'+
   '<div class="gbq"><div class="pts"></div><div class="qq"></div><div class="oo"></div><div class="aa"></div><div class="row"><button class="wbtn rv">'+esc(o.reveal||"Reveal the answer")+'</button><button class="wbtn alt bk">'+esc(o.back||"Back to the board")+'</button>'+h.timer(o.timer||45,o.tlabel||"Whiteboards up")+'</div></div>';
  var ov=s.querySelector(".gbq");
  function tally(){s.querySelectorAll(".teams > div").forEach(function(d){d.querySelector("b").textContent=sc[+d.dataset.k]})}
  s.querySelectorAll(".gb .t").forEach(function(b){b.onclick=function(e){e.stopPropagation();var k=+b.dataset.k;if(k<0)return;cur=k;var x=Q[k];b.classList.add("used");
    ov.querySelector(".pts").textContent=x.c+" · "+x.p;ov.querySelector(".qq").textContent=x.q;
    ov.querySelector(".oo").innerHTML=x.o.map(function(t,j){return '<div><i>'+L[j]+'</i><span>'+esc(t)+'</span></div>'}).join("");
    ov.querySelector(".aa").style.display="none";ov.classList.add("on");}});
  ov.querySelector(".rv").onclick=function(e){e.stopPropagation();var x=Q[cur];ov.querySelectorAll(".oo div").forEach(function(d,j){d.className=j===x.a?"ok":"dim"});var a=ov.querySelector(".aa");a.innerHTML='<span class="al">'+L[x.a]+'</span> <span>'+esc(x.w)+'</span>';a.style.display="block"};
  ov.querySelector(".bk").onclick=function(e){e.stopPropagation();ov.classList.remove("on")};
  s.querySelectorAll(".teams > div").forEach(function(d){var k=+d.dataset.k;d.querySelector(".p").onclick=function(e){e.stopPropagation();sc[k]+=Q[cur]?Q[cur].p:100;tally()};d.querySelector(".m").onclick=function(e){e.stopPropagation();sc[k]=Math.max(0,sc[k]-(Q[cur]?Q[cur].p:100));tally()}});};

});
