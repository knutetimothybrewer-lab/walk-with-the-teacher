/* Unit 6 (Injury Prevention) slide renderers. Load before deck.js. */
(window.DECK_PLUGINS=window.DECK_PLUGINS||[]).push(function(R,h){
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
});
