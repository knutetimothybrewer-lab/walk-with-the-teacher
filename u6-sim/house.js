/* Unit 6 Day 4: house-at-night drawing shared by the deck (slides/u6.js "hazards") and the Hazard Hunt sim.
   U6House.svg(spots) returns SVG markup (viewBox 0 0 900 520); each spot is {x,y,e} and gets class "spot" + data-i. */
(function(){
var SPOTS=[
 {x:250,y:178,e:"🚨",t:"Dead smoke alarm",d:"Almost 3 in 5 home fire deaths happen where there’s no smoke alarm or it doesn’t work. Test alarms every month and replace them every 10 years."},
 {x:150,y:300,e:"🔌",t:"Overloaded power strip",d:"Too many plugs, and cords under a bed or rug, can overheat. Plug big things into the wall. Keep chargers off the bed."},
 {x:690,y:292,e:"💊",t:"Pills on the counter",d:"Keep medicines locked up and in their own bottles. Poison Control: 1-800-222-1222, free, 24/7."},
 {x:790,y:296,e:"🛁",t:"Tub left full",d:"Young children can drown in a few inches of water, in seconds. Empty tubs and buckets, and never leave a child alone in water."},
 {x:488,y:262,e:"🧸",t:"Clutter on the stairs",d:"Falls are the top cause of injury ER visits. Keep stairs clear and well lit, and use the railing."},
 {x:470,y:432,e:"🍳",t:"Pan left on the stove",d:"Cooking is the #1 cause of home fires. Stay in the kitchen when you fry or boil. For a grease fire, slide a lid on it and turn off the heat. Never use water."},
 {x:120,y:446,e:"🔥",t:"Space heater by the curtains",d:"Keep heaters at least 3 feet from anything that can burn. Turn them off when you leave the room or go to sleep."},
 {x:300,y:404,e:"⚠️",t:"Unlocked gun in the closet",d:"Guns should be stored unloaded and locked, with ammunition locked separately. If you find a gun, don’t touch it. Leave and tell an adult."},
 {x:745,y:452,e:"🚗",t:"Car running in the garage",d:"Carbon monoxide (CO) has no color or smell. Never run a car or generator in a garage, even with the door open. Put CO alarms near bedrooms."}];
function svg(spots){spots=spots||SPOTS;
 var stars="";for(var i=0;i<26;i++){stars+='<circle cx="'+((i*137)%900)+'" cy="'+((i*53)%120+6)+'" r="'+(i%3?1.2:2)+'" fill="#fff" opacity=".7"/>'}
 var win=function(x,y){return '<rect x="'+x+'" y="'+y+'" width="44" height="54" rx="4" fill="#ffd166" opacity=".85"/><line x1="'+(x+22)+'" y1="'+y+'" x2="'+(x+22)+'" y2="'+(y+54)+'" stroke="#14213d" stroke-width="3"/>'};
 var lab=function(x,y,t){return '<text x="'+x+'" y="'+y+'" fill="#a9d6f5" font-size="17" font-weight="700" font-family="Space Grotesk,Arial,sans-serif">'+t+'</text>'};
 var s='<svg viewBox="0 0 900 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="House at night">'+
 '<rect width="900" height="520" fill="#0b1428"/>'+stars+'<circle cx="820" cy="52" r="26" fill="#ffe8a3"/><circle cx="832" cy="44" r="24" fill="#0b1428"/>'+
 '<rect x="0" y="508" width="900" height="12" fill="#1d3b2a"/>'+
 '<polygon points="50,152 450,24 850,152" fill="#25406e" stroke="#0b1428" stroke-width="4"/>'+
 '<rect x="60" y="150" width="780" height="360" fill="#1d2d50" stroke="#0b1428" stroke-width="6"/>'+
 '<line x1="60" y1="330" x2="840" y2="330" stroke="#0b1428" stroke-width="8"/>'+
 '<line x1="420" y1="150" x2="420" y2="330" stroke="#0b1428" stroke-width="6"/><line x1="560" y1="150" x2="560" y2="330" stroke="#0b1428" stroke-width="6"/>'+
 '<line x1="380" y1="330" x2="380" y2="510" stroke="#0b1428" stroke-width="6"/><line x1="640" y1="330" x2="640" y2="510" stroke="#0b1428" stroke-width="6"/>'+
 '<g stroke="#a9d6f5" stroke-width="3" opacity=".6">'+[0,1,2,3,4,5,6,7].map(function(k){var x=430+k*16,y=318-k*22;return '<line x1="'+x+'" y1="'+y+'" x2="'+(x+20)+'" y2="'+y+'"/>'}).join("")+'</g>'+
 '<rect x="80" y="262" width="150" height="40" rx="8" fill="#8338ec" opacity=".7"/><rect x="80" y="250" width="40" height="22" rx="6" fill="#e6e6f0"/>'+
 win(320,200)+win(600,200)+win(200,380)+
 '<rect x="740" y="250" width="90" height="40" rx="18" fill="#e6e6f0" opacity=".9"/>'+
 '<rect x="660" y="300" width="70" height="30" fill="#4a5a7a"/>'+
 '<rect x="420" y="440" width="100" height="70" fill="#4a5a7a"/><rect x="540" y="400" width="90" height="110" fill="#5a6a8a"/>'+
 '<rect x="80" y="400" width="18" height="110" fill="#e63946" opacity=".6"/><rect x="180" y="460" width="150" height="48" rx="10" fill="#2a6f97"/>'+
 '<rect x="270" y="360" width="60" height="148" fill="#14213d" stroke="#a9d6f5" stroke-width="2"/>'+
 '<rect x="655" y="350" width="175" height="158" fill="#0f1a30" stroke="#a9d6f5" stroke-width="2" stroke-dasharray="6 6"/>'+
 '<rect x="850" y="400" width="34" height="80" rx="6" fill="#ffd166" opacity=".25"/>'+
 lab(74,176,"Bedroom")+lab(574,176,"Bathroom")+lab(432,176,"Stairs")+lab(74,356,"Living room")+lab(394,356,"Kitchen")+lab(660,374,"Garage");
 spots.forEach(function(p,i){s+='<g class="spot" data-i="'+i+'" tabindex="0"><circle cx="'+p.x+'" cy="'+p.y+'" r="27" fill="rgba(255,183,3,.18)" stroke="#ffb703" stroke-width="3" class="ring"/><text x="'+p.x+'" y="'+(p.y+10)+'" text-anchor="middle" font-size="28">'+p.e+'</text></g>'});
 return s+'</svg>';}
window.U6House={SPOTS:SPOTS,svg:svg};
})();
