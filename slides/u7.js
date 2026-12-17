/* Unit 7 renderers. Load after deck.js: <script src="deck.js"></script><script src="u7.js"></script> */
(function(){
"use strict";
var R=window.DECK_R,H=window.DECK_H;if(!R||!H)return;var esc=H.esc,md=H.md;
function stop(e){e.stopPropagation()}
function T(x){return window.I18N?window.I18N.tr(x):x}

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

/* Interactive Nutrition Facts label. o.rows=[{t,v,c,info}] c: "big"|"cal"|"thick"|"ind"|"ind2"|"thin"; o.ingr, o.ingrInfo */
R.label=function(s,o){if(o.dark)s.className+=" dark";
  var rows=o.rows.map(function(r,i){return '<button class="u7lr '+(r.c||"")+(r.info?" tap":"")+'" data-i="'+i+'"><span>'+md(r.t)+'</span><b>'+md(r.v||"")+'</b></button>'}).join("");
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7lab"><div><div class="u7nf"><div class="nft">Nutrition Facts</div>'+rows+'<div class="nfdv">'+md(o.foot||"")+'</div></div></div><div>'+(o.ingr?'<button class="u7ing tap" data-i="-1">'+md(o.ingr)+'</button>':'')+'<div class="u7d"><div class="hint">'+esc(o.tap||"Tap a line on the label.")+'</div></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".u7d");
  s.querySelectorAll(".tap").forEach(function(b){b.onclick=function(e){stop(e);s.querySelectorAll(".tap").forEach(function(x){x.classList.remove("on")});b.classList.add("on");var i=+b.dataset.i,r=i<0?{t:o.ingrT||"Ingredients",info:o.ingrInfo}:o.rows[i];
    d.innerHTML='<h3>'+md(r.h||r.t)+'</h3><p>'+md(r.info)+'</p>'}});};

/* Sugar-cube stack: tap a drink, cubes drop in (4 g each). o.items=[{l,e,g,d}], o.limit grams per meal */
R.cubes=function(s,o){if(o.dark)s.className+=" dark";var LIM=o.limit||10;
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7cb"><div class="u7dr">'+o.items.map(function(it,i){return '<button data-i="'+i+'"><span class="e">'+esc(it.e||"")+'</span>'+md(it.l)+'</button>'}).join("")+'</div><div class="u7st"><div class="u7pile"></div><div class="u7cr"></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var pile=s.querySelector(".u7pile"),cr=s.querySelector(".u7cr"),tm=[];
  cr.innerHTML='<div class="hint">'+esc(o.tap||"Tap a drink to stack its added sugar.")+'</div>';s.querySelector(".u7st").insertAdjacentHTML("beforeend",'<div class="u7leg"><i class="u7cube"></i> '+esc(o.legOk||"within one meal's 10 g")+' &nbsp; <i class="u7cube over"></i> '+esc(o.legOver||"over the 10 g meal limit")+'</div>');
  s.querySelectorAll(".u7dr button").forEach(function(b){b.onclick=function(e){stop(e);tm.forEach(clearTimeout);tm=[];s.querySelectorAll(".u7dr button").forEach(function(x){x.classList.toggle("on",x===b)});
    var it=o.items[+b.dataset.i],n=Math.round(it.g/4);pile.innerHTML='';
    for(var k=0;k<n;k++)(function(k){tm.push(setTimeout(function(){var c=document.createElement("i");c.className="u7cube"+(k*4>=LIM?" over":"");c.style.left=(k%6)*36+"px";c.style.bottom=Math.floor(k/6)*34+"px";pile.appendChild(c)},90*k))})(k);
    var meals=it.g/LIM;cr.innerHTML='<div class="big">'+it.g+' g</div><div class="row"><b>'+n+'</b> '+esc(o.cubeL||"sugar cubes")+' · '+esc(o.tspL||"about the same number of teaspoons")+'</div><div class="row">'+(it.g>LIM?'<b>'+(Math.round(meals*10)/10)+'×</b> '+esc(o.mealL||"one meal's limit"):esc(o.okL||"Under one meal's limit"))+'</div><p>'+md(it.d||"")+'</p>';}});};

/* Caffeine bars with a limit line. o.items=[{l,e,mg,d}], o.limit, o.max */
R.caff=function(s,o){s.className+=" dark";var MX=o.max||250,L=o.limit||100;
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7cf"><div class="u7cfl"><div class="u7cfline" style="left:calc(250px + (100% - 250px) * '+(L/MX)+')"><span>'+esc(o.limL||"Teen limit")+'</span></div>'+o.items.map(function(it,i){return '<button class="u7cfr" data-i="'+i+'"><span class="n">'+esc(it.e||"")+' '+md(it.l)+'</span><span class="t"><span class="f'+(it.mg>L?' over':'')+'" data-w="'+(it.mg/MX*100)+'"><b>'+it.mg+' mg</b></span></span></button>'}).join("")+'</div><div class="u7d"><div class="hint">'+esc(o.tap||"Tap a drink.")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".u7d");
  s.querySelectorAll(".u7cfr").forEach(function(b){b.onclick=function(e){stop(e);s.querySelectorAll(".u7cfr").forEach(function(x){x.classList.remove("on")});b.classList.add("on");var it=o.items[+b.dataset.i];d.innerHTML='<h3>'+it.mg+' mg</h3><p><b>'+md(it.l)+'</b></p><p>'+md(it.d||"")+'</p>'}});
  s._enter=function(){s.querySelectorAll(".u7cfr .f").forEach(function(f,i){f.style.width="0";setTimeout(function(){f.style.width=f.dataset.w+"%"},150+i*250)})};};

/* Activity rings (week). o.goals=[{l,max,c}] x3, o.items=[{l,e,add:[a,b,c],d}]; each tap adds one day (max 7). */
R.rings=function(s,o){s.className+=" dark";var G=o.goals,wk=[],DN=o.dayN||["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  var R0=[112,84,56];
  function svg(){var c='<svg viewBox="0 0 260 260" class="u7rg">';G.forEach(function(g,i){var r=R0[i],C=2*Math.PI*r;c+='<circle cx="130" cy="130" r="'+r+'" fill="none" stroke="'+g.c+'" stroke-opacity=".22" stroke-width="22"/><circle class="u7arc" data-i="'+i+'" cx="130" cy="130" r="'+r+'" fill="none" stroke="'+g.c+'" stroke-width="22" stroke-linecap="round" stroke-dasharray="0 '+C+'" transform="rotate(-90 130 130)"/>'});return c+'</svg>';}
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7rw"><div class="u7ra">'+o.items.map(function(it,i){return '<button data-i="'+i+'"><span class="e">'+esc(it.e||"")+'</span>'+md(it.l)+'</button>'}).join("")+'<button class="u7rr">↺ '+esc(o.resetL||"Start the week over")+'</button></div><div class="u7rc">'+svg()+'<div class="u7rl">'+G.map(function(g,i){return '<div><i style="background:'+g.c+'"></i><span>'+esc(g.l)+'</span> <b data-g="'+i+'">0 / '+g.max+'</b></div>'}).join("")+'</div></div><div class="u7rd"><div class="u7wk"></div><div class="hint">'+esc(o.tap||"Tap an activity to add it as one day of your week.")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var hint=s.querySelector(".u7rd .hint"),wkd=s.querySelector(".u7wk");
  function draw(){var tot=[0,0,0];wk.forEach(function(k){o.items[k].add.forEach(function(v,i){tot[i]+=v})});
    s.querySelectorAll(".u7arc").forEach(function(a){var i=+a.dataset.i,r=R0[i],C=2*Math.PI*r,f=Math.min(tot[i]/G[i].max,1);a.setAttribute("stroke-dasharray",(f*C)+" "+C);a.style.opacity=f>0?1:0});
    s.querySelectorAll("[data-g]").forEach(function(b){var i=+b.dataset.g;b.textContent=Math.min(tot[i],G[i].max)+" / "+G[i].max+(tot[i]>=G[i].max?" ✓":"")});
    wkd.innerHTML=DN.map(function(d,i){var k=wk[i];return '<span class="'+(k===undefined?"":"on")+'"><b>'+esc(d)+'</b>'+(k===undefined?"":esc(o.items[k].e||""))+'</span>'}).join("");}
  s.querySelectorAll(".u7ra button[data-i]").forEach(function(b){b.onclick=function(e){stop(e);if(wk.length>=7){hint.innerHTML=esc(o.fullL||"Your week is full. Start the week over to try a different mix.");return}var k=+b.dataset.i,it=o.items[k];wk.push(k);draw();hint.innerHTML='<b>'+md(it.l)+'</b><br>'+md(it.d||"")}});
  s.querySelector(".u7rr").onclick=function(e){stop(e);wk=[];draw();hint.textContent=o.tap||"Tap an activity to add it as one day of your week."};
  draw();};

/* Effort scale 1-10 with talk test. o.levels=[{n:[lo,hi],l,talk,ex,c}] */
R.rpe=function(s,o){s.className+=" dark";
  var btn=[];for(var n=1;n<=10;n++){var lv=o.levels.filter(function(L){return n>=L.n[0]&&n<=L.n[1]})[0];btn.push('<button data-n="'+n+'" style="--c:'+lv.c+';height:'+(40+n*24)+'px">'+n+'</button>')}
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7rp"><div class="u7rb">'+btn.join("")+'</div><div class="u7d"><div class="hint">'+esc(o.tap||"Tap a number.")+'</div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".u7d");
  s.querySelectorAll(".u7rb button").forEach(function(b){b.onclick=function(e){stop(e);var n=+b.dataset.n,L=o.levels.filter(function(L){return n>=L.n[0]&&n<=L.n[1]})[0];s.querySelectorAll(".u7rb button").forEach(function(x){x.classList.toggle("on",x===b)});
    d.innerHTML='<h3 style="color:'+L.c+'">'+n+' · '+md(L.l)+'</h3><p><b>'+md(L.talk)+'</b></p><p>'+md(L.ex||"")+'</p>'}});};

/* Influencer feed: o.posts=[{u,e,bg,cap,likes,tag,who,d}] tap a post to see behind it */
R.feed=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7fd">'+o.posts.map(function(p,i){return '<button class="u7po" data-i="'+i+'"><div class="u7ph"><span class="u7av" style="background:'+(p.bg||"#dd2a7b")+'">'+esc((p.u||"?").charAt(0).toUpperCase())+'</span><b>'+esc(p.u)+'</b>'+(p.v?'<span class="u7vf">✓</span>':'')+'</div><div class="u7pi" style="background:'+(p.bg||"#dd2a7b")+'"><span>'+esc(p.e||"")+'</span></div><div class="u7pc"><span class="u7lk">♥ '+esc(p.likes||"")+'</span><span>'+md(p.cap)+'</span></div><div class="u7bk"><div class="u7bt">'+esc(T(o.behind||"BEHIND THE POST"))+'</div><h3>'+md(p.tag)+'</h3><p class="u7who">'+md(p.who)+'</p><p>'+md(p.d)+'</p></div></button>'}).join("")+'</div><div class="hint">'+esc(o.tap||"Tap a post to see what's behind it.")+'</div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  s.querySelectorAll(".u7po").forEach(function(b){b.onclick=function(e){stop(e);b.classList.toggle("rev")}});};

/* Package front vs. back: o.box={name,e,bg,claims:[{t,d}]} tap a claim to see the back */
R.pkg=function(s,o){var B=o.box;
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7pk"><div class="u7bx" style="background:'+(B.bg||"#ff922b")+'"><div class="u7bn">'+md(B.name)+'</div><div class="u7be">'+esc(B.e||"")+'</div>'+B.claims.map(function(c,i){return '<button class="u7cl c'+(i%4)+'" data-i="'+i+'">'+md(c.t)+'</button>'}).join("")+'</div><div class="u7tr"><div class="u7bt">'+esc(T(o.backL||"THE BACK OF THE BOX"))+'</div><div class="u7td"><div class="hint">'+esc(o.tap||"Tap a claim on the front of the box.")+'</div></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var d=s.querySelector(".u7td");
  s.querySelectorAll(".u7cl").forEach(function(b){b.onclick=function(e){stop(e);var c=B.claims[+b.dataset.i];s.querySelectorAll(".u7cl").forEach(function(x){x.classList.toggle("on",x===b)});b.classList.add("seen");d.innerHTML='<h3>'+md(c.t)+'</h3><p>'+md(c.d)+'</p>'}});};

/* Transit map: o.lines=[{l,c,stops:[{n,d}]}] tap a station */
R.transit=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7tm">'+o.lines.map(function(L,li){return '<div class="u7tl"><div class="u7tn" style="background:'+L.c+'">'+md(L.l)+'</div><div class="u7tt" style="--lc:'+L.c+'">'+L.stops.map(function(st,si){return '<button class="u7ts" data-l="'+li+'" data-s="'+si+'"><i></i><span>'+md(st.n)+'</span></button>'}).join("")+'</div></div>'}).join("")+'</div><div class="u7ti"><div class="hint">'+esc(o.tap||"Tap a station.")+'</div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var box=s.querySelector(".u7ti");
  s.querySelectorAll(".u7ts").forEach(function(b){b.onclick=function(e){stop(e);var L=o.lines[+b.dataset.l],st=L.stops[+b.dataset.s];s.querySelectorAll(".u7ts").forEach(function(x){x.classList.toggle("on",x===b)});b.classList.add("seen");box.style.borderColor=L.c;box.innerHTML='<h3>'+md(st.n)+'</h3><p>'+md(st.d)+'</p>'}});};

/* SMART goal fixer: o.start, o.steps=[{l,w,q,goal,why}] tap a letter tab to rebuild the goal */
R.smart=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2><div class="u7sm"><div class="u7tabs">'+o.steps.map(function(t,i){return '<button class="u7tab c'+i+'" data-i="'+i+'"><b>'+esc(t.l)+'</b><span>'+esc(t.w)+'</span></button>'}).join("")+'</div><div class="u7pg"><div class="u7old"><span>'+esc(T(o.startL||"First try"))+'</span><s>'+md(o.start)+'</s></div><div class="u7new"><div class="u7gl"><span class="hint">'+esc(o.tap||"Tap S, then M, A, R and T.")+'</span></div></div><div class="u7why"></div></div></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var g=s.querySelector(".u7gl"),w=s.querySelector(".u7why");
  s.querySelectorAll(".u7tab").forEach(function(b){b.onclick=function(e){stop(e);var i=+b.dataset.i,t=o.steps[i];s.querySelectorAll(".u7tab").forEach(function(x,j){x.classList.toggle("on",j===i);if(j<=i)x.classList.add("seen")});
    g.innerHTML='<i>'+esc(t.l)+'</i> <span>'+md(t.goal)+'</span>';w.innerHTML='<b>'+md(t.q)+'</b> <span>'+md(t.why)+'</span>'}});};

