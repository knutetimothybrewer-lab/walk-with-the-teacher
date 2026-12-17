/* Unit 1 (Personal Health) v2 renderers. Loaded before deck.js; deck.js calls window.DECK_EXT. */
(window.DECK_EXT=window.DECK_EXT||[]).push(function(H){var R=H.R,md=H.md,esc=H.esc,T=H.T||function(x){return x};
/* Artery model: plaque narrows the tube; flow resistance rises with 1/r^4. Illustration, not a medical formula. */
R.artery=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="artw"><canvas width="900" height="420"></canvas><div class="artc"><label>'+esc(o.pl||"Plaque buildup")+': <b class="ap">0</b>%</label><input type="range" class="ar" min="0" max="70" step="5" value="0"><div class="arow"><button class="ast">'+esc(o.stl||"Stiff walls")+'</button><button class="a0">'+esc(o.rsl||"Clear artery")+'</button></div><div class="artread"><div class="lbl">'+esc(o.rl||"How hard the heart has to push")+'</div><div class="big"><span class="ax">1.0</span>×</div><div class="lbl">'+esc(o.bl||"Top number (illustration)")+': <b class="abp">115</b></div><div class="msg"></div></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var cv=s.querySelector("canvas"),g=cv.getContext("2d"),r=s.querySelector(".ar"),stiff=false,cells=[],t0=0,raf=null;
  for(var i=0;i<26;i++)cells.push({x:Math.random()*900,y:Math.random()*2-1,v:.8+Math.random()*.4});
  function vals(){var p=+r.value/100,rad=1-p,x=Math.min(40,1/Math.pow(rad,4));var bp=Math.round(Math.min(190,115+3*(x-1)+(stiff?12:0)));return {p:p,rad:rad,x:x,bp:bp}}
  function msg(v){var M=o.msgs||{};if(v.p===0&&!stiff)return M.clear||"";if(v.p<=.25)return M.low||"";if(v.p<.55)return M.mid||"";return M.high||""}
  function upd(){var v=vals();s.querySelector(".ap").textContent=r.value;s.querySelector(".ax").textContent=v.x<10?v.x.toFixed(1):Math.round(v.x);s.querySelector(".abp").textContent=v.bp;s.querySelector(".msg").innerHTML=md(msg(v)+(stiff?" "+(o.stiffmsg||""):""));s.querySelector(".ast").classList.toggle("on",stiff)}
  function draw(ts){var v=vals(),W=900,Hh=420,cy=210,R0=120,dt=t0?Math.min(50,ts-t0):16;t0=ts;
    g.clearRect(0,0,W,Hh);
    function half(x){var d=Math.exp(-Math.pow((x-450)/170,2));return R0*(1-v.p*d)}
    // wall
    g.lineWidth=14;g.strokeStyle=stiff?"#8a7a6a":"#c96b5c";g.lineCap="round";
    [-1,1].forEach(function(sg){g.beginPath();for(var x=10;x<=890;x+=10){var y=cy+sg*(R0+10);x===10?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()});
    // plaque
    g.fillStyle="#e9c46a";g.strokeStyle="#b08a2e";g.lineWidth=2;
    [-1,1].forEach(function(sg){g.beginPath();g.moveTo(10,cy+sg*R0);for(var x=10;x<=890;x+=10)g.lineTo(x,cy+sg*half(x));g.lineTo(890,cy+sg*R0);g.closePath();g.fill();if(v.p>0)g.stroke()});
    // lumen
    g.fillStyle="rgba(168,50,45,.12)";g.beginPath();g.moveTo(10,cy-half(10));for(var x=10;x<=890;x+=10)g.lineTo(x,cy-half(x));for(x=890;x>=10;x-=10)g.lineTo(x,cy+half(x));g.closePath();g.fill();
    // cells
    cells.forEach(function(c){var h=half(c.x),sp=(R0/h)*(R0/h)*c.v*2.2;c.x+=sp*dt/16;if(c.x>900){c.x=0;c.y=Math.random()*2-1}var y=cy+c.y*(h-16);
      g.fillStyle="#a8322d";g.beginPath();g.ellipse(c.x,y,13,9,0,0,7);g.fill();g.fillStyle="#7a1f1b";g.beginPath();g.ellipse(c.x,y,5,3,0,0,7);g.fill()});
    // pump arrow
    g.fillStyle="#3b2a1a";g.font="bold 22px Georgia";g.fillText("→",20,40);g.font="20px Georgia";g.fillText(T(o.from||"from the heart"),50,40);
    raf=requestAnimationFrame(draw)}
  r.oninput=upd;r.onclick=function(e){e.stopPropagation()};
  s.querySelector(".ast").onclick=function(e){e.stopPropagation();stiff=!stiff;upd()};
  s.querySelector(".a0").onclick=function(e){e.stopPropagation();r.value=0;stiff=false;upd()};
  s._enter=function(){t0=0;if(!raf)raf=requestAnimationFrame(draw)};s._leave=function(){cancelAnimationFrame(raf);raf=null};
  upd();draw(0);cancelAnimationFrame(raf);raf=null;};
});
(window.DECK_EXT=window.DECK_EXT||[]).push(function(H){var R=H.R,md=H.md,esc=H.esc,T=H.T||function(x){return x};
/* Step ring: tap a sample day to fill the ring. o.goal, o.days=[{l,sub,steps,d}] */
R.stepring=function(s,o){s.className+=" dark";var G=o.goal||7000,C=2*Math.PI*150;
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="srw"><svg viewBox="0 0 400 400"><circle cx="200" cy="200" r="150" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="34"/><circle class="arc" cx="200" cy="200" r="150" fill="none" stroke="#2ad38b" stroke-width="34" stroke-linecap="round" transform="rotate(-90 200 200)" stroke-dasharray="0 '+C+'" stroke-opacity="0" style="transition:stroke-dasharray .9s"/><circle class="arc2" cx="200" cy="200" r="150" fill="none" stroke="#c6ff4f" stroke-width="34" stroke-linecap="round" transform="rotate(-90 200 200)" stroke-dasharray="0 '+C+'" stroke-opacity="0" style="transition:stroke-dasharray .9s"/><text class="num" x="200" y="205" text-anchor="middle" font-size="84" fill="#fff">0</text><text x="200" y="250" text-anchor="middle" font-size="24" fill="#9fb" class="gl"></text></svg><div><div class="srb">'+o.days.map(function(d,i){return '<button data-i="'+i+'">'+md(d.l)+'<small>'+md(d.sub||"")+'</small></button>'}).join("")+'</div><div class="srmsg"></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  s.querySelector(".gl").textContent=T("goal")+" "+G.toLocaleString();
  var tn=null;s.querySelectorAll(".srb button").forEach(function(b){b.onclick=function(e){e.stopPropagation();var d=o.days[+b.dataset.i];s.querySelectorAll(".srb button").forEach(function(x){x.classList.toggle("on",x===b)});
    var f=Math.min(1,d.steps/G),f2=Math.max(0,Math.min(1,(d.steps-G)/G));var a1=s.querySelector(".arc"),a2=s.querySelector(".arc2");a1.setAttribute("stroke-dasharray",(f*C)+" "+C);a1.setAttribute("stroke-opacity",f>0?1:0);a2.setAttribute("stroke-dasharray",(f2*C)+" "+C);a2.setAttribute("stroke-opacity",f2>0?1:0);
    var n=s.querySelector(".num"),t0=null,from=+(n.dataset.v||0);n.dataset.v=d.steps;cancelAnimationFrame(tn);(function st(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/900);n.textContent=Math.round(from+(d.steps-from)*p).toLocaleString();if(p<1)tn=requestAnimationFrame(st)})(performance.now());
    s.querySelector(".srmsg").innerHTML=md(d.d||"")}});};
/* Step curve: schematic benefit curve with labeled research points. o.pts=[{x,l}] */
R.stepcurve=function(s,o){s.className+=" dark";var W=900,Hh=360,L=70,B=50,Tp=20,Rt=44,x0=2000,x1=14000;
  function X(v){return L+(v-x0)/(x1-x0)*(W-L-Rt)}function Y(v){return Tp+(1-v)*(Hh-Tp-B)}
  function f(v){return 1-Math.exp(-(v-x0)/2600)}
  var path="";for(var v=x0;v<=x1;v+=200)path+=(v===x0?"M":"L")+X(v).toFixed(1)+" "+Y(f(v)*.92).toFixed(1);
  var ticks="";for(v=2000;v<=14000;v+=2000)ticks+='<text x="'+X(v)+'" y="'+(Hh-18)+'" fill="#9ab" font-size="18" text-anchor="middle">'+v.toLocaleString()+'</text>';
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="scw"><svg viewBox="0 0 '+W+' '+Hh+'"><line x1="'+L+'" y1="'+(Hh-B)+'" x2="'+(W-Rt)+'" y2="'+(Hh-B)+'" stroke="#567"/><line x1="'+L+'" y1="'+Tp+'" x2="'+L+'" y2="'+(Hh-B)+'" stroke="#567"/>'+ticks+'<text x="22" y="'+(Hh/2)+'" fill="#9ab" font-size="18" transform="rotate(-90 22 '+(Hh/2)+')" text-anchor="middle" class="yl"></text><path d="'+path+'" fill="none" stroke="#2ad38b" stroke-width="6" stroke-linecap="round"/><line class="cur" x1="0" x2="0" y1="'+Tp+'" y2="'+(Hh-B)+'" stroke="#c6ff4f" stroke-width="3" stroke-dasharray="6 6"/><circle class="dot" r="11" fill="#c6ff4f"/></svg><input type="range" min="2000" max="14000" step="500" value="2000"><div class="scread"></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  s.querySelector(".yl").textContent=T(o.yl||"Health benefit");
  var r=s.querySelector("input");function upd(){var v=+r.value,x=X(v),y=Y(f(v)*.92);var c=s.querySelector(".cur");c.setAttribute("x1",x);c.setAttribute("x2",x);var d=s.querySelector(".dot");d.setAttribute("cx",x);d.setAttribute("cy",y);
    var m="";(o.zones||[]).forEach(function(z){if(v>=z.from)m=z.t});s.querySelector(".scread").innerHTML='<b>'+v.toLocaleString()+' steps</b> · '+md(m)}
  r.oninput=upd;r.onclick=function(e){e.stopPropagation()};upd();};
});
(window.DECK_EXT=window.DECK_EXT||[]).push(function(H){var R=H.R,md=H.md,esc=H.esc,T=H.T||function(x){return x};
/* Heart-rate zones: age slider sets estimated max (220 - age); type a pulse or tap a sample to drop a marker.
   Zones follow CDC: moderate 64-76% of max, vigorous 77-93%. o.reads=[{l,v}], o.z=[{l,t}] x4 */
var ZC=["#3b82f6","#22c55e","#facc15","#ef4444"];
R.hrzones=function(s,o){s.className+=" dark";var lo=60,age=o.age||15;
  var Z=o.z||[{l:"Light",t:"You could sing."},{l:"Moderate",t:"You can talk, but not sing."},{l:"Vigorous",t:"Only a few words at a time."},{l:"Peak",t:"Can't talk. Short bursts only."}];
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="hzw"><div class="hzt"><label>'+esc(o.al||"Age")+' <b class="hza">'+age+'</b></label><input type="range" class="hzr" min="13" max="19" value="'+age+'"><label>'+esc(o.ml||"Estimated max")+' <b class="hzx"></b> bpm</label><label>'+esc(o.pl||"Your pulse")+' <input class="hzin" type="number" min="40" max="230" placeholder="bpm"></label></div><div class="hzbar"></div><div class="hzq">'+(o.reads||[]).map(function(r,i){return '<button data-i="'+i+'">'+esc(r.l)+'</button>'}).join("")+'</div><div class="hzmsg"></div><div class="hznote">'+md(o.note||"")+'</div></div>';
  var bar=s.querySelector(".hzbar"),cur=null;
  function mx(){return 220-age}
  function cuts(){var m=mx();return [lo,Math.round(m*.64),Math.round(m*.77),Math.round(m*.93),m]}
  function P(v){var m=mx();return Math.max(0,Math.min(100,(v-lo)/(m-lo)*100))}
  function zone(v){var c=cuts();return v<c[1]?0:v<c[2]?1:v<c[3]?2:3}
  function draw(){var c=cuts();s.querySelector(".hzx").textContent=mx();s.querySelector(".hza").textContent=age;
    bar.innerHTML=Z.map(function(z,i){var a=i===0?c[0]:c[i],b=i===3?c[4]:c[i+1]-1;return '<div class="hzb" style="width:'+(P(c[i+1])-P(c[i]))+'%;background:'+ZC[i]+'">'+esc(z.l)+'<small>'+(i===0?"&lt; "+c[1]:a+"–"+b)+'</small></div>'}).join("")+'<div class="hzm" style="display:none"><b></b></div>';
    if(cur!=null)mark(cur)}
  function mark(v){cur=v;var m=bar.querySelector(".hzm");m.style.display="block";m.style.left=P(v)+"%";m.querySelector("b").textContent=v;var k=zone(v);
    s.querySelector(".hzmsg").innerHTML='<b>'+v+' bpm</b> · '+esc(Z[k].l)+'. '+md(Z[k].t)}
  var r=s.querySelector(".hzr");r.oninput=function(){age=+r.value;draw()};r.onclick=function(e){e.stopPropagation()};
  var inp=s.querySelector(".hzin");inp.onclick=function(e){e.stopPropagation()};inp.onkeydown=function(e){e.stopPropagation()};inp.oninput=function(){var v=+inp.value;if(v>=40&&v<=230){s.querySelectorAll(".hzq button").forEach(function(x){x.classList.remove("on")});mark(v)}};
  s.querySelectorAll(".hzq button").forEach(function(b){b.onclick=function(e){e.stopPropagation();s.querySelectorAll(".hzq button").forEach(function(x){x.classList.toggle("on",x===b)});mark(o.reads[+b.dataset.i].v)}});
  draw();};
/* Time scrubber: pick a workout and a moment; four organ cards + heart-rate tile update.
   o.ws=[{l}] o.ts=[{l,hl}] o.base[t]={heart,lungs,muscles,brain} o.ov[w][t]={...} o.hr[w][t]=bpm o.org=[labels] */
R.timescrub=function(s,o){s.className+=" dark";var w=0,t=0,OC=["#ef4444","#3b82f6","#22c55e","#facc15"],K=["heart","lungs","muscles","brain"];
  var ORG=o.org||["Heart","Lungs","Muscles","Brain"];
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="tsw"><div class="tsr tw"><span>'+esc(o.wl||"Workout")+'</span>'+o.ws.map(function(x,i){return '<button data-i="'+i+'">'+esc(x.l)+'</button>'}).join("")+'</div><div class="tsr tt"><span>'+esc(o.tl||"When")+'</span>'+o.ts.map(function(x,i){return '<button data-i="'+i+'">'+esc(x.l)+'</button>'}).join("")+'</div><div class="tsg"><div class="tshr"><span class="tsl"></span><b class="tsb"></b><span>bpm</span><i class="tsz"></i></div>'+K.map(function(k,i){return '<div class="tsc" style="--oc:'+OC[i]+'"><h4>'+esc(ORG[i])+'</h4><div class="tsx" data-k="'+k+'"></div></div>'}).join("")+'</div></div>';
  function zone(v){var m=205;return v<m*.64?0:v<m*.77?1:v<m*.93?2:3}
  var ZN=o.zn||["Light","Moderate","Vigorous","Peak"];
  function upd(){s.querySelectorAll(".tw button").forEach(function(b,i){b.classList.toggle("on",i===w)});s.querySelectorAll(".tt button").forEach(function(b,i){b.classList.toggle("on",i===t)});
    var d=Object.assign({},o.base[t],(o.ov[w]||{})[t]||{}),v=o.hr[w][t],z=zone(v),rest=o.ts[t].rest;
    s.querySelector(".tsg").style.setProperty("--zc",rest?"#9ca3af":ZC[z]);s.querySelector(".tsb").textContent=v;s.querySelector(".tsl").textContent=o.ts[t].hl||"";s.querySelector(".tsz").textContent=rest?(o.rl||"Resting"):ZN[z];
    s.querySelectorAll(".tsx").forEach(function(e){e.innerHTML=md(d[e.dataset.k]||"")})}
  s.querySelectorAll(".tw button").forEach(function(b){b.onclick=function(e){e.stopPropagation();w=+b.dataset.i;upd()}});
  s.querySelectorAll(".tt button").forEach(function(b){b.onclick=function(e){e.stopPropagation();t=+b.dataset.i;upd()}});
  upd();};
});
/* Day 5: SMART fixer and 7-day tracker */
window.DECK_EXT=window.DECK_EXT||[];window.DECK_EXT.push(function(H){var R=H.R,md=H.md,esc=H.esc;
R.smartfix=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="sfw"><div class="sfg"></div><div class="sfb">'+o.steps.map(function(x,i){return '<button data-i="'+i+'"><b>'+esc(x.l)+'</b><span>'+md(x.n)+'</span></button>'}).join("")+'</div><div class="sfmsg"></div></div>';
  var on=[];function draw(){var g=o.start,best=-1;o.steps.forEach(function(x,i){if(on[i])best=i});
    if(best>=0)g=o.steps[best].g;s.querySelector(".sfg").innerHTML=md(g);
    s.querySelectorAll(".sfb button").forEach(function(b,i){b.classList.toggle("on",!!on[i])})}
  s.querySelectorAll(".sfb button").forEach(function(b){b.onclick=function(e){e.stopPropagation();var i=+b.dataset.i;for(var j=0;j<o.steps.length;j++)on[j]=j<=i;draw();s.querySelector(".sfmsg").innerHTML=md(o.steps[i].t)}});
  draw();};
R.tracker=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="tkw"><div class="tkgoal">'+md(o.goal)+'</div><div class="tkd">'+o.days.map(function(d,i){return '<button data-i="'+i+'">'+esc(d)+'<span></span><i></i></button>'}).join("")+'</div><div class="tks"></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var st=o.days.map(function(){return 0});
  function draw(){var y=0,n=0;s.querySelectorAll(".tkd button").forEach(function(b,i){b.className=st[i]===1?"y":st[i]===2?"n":"";b.querySelector("span").textContent=st[i]===1?"✓":st[i]===2?"✗":"";if(st[i]===1)y++;if(st[i])n++});
    var m=s.querySelector(".tks");if(!n){m.innerHTML=md(o.empty);return}
    var k=y>=5?2:y>=3?1:0;m.innerHTML='<b>'+y+' / 7</b> · '+md(o.msg[k])+(st.indexOf(2)>=0&&st.lastIndexOf(1)>st.indexOf(2)?' '+md(o.back):'')}
  s.querySelectorAll(".tkd button").forEach(function(b){b.onclick=function(e){e.stopPropagation();var i=+b.dataset.i;st[i]=(st[i]+1)%3;draw()}});
  draw();};
});

