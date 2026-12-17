/* Spanish reader: translates the page text in place using hand-made dictionaries (window.ES).
   Toggle button stores the choice in localStorage("health-lang") and reloads. */
(function(){
var LK="health-lang",lang="en";try{lang=localStorage.getItem(LK)||"en"}catch(e){}
var ES=window.ES||{};
function norm(s){return s.replace(/\s+/g," ").trim()}
var TPL={},VAL=new Set();
Object.keys(ES).forEach(function(k){var v=ES[k];VAL.add(norm(v));var n=0,t=k.replace(/\d+(?:[.,]\d+)*/g,function(){return "{"+(n++)+"}"});if(n){var m=0,tv=v.replace(/\d+(?:[.,]\d+)*/g,function(){return "{"+(m++)+"}"});if(m===n&&!TPL[t])TPL[t]=tv}});
function tr(s){
  if(!s)return null;if(ES[s]!==undefined)return ES[s];
  var nums=[],t=s.replace(/\d+(?:[.,]\d+)*/g,function(x){nums.push(x);return "{"+(nums.length-1)+"}"});
  if(nums.length&&TPL[t])return TPL[t].replace(/\{(\d+)\}/g,function(_,i){return nums[+i]});
  // greedy: longest translatable prefix at sentence boundaries, then the rest
  var b=[],re=/[.!?:](?=\s)/g,m;while((m=re.exec(s)))b.push(m.index+1);if(!b.length)return commas(s);b.push(s.length);
  var out=[],pos=0,ok=0;
  while(pos<s.length){var done=false;for(var j=b.length-1;j>=0;j--){if(b[j]<=pos)break;var seg=s.slice(pos,b[j]).trim();if(!seg)continue;var r=tr1(seg);if(r!=null){out.push(r);ok++;pos=b[j];done=true;break}}
    if(!done){var nx=b.filter(function(x){return x>pos})[0]||s.length,sg=s.slice(pos,nx).trim(),cm=commas(sg);if(cm!=null)ok++;out.push(cm!=null?cm:sg);pos=nx}
    while(pos<s.length&&s[pos]===" ")pos++;}
  if(ok&&ok<99)return out.join(" ");
  return null;
}
function commas(p){if(p.indexOf(", ")<0)return null;var a=p.split(", "),o=[];for(var i=0;i<a.length;i++){var r=tr1(a[i]);if(r==null)return null;o.push(r)}return o.join(", ")}
function tr1(p){if(ES[p]!==undefined)return ES[p];var nums=[],t=p.replace(/\d+(?:[.,]\d+)*/g,function(x){nums.push(x);return "{"+(nums.length-1)+"}"});if(nums.length&&TPL[t])return TPL[t].replace(/\{(\d+)\}/g,function(_,i){return nums[+i]});return null}
var INL={B:1,I:1,STRONG:1,EM:1,BR:1,CODE:1,SUP:1,SUB:1,U:1,SMALL:1};
var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,CANVAS:1,NOSCRIPT:1};
function simple(el){for(var c=el.firstChild;c;c=c.nextSibling){if(c.nodeType===1){if(!INL[c.tagName]||c.attributes.length||!simple(c))return false}}return true}
function keyOf(el){return norm(el.innerHTML.replace(/<br\s*\/?>/gi,"<br>"))}
function hasText(el){for(var c=el.firstChild;c;c=c.nextSibling)if(c.nodeType===3&&c.nodeValue.trim())return true;return false}
function doText(n){var raw=n.nodeValue,s=norm(raw);if(!s||VAL.has(s)||!/[A-Za-z]/.test(s))return;var r=tr(s);if(r!=null){var lead=raw.match(/^\s*/)[0],trail=raw.match(/\s*$/)[0];n.nodeValue=lead+r+trail}}
function walk(el){
  if(el.nodeType===3){doText(el);return}
  if(el.nodeType!==1||el.hasAttribute("data-no-es"))return;
  if(!SKIP[el.tagName]||el.tagName==="INPUT"||el.tagName==="TEXTAREA")["placeholder","title","aria-label"].forEach(function(a){var v=el.getAttribute(a);if(v){var r=tr(norm(v));if(r!=null)el.setAttribute(a,r)}});
  if(SKIP[el.tagName])return;
  if(el.firstElementChild&&hasText(el)&&simple(el)){var k=keyOf(el);if(VAL.has(k))return;var rk=tr1(k);if(rk!=null){el.innerHTML=rk;return}}
  for(var c=el.firstChild;c;){var nx=c.nextSibling;walk(c);c=nx}
}
window.I18N={lang:lang,tr:function(s){return lang==="es"?(tr(norm(s))||s):s}};
if(lang==="es"){
  document.documentElement.lang="es";
  var fill=CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText=function(t){var a=[].slice.call(arguments);if(typeof t==="string"){var r=tr(norm(t));if(r!=null)a[0]=r}return fill.apply(this,a)};
  var busy=false,mo=new MutationObserver(function(list){if(busy)return;busy=true;list.forEach(function(m){var pe=m.target.nodeType===1?m.target:m.target.parentNode;if(pe&&pe.closest&&pe.closest("[data-no-es]"))return;if(m.type==="characterData")doText(m.target);else m.addedNodes.forEach(function(n){walk(n.nodeType===3?n:n.parentNode&&n.parentNode.nodeType===1&&n.parentNode.firstElementChild&&simple(n.parentNode)&&hasText(n.parentNode)?n.parentNode:n)})});mo.takeRecords();busy=false});
  mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true});
  document.addEventListener("DOMContentLoaded",function(){walk(document.body);if(document.title){var r=tr(norm(document.title));if(r)document.title=r}});
}
function btn(){var b=document.createElement("button");b.id="langbtn";b.setAttribute("data-no-es","");
  b.textContent=lang==="es"?"English":"Español";b.title=lang==="es"?"Switch to English":"Leer en español";
  b.style.cssText="position:fixed;left:12px;bottom:12px;z-index:99999;padding:8px 14px;border-radius:999px;border:2px solid #1d3557;background:#fff;color:#1d3557;font:700 14px 'Libre Franklin',Arial,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2)";
  b.onclick=function(e){e&&e.stopPropagation();try{localStorage.setItem(LK,lang==="es"?"en":"es")}catch(x){}location.reload()};
  var c=document.getElementById("ctl");if(c){var o=c.querySelector("button:last-child")||c.querySelector("button");b.style.cssText="";b.className=o?o.className:"";c.appendChild(b);return}
  document.body.appendChild(b)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(btn,0)});else btn();
})();
