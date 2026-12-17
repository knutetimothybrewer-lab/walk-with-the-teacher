/* Unit 7 renderers. Load after deck.js: <script src="deck.js"></script><script src="u7.js"></script> */
(function(){
"use strict";
var R=window.DECK_R,H=window.DECK_H;if(!R||!H)return;var esc=H.esc,md=H.md;
function stop(e){e.stopPropagation()}

/* Periodic table of food: o.tiles=[{sy,nm,n,cg,c,job,foods,fact}] */
R.elements=function(s,o){if(o.dark)s.className+=" dark";
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7el"><div class="u7tiles">'+o.tiles.map(function(t,i){return '<button class="u7t" data-i="'+i+'" style="background:'+t.c+'"><div class="n">'+(i+1)+'</div><div class="cg">'+esc(t.cg||"")+'</div><div class="sy">'+esc(t.sy)+'</div><div class="nm">'+esc(t.nm)+'</div></button>'}).join("")+'</div><div class="u7d"><div class="hint">'+esc(o.tap||"Tap an element to see what it does.")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".u7d");
  s.querySelectorAll(".u7t").forEach(function(b){b.onclick=function(e){stop(e);s.querySelectorAll(".u7t").forEach(function(x){x.classList.remove("on")});b.classList.add("on");var t=o.tiles[+b.dataset.i];
    d.innerHTML='<h3 style="color:'+t.c+'">'+esc(t.nm)+'</h3><div class="row"><b>'+esc(o.l1||"Its job")+'</b><span>'+md(t.job)+'</span></div><div class="row"><b>'+esc(o.l2||"Find it in")+'</b><span>'+md(t.foods)+'</span></div>'+(t.fact?'<div class="row"><b>'+esc(o.l3||"Teen fact")+'</b><span>'+md(t.fact)+'</span></div>':'');};});};

/* Upside-down pyramid (2025-2030) with a MyPlate (2011-2026) toggle. o.layers=[{t,d,w,c,info}], o.plate=[{t,c}] */
R.pyramid=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7py"><div><div class="u7sw"><button class="on" data-v="p">'+esc(o.newl||"2026 pyramid")+'</button><button data-v="m">'+esc(o.oldl||"MyPlate (2011-2026)")+'</button></div><div class="u7view"></div></div><div class="u7d"><div class="hint">'+esc(o.tap||"Tap a layer.")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var v=s.querySelector(".u7view"),d=s.querySelector(".u7d");
  function pyr(){v.innerHTML='<div class="u7tri">'+o.layers.map(function(l,i){return '<button class="u7lay" data-i="'+i+'" style="width:'+l.w+'%;background:'+l.c+'">'+esc(l.t)+'<small>'+esc(l.d)+'</small></button>'}).join("")+'</div>';
    v.querySelectorAll(".u7lay").forEach(function(b){b.onclick=function(e){stop(e);v.querySelectorAll(".u7lay").forEach(function(x){x.classList.remove("on")});b.classList.add("on");var l=o.layers[+b.dataset.i];d.innerHTML='<h3 style="color:'+l.c+'">'+esc(l.t)+'</h3><p>'+md(l.info)+'</p>'}});
    d.innerHTML='<div class="hint">'+esc(o.tap||"Tap a layer.")+'</div>';}
  function plate(){var P=o.plate;v.innerHTML='<div class="u7plate" style="background:conic-gradient('+P.map(function(p,i){return p.c+' '+p.a0+'% '+p.a1+'%'}).join(",")+')">'+P.map(function(p){return '<i style="left:'+p.x+'%;top:'+p.y+'%">'+esc(p.t)+'</i>'}).join("")+'</div>';d.innerHTML='<p>'+md(o.plateInfo||"")+'</p>';}
  s.querySelectorAll(".u7sw button").forEach(function(b){b.onclick=function(e){stop(e);s.querySelectorAll(".u7sw button").forEach(function(x){x.classList.toggle("on",x===b)});b.dataset.v==="p"?pyr():plate()}});
  pyr();};

/* Two columns: agree vs. debate. o.cols=[{t,c,items}] */
R.agree=function(s,o){if(o.dark)s.className+=" dark";
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7ad">'+o.cols.map(function(c){return '<div style="background:'+c.bg+';color:'+(c.ink||"#fff")+'"><h3>'+esc(c.t)+'</h3><ul>'+c.items.map(function(x){return '<li class="frag">'+md(x)+'</li>'}).join("")+'</ul></div>'}).join("")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};

/* Urine color hydration chart. o.shades=[{c,l}] */
R.hydrate=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7pee">'+o.shades.map(function(x){return '<div style="background:'+x.c+'">'+esc(x.l)+'</div>'}).join("")+'</div><ul class="pts">'+o.pts.map(function(p){return '<li class="frag">'+md(p)+'</li>'}).join("")+'</ul>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');};
})();