/* Unit 1 Day 6: campus-map review board. One column per day (category), 100/200/300 tiles, question card with A-D and Reveal, team scores.
   qs:[{c,p,q,o:[4],a,w}] (shared with the online self-check, unit1-day6-review/qs.js). Class names use the u1b- prefix. */
window.DECK_EXT.push(function(H){var R=H.R,md=H.md,esc=H.esc,T=H.T||function(x){return x};
R.campusboard=function(s,o){var Q=o.qs||[],C=[],TM=o.teams||["Team 1","Team 2","Team 3","Team 4"],sc=TM.map(function(){return 0}),L="ABCD",cur=-1,P=[100,200,300];
  Q.forEach(function(x){if(C.indexOf(x.c)<0)C.push(x.c)});
  var cells=C.map(function(c,i){return '<div class="u1b-ch"><i>'+esc((o.day||"Day")+" "+(i+1))+'</i><span>'+esc(c)+'</span></div>'}).join("");
  P.forEach(function(p){C.forEach(function(c){var k=-1;Q.forEach(function(x,j){if(x.c===c&&x.p===p)k=j});cells+='<button class="u1b-t" data-k="'+k+'">'+p+'</button>'})});
  s.innerHTML='<div class="kicker">'+esc(o.k||"Board review")+'</div><h2>'+md(o.h)+'</h2><div class="u1b-gb" style="grid-template-columns:repeat('+C.length+',1fr)">'+cells+'</div>'+
   '<div class="u1b-teams">'+TM.map(function(t,k){return '<div data-k="'+k+'"><span>'+esc(t)+'</span><span><b>0</b><button class="m" aria-label="minus">−</button><button class="p" aria-label="plus">+</button></span></div>'}).join("")+'</div>'+
   '<div class="u1b-q"><div class="pts"></div><div class="qq"></div><div class="oo"></div><div class="aa"></div><div class="row"><button class="wbtn rv">'+esc(o.reveal||"Reveal the answer")+'</button><button class="wbtn alt bk">'+esc(o.back||"Back to the map")+'</button>'+H.timer(o.timer||45,o.tlabel||"Whiteboards up")+'</div></div>';
  var ov=s.querySelector(".u1b-q");
  function tally(){s.querySelectorAll(".u1b-teams > div").forEach(function(d){d.querySelector("b").textContent=sc[+d.dataset.k]})}
  s.querySelectorAll(".u1b-t").forEach(function(b){b.onclick=function(e){e.stopPropagation();var k=+b.dataset.k;if(k<0)return;cur=k;var x=Q[k];b.classList.add("used");
    ov.querySelector(".pts").textContent=T(x.c)+" · "+x.p;ov.querySelector(".qq").textContent=T(x.q);
    ov.querySelector(".oo").innerHTML=x.o.map(function(t,j){return '<div><i>'+L[j]+'</i><span>'+esc(T(t))+'</span></div>'}).join("");
    ov.querySelector(".aa").style.display="none";ov.classList.add("on");}});
  ov.querySelector(".rv").onclick=function(e){e.stopPropagation();var x=Q[cur];ov.querySelectorAll(".oo div").forEach(function(d,j){d.className=j===x.a?"ok":"dim"});var a=ov.querySelector(".aa");a.innerHTML='<span class="al">'+L[x.a]+'</span> <span>'+esc(T(x.w))+'</span>';a.style.display="block"};
  ov.querySelector(".bk").onclick=function(e){e.stopPropagation();ov.classList.remove("on")};
  s.querySelectorAll(".u1b-teams > div").forEach(function(d){var k=+d.dataset.k;d.querySelector(".p").onclick=function(e){e.stopPropagation();sc[k]+=Q[cur]?Q[cur].p:100;tally()};d.querySelector(".m").onclick=function(e){e.stopPropagation();sc[k]=Math.max(0,sc[k]-(Q[cur]?Q[cur].p:100));tally()}});};
});
