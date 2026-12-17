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
}]);