/* Habit tracker week: o.days=[{d,food,move}] tap a day to check it off */
R.week=function(s,o){
  s.innerHTML='<div class="kicker">'+esc(o.k||"")+'</div><h2>'+md(o.h)+'</h2>'+(o.goal?'<div class="u7wg"><span>'+esc(T(o.goalL||"Goal"))+'</span> '+md(o.goal)+'</div>':'')+'<div class="u7pw">'+o.days.map(function(d,i){return '<button class="u7dy" data-i="'+i+'"><div class="u7dn">'+esc(d.d)+'</div><div class="u7chk"></div><div class="u7dl"><small>'+esc(T(o.foodL||"Food"))+'</small><span>'+md(d.food)+'</span></div><div class="u7dl"><small>'+esc(T(o.moveL||"Move"))+'</small><span>'+md(d.move)+'</span></div></button>'}).join("")+'</div><div class="u7wb"><div class="u7wm"><i></i></div><b class="u7wn">0 / '+o.days.length+'</b></div><div class="u7wt"><span class="hint">'+esc(o.tap||"Tap a day to check it off.")+'</span></div>'+(o.cap?'<div class="cap">'+md(o.cap)+'</div>':'');
  var bar=s.querySelector(".u7wm i"),n=s.querySelector(".u7wn"),tip=s.querySelector(".u7wt");
  s.querySelectorAll(".u7dy").forEach(function(b){b.onclick=function(e){stop(e);b.classList.toggle("done");var k=s.querySelectorAll(".u7dy.done").length;bar.style.width=(100*k/o.days.length)+"%";n.textContent=k+" / "+o.days.length;
    var t=(o.tips||[]).filter(function(x){return k>=x.at}).pop();if(t)tip.innerHTML='<span>'+md(t.t)+'</span>'}});};
})();
