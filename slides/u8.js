/* Unit 8 slide renderers. Load before deck.js. */
window.DECK_EXT=(window.DECK_EXT||[]).concat([function(H){var R=H.R,md=H.md,esc=H.esc;
/* anat: diagram with numbered markers; tap a number to reveal its name and job */
R.anat=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"Tap a number")+'</div><h2>'+md(o.h)+'</h2><div class="u8an"><div class="u8fig"><img src="'+esc(o.src)+'" alt="'+esc(o.alt||"")+'">'+
  o.markers.map(function(m,i){return '<button class="u8m" data-i="'+i+'" style="left:'+(m.x/o.w*100)+'%;top:'+(m.y/o.hh*100)+'%">'+(i+1)+'</button><span class="u8lab" data-i="'+i+'" style="left:'+(m.x/o.w*100)+'%;top:'+(m.y/o.hh*100)+'%">'+esc(m.name)+'</span>'}).join("")+
  '</div><div class="u8side"><div class="u8card"><b>'+esc(o.start||"Tap a number on the diagram")+'</b><p>'+md(o.startd||"Say what you think it is before you tap.")+'</p></div><button class="u8all">Show all labels</button></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var card=s.querySelector(".u8card");
  function show(i){var m=o.markers[i];s.querySelectorAll('.u8lab[data-i="'+i+'"]').forEach(function(e){e.classList.add("on")});s.querySelectorAll(".u8m").forEach(function(b){b.classList.toggle("sel",+b.dataset.i===i)});
    card.innerHTML='<b>'+(i+1)+'. '+esc(m.name)+'</b><p>'+md(m.job)+'</p>';}
  s.querySelectorAll(".u8m").forEach(function(b){b.onclick=function(e){e.stopPropagation();show(+b.dataset.i)}});
  s.querySelector(".u8all").onclick=function(e){e.stopPropagation();s.querySelectorAll(".u8lab").forEach(function(l){l.classList.add("on")})};
};
/* ranges: age-range bars on one axis */
R.ranges=function(s,o){var a=o.min,b=o.max,ticks=[];for(var t=a;t<=b;t++)ticks.push(t);
  function x(v){return (v-a)/(b-a)*100}
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u8rg">'+o.items.map(function(it,i){return '<div class="u8rr frag"><div class="u8rl">'+md(it.l)+'</div><div class="u8rt"><div class="u8rb" style="left:'+x(it.from)+'%;width:'+(x(it.to)-x(it.from))+'%;background:'+(it.c||H.COLORS[i%6])+'">'+esc(it.t||(it.from+"–"+it.to))+'</div></div></div>'}).join("")+
  '<div class="u8rr"><div class="u8rl"></div><div class="u8ax">'+ticks.map(function(t){return '<span style="left:'+x(t)+'%">'+t+'</span>'}).join("")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
/* trimesters: a 40-week bar split into segments, details appear in order */
R.trimesters=function(s,o){var T=o.total||40;
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u8tri">'+o.segs.map(function(g,i){return '<div class="u8seg" style="width:'+((g.to-g.from+1)/T*100)+'%;background:'+(g.c||H.COLORS[i])+'"><b>'+esc(g.t)+'</b><span>'+esc(g.w)+'</span></div>'}).join("")+'</div><div class="u8trd">'+o.segs.map(function(g){return '<div class="frag"><b>'+esc(g.t)+'</b>'+md(g.d)+'</div>'}).join("")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
/* path: numbered steps that light up one at a time, in rows of 4 */
R.path=function(s,o){if(o.dark)s.className+=" dark";
  s.innerHTML='<div class="kicker">'+esc(o.k||"Step by step")+'</div><h2>'+md(o.h)+'</h2><div class="u8path" style="grid-template-columns:repeat('+(o.cols||4)+',1fr)">'+o.steps.map(function(x,i){return '<div class="u8st frag"><i>'+(i+1)+'</i><b>'+md(x.t)+'</b><span>'+md(x.d||"")+'</span></div>'}).join("")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
/* spectrum: a green-to-red bar; tap each chip to place it (shows zone + why) */
R.spectrum=function(s,o){s.className+=" dark";var Z={h:["Healthy","#16a34a"],u:["Unhealthy","#eab308"],a:["Abusive","#dc2626"]};
  var zones=o.zones?'<div class="u8zones">'+o.zones.map(function(z){return '<div class="u8zone frag" style="--zc:'+Z[z.z][1]+'"><b>'+esc(Z[z.z][0])+'</b><p>'+md(z.d)+'</p></div>'}).join("")+'</div>':'';
  var chips=o.items?'<div class="u8chips" style="grid-template-columns:repeat('+(o.cols||2)+',1fr)">'+o.items.map(function(it,i){return '<button class="u8chip" data-i="'+i+'" style="--zc:'+Z[it.z][1]+'"><i>'+(i+1)+'</i><span>'+md(it.t)+'<small style="display:none"></small></span></button>'}).join("")+'</div>':'';
  s.innerHTML='<div class="kicker">'+esc(o.k||"The relationship spectrum")+'</div><h2>'+md(o.h)+'</h2><div class="u8sp"><div class="u8bar"><span style="left:3%">HEALTHY</span><span style="left:40%">UNHEALTHY</span><span style="right:3%">ABUSIVE</span>'+(o.items||[]).map(function(it,i){return '<b class="u8pin" data-i="'+i+'" style="left:'+it.x+'%"></b>'}).join("")+'</div>'+zones+chips+'</div>'+(o.cap?'<div class="cap" style="color:rgba(255,255,255,.7)">'+md(o.cap)+'</div>':'');
  s.querySelectorAll(".u8chip").forEach(function(b){b.onclick=function(e){e.stopPropagation();var i=+b.dataset.i,it=o.items[i];b.classList.add("done");
    var sm=b.querySelector("small");sm.style.display="block";sm.innerHTML='<b>'+esc(Z[it.z][0])+'.</b> '+md(it.why||"");
    s.querySelectorAll(".u8pin").forEach(function(p){p.classList.toggle("on",+p.dataset.i===i)})}});};
/* say3: a situation and its passive, aggressive and assertive versions, revealed in order */
R.say3=function(s,o){s.className+=" dark";var C3=[["Passive","#60a5fa"],["Aggressive","#ef4444"],["Assertive","#22c55e"]];
  s.innerHTML='<div class="kicker">'+esc(o.k||"Say it three ways")+'</div><h2>'+md(o.h)+'</h2><div class="u8sit">'+md(o.sit)+'</div><div class="u8s3">'+o.lines.map(function(l,i){return '<div class="frag" style="--zc:'+C3[i][1]+'"><b>'+C3[i][0]+'</b><q>'+md(l.q)+'</q><span>'+md(l.d)+'</span></div>'}).join("")+'</div>'+(o.cap?'<div class="cap" style="color:rgba(255,255,255,.7)">'+md(o.cap)+'</div>':'');};

/* signal: scenarios one at a time; class picks green (clear yes), yellow (unclear: stop and ask) or red (no) */
R.signal=function(s,o){s.className+=" dark";var L=o.L||[["g","Green: clear yes"],["y","Yellow: unclear, stop and ask"],["r","Red: no"]],i=0;
  s.innerHTML='<div class="kicker">'+esc(o.k||"Green, yellow or red?")+'</div><h2>'+md(o.h)+'</h2><div class="u8sg"><div><div class="u8sc"></div><div class="u8why"></div><div class="u8nav"><button class="pv">◀ Back</button><span class="ct"></span><button class="nx">Next scenario ▶</button></div></div><div class="u8lights">'+L.map(function(l){return '<button class="u8lt '+l[0]+'" data-c="'+l[0]+'">'+l[1]+'</button>'}).join("")+'</div></div>';
  var sc=s.querySelector(".u8sc"),wy=s.querySelector(".u8why"),ct=s.querySelector(".ct");
  function show(){var it=o.items[i];sc.innerHTML='<small>'+(o.unit||'SCENARIO')+' '+(i+1)+' OF '+o.items.length+'</small><span>'+md(it.t)+'</span>';wy.innerHTML="";ct.textContent=(i+1)+" / "+o.items.length;
    s.querySelectorAll(".u8lt").forEach(function(b){b.classList.remove("on","dim")});}
  s.querySelectorAll(".u8lt").forEach(function(b){b.onclick=function(e){e.stopPropagation();var it=o.items[i];
    s.querySelectorAll(".u8lt").forEach(function(x){x.classList.toggle("on",x.dataset.c===it.c);x.classList.toggle("dim",x.dataset.c!==it.c)});wy.innerHTML=md(it.why);}});
  s.querySelector(".pv").onclick=function(e){e.stopPropagation();if(i>0){i--;show()}};
  s.querySelector(".nx").onclick=function(e){e.stopPropagation();if(i<o.items.length-1){i++;show()}};
  show();};
/* metro: subway-map lines of help; tap a stop for details */
R.metro=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"Help map")+'</div><h2>'+md(o.h)+'</h2><div class="u8mw"><div class="u8metro">'+o.lines.map(function(l,li){return '<div class="u8ml frag" style="--c:'+l.c+'"><div class="u8mn"><b>'+md(l.name)+'</b><span>'+md(l.q||"")+'</span></div><div class="u8mt"><i class="u8mbar"></i>'+l.stops.map(function(st,si){return '<button class="u8ms" data-l="'+li+'" data-s="'+si+'"><i></i><span>'+md(st.t)+'</span></button>'}).join("")+'</div></div>'}).join("")+'</div><div class="u8md"><div class="u8mdk">'+esc(o.tap||"Tap a stop")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".u8md");
  s.querySelectorAll(".u8ms").forEach(function(b){b.onclick=function(e){e.stopPropagation();s.querySelectorAll(".u8ms").forEach(function(x){x.classList.remove("on")});b.classList.add("on");var l=o.lines[+b.dataset.l],st=l.stops[+b.dataset.s];d.innerHTML='<div class="u8mdl" style="color:'+l.c+'">'+md(l.name)+'</div><div class="u8mdt">'+md(st.t)+'</div><p>'+md(st.d||"")+'</p>';};});};
/* spectrum theme: every slide is dark */
Object.keys(R).forEach(function(k){var f=R[k];R[k]=function(s,o){f(s,o);if(/\bth-spectrum\b/.test(document.body.className)&&!/\bdark\b/.test(s.className))s.className+=" dark";};});
}]);
