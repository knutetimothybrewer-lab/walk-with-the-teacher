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
