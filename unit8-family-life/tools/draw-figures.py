"""Draws the two Unit 8 anatomy figures as SVG (original artwork, no third-party images).
Usage: python3 tools/draw-figures.py assets
Marker positions live in content/figures.js, content/items.json, slides/unit8-day1.html and unit8-day1-body-lab/index.html;
if a leader() line moves here, move the marker in all four. Never name a labeled structure in the title, desc or text."""
import math,random,sys
OUT=sys.argv[1]
def f(v): return ('%.1f'%v).rstrip('0').rstrip('.')
def P(pts,close=False):
    """smooth Catmull-Rom path"""
    n=len(pts);g=(lambda i:pts[i%n]) if close else (lambda i:pts[max(0,min(n-1,i))])
    d='M%s %s'%(f(pts[0][0]),f(pts[0][1]))
    for i in range(n if close else n-1):
        a,b,c,e=g(i-1),g(i),g(i+1),g(i+2)
        d+='C%s %s %s %s %s %s'%tuple(f(v) for v in (b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]))
    return d+('Z' if close else '')
def sample(pts,k=10):
    out=[];n=len(pts)
    for i in range(n-1):
        a,b,c,e=[pts[max(0,min(n-1,j))] for j in (i-1,i,i+1,i+2)]
        for s in range(k):
            t=s/k;out.append(tuple(.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-e[m])*t*t+(-a[m]+3*b[m]-3*c[m]+e[m])*t**3) for m in range(len(b))))
    return out+[pts[-1]]
def taper(pts,scale=1,off=0,k=5):
    """pts=(x,y,halfwidth) -> outline of a tube of varying width"""
    s=sample(pts,k);L=[];R=[]
    for i,p in enumerate(s):
        a=s[max(0,i-1)];b=s[min(len(s)-1,i+1)];dx,dy=b[0]-a[0],b[1]-a[1];m=math.hypot(dx,dy) or 1
        nx,ny=-dy/m,dx/m;w=p[2]*scale;o=p[2]*off
        L.append((p[0]+nx*(w+o),p[1]+ny*(w+o)));R.append((p[0]-nx*(w-o),p[1]-ny*(w-o)))
    return P(L+R[::-1],True)
def ln(d,c,w,o=1,x=''): return '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round" opacity="%s" %s/>'%(d,c,w,o,x)
def fl(d,c,s='none',w=0,x=''): return '<path d="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round" %s/>'%(d,c,s,w,x)
def leader(x1,y1,x2,y2):
    p='M%s %sL%s %s'%(x1,y1,x2,y2)
    return ln(p,'#fff',3.6,.85)+ln(p,'#24323a',1.3)+'<circle cx="%s" cy="%s" r="2.5" fill="#24323a" stroke="#fff" stroke-width=".9"/>'%(x2,y2)
HEAD='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 380" role="img" aria-labelledby="t d">\n<title id="t">%s</title>\n<desc id="d">%s</desc>\n'
BLUR='<filter id="b1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.3"/></filter><filter id="b3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5"/></filter><filter id="b8" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>'
def grad(i,a,b,c,x='x1="0" y1="0" x2="0" y2="1"'):
    return '<linearGradient id="%s" %s><stop offset="0" stop-color="%s"/><stop offset=".5" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>'%(i,x,a,b,c)
def rad(i,a,b,c,x='cx=".38" cy=".3" r=".8"'):
    return '<radialGradient id="%s" %s><stop offset="0" stop-color="%s"/><stop offset=".55" stop-color="%s"/><stop offset="1" stop-color="%s"/></radialGradient>'%(i,x,a,b,c)
CAP='<text x="14" y="368" font-family="system-ui, sans-serif" font-size="12" fill="#4a5a62">%s</text>\n</svg>\n'

def female():
    rnd=random.Random(4);o=[]
    o.append(HEAD%('Female reproductive system, front view (simplified medical illustration)','A front-view medical illustration, partly cut open. A pear-shaped organ with thick muscular walls sits in the center with a narrow neck at its lower end. A curved tube leaves each upper corner and ends in a fringe beside a small, almond-shaped organ on each side. A tube with ridged walls leads downward below the narrow neck.'))
    o.append('<defs>'+BLUR+rad('bg','#fffaf5','#fdf1e8','#f6e2d6','cx=".5" cy=".45" r=".75"')
      +grad('lig','#f3c0b0','#eeb0a2','#e9a698')+rad('myo','#eb9a88','#d97866','#b95648','cx=".42" cy=".28" r=".85"')
      +grad('endo','#a92f38','#b93c43','#c4545a')+grad('vag','#d9776c','#e08d80','#d47c70')
      +rad('ov','#fff6e6','#f0d9b8','#cfa27c')+rad('ovc','#fbe6cf','#f1cbab','#d99c80')
      +grad('tube','#f3aa98','#de7d6c','#c1604f')+rad('fol','#fffdf4','#f8dfa6','#dda75c')
      +'<clipPath id="cu"><path d="%s"/></clipPath></defs>\n'%UT)
    o.append('<rect width="420" height="380" fill="url(#bg)"/>')
    # supporting tissue on both sides
    side=[]
    side.append(fl(P([(244,122),(280,112),(325,108),(362,122),(366,150),(352,188),(318,214),(276,226),(238,228),(232,190)],True),'url(#lig)','#d08c7c',.8,'opacity=".62"'))
    for a,b in [((246,170),(340,196)),((242,190),(312,212)),((252,150),(318,168)),((262,130),(330,140))]:
        m=((a[0]+b[0])/2,(a[1]+b[1])/2+6);side.append(ln(P([a,m,b]),'#c97b6c',.7,.45))
    # small vessels
    side.append(ln(P([(236,214),(262,200),(290,192),(318,190)]),'#b8444a',1.3,.55)); side.append(ln(P([(238,219),(264,206),(292,198),(320,195)]),'#6f7fb4',1.3,.5))
    side.append(ln(P([(262,201),(268,180),(282,160)]),'#b8444a',.9,.45)); side.append(ln(P([(290,192),(298,170),(312,152)]),'#b8444a',.9,.45))
    # ligament from organ to almond-shaped organ
    side.append(ln(P([(247,140),(280,158),(322,176)]),'#b06a58',6.4)); side.append(ln(P([(247,140),(280,158),(322,176)]),'#eab49f',4.6)); side.append(ln(P([(248,139),(280,156.6),(320,174)]),'#fbdccd',1.3,.8))
    # tube
    T=[(246,117,5.2),(272,106,4.6),(298,98,5),(326,93,7),(352,97,9),(371,113,10),(376,133,11),(369,150,13)]
    o1=side
    # fringe behind
    def fringe(cx,cy,ang,n,spread,L,seed,dark):
        r=random.Random(seed);g=[]
        for i in range(n):
            a=math.radians(ang+spread*(i/(n-1)-.5)+r.uniform(-4,4));l=L*r.uniform(.8,1.12)
            bx,by=cx+12*(i/(n-1)-.5)*-1.9*math.cos(math.radians(ang-90)),cy+12*(i/(n-1)-.5)*-1.9*math.sin(math.radians(ang-90))
            w=r.uniform(-.35,.35);p=[(bx,by,3.4)]
            for t in (.35,.7,1): p.append((bx+math.cos(a+w*t)*l*t,by+math.sin(a+w*t)*l*t,[3.6,3.3,1.6][int(t*2.9)]))
            g.append(fl(taper(p,k=3),'#c9604f' if dark else '#ea9480','#984336',.8))
            if not dark: g.append(ln(P([(q[0]-.6,q[1]-.6) for q in p[:-1]]),'#fbc9b9',1,.85))
        return ''.join(g)
    o1.append(fringe(367,151,122,8,104,23,3,True))
    o1.append(fl(taper(T),'url(#tube)','#984336',1.5))
    o1.append('<g filter="url(#b1)">'+fl(taper(T,.3,-.42),'#fcd0c2','none',0,'opacity=".8"')+fl(taper(T,.22,.62),'#8f3b30','none',0,'opacity=".28"')+'</g>')
    s=sample(T,6)
    for i in range(18,len(s)-3,3):  # faint folds on the wide part
        x,y,w=s[i];a=s[i-1];b=s[i+1];dx,dy=b[0]-a[0],b[1]-a[1];m=math.hypot(dx,dy);nx,ny=-dy/m,dx/m
        o1.append(ln('M%s %sQ%s %s %s %s'%tuple(f(v) for v in (x+nx*w*.8,y+ny*w*.8,x+dx/m*2.2,y+dy/m*2.2,x-nx*w*.1,y-ny*w*.1)),'#984336',.7,.4))
    o1.append(fringe(366,153,126,7,96,19,8,False))
    g=''.join(o1)
    o.append('<g>'+g+'</g><g transform="matrix(-1 0 0 1 420 0)">'+g+'</g>')
    # right: whole; left: cut open with follicles
    OV=[(-27,2),(-21,-11),(-4,-17),(15,-14),(27,-2),(22,11),(5,17),(-15,14)]
    o.append('<g transform="translate(343 184) rotate(16)"><path d="%s" fill="#7a3b2c" opacity=".28" transform="translate(2 4)" filter="url(#b1)"/>'%P(OV,True)+fl(P(OV,True),'url(#ov)','#94694a',1.5))
    for x,y,r in [(-12,-4,5),(3,-7,4),(12,3,5.5),(-4,6,4.5),(-17,5,3),(17,-6,3)]:
        o.append('<circle cx="%s" cy="%s" r="%s" fill="#fff4dc" opacity=".55" filter="url(#b1)"/><path d="M%s %sa%s %s 0 0 0 %s 0" fill="none" stroke="#b98d66" stroke-width=".7" opacity=".6"/>'%(x,y,r,x-r,y+1,r,r,2*r))
    o.append('<ellipse cx="-8" cy="-10" rx="11" ry="2.6" fill="#fff" opacity=".65" filter="url(#b1)"/></g>')
    o.append('<g transform="translate(77 184) rotate(-16)"><path d="%s" fill="#7a3b2c" opacity=".28" transform="translate(2 4)" filter="url(#b1)"/>'%P(OV,True)+fl(P(OV,True),'url(#ov)','#94694a',1.5)+'<g transform="scale(.87 .82)">'+fl(P(OV,True),'url(#ovc)','#c08a68',.9)+'</g>')
    for x,y,r in [(-14,-2,3),(-8,6,4),(1,8,5.2),(13,2,7.2),(-6,-8,2.6),(4,-7,3.6)]:
        o.append('<circle cx="%s" cy="%s" r="%s" fill="url(#fol)" stroke="#b9783c" stroke-width=".9"/><circle cx="%s" cy="%s" r="%s" fill="#c65f3f"/>'%(x,y,r,f(x+r*.25),f(y+r*.2),f(max(.8,r*.24))))
    o.append('</g>')
    # lower tube (cut open, ridged walls)
    o.append('<path d="M184 238C180 268 180 300 183 332Q210 346 237 332C240 300 240 268 236 238Z" fill="#7a3b2c" opacity=".25" transform="translate(3 3)" filter="url(#b3)"/>')
    o.append('<path d="M184 232C179 266 179 300 182 332Q210 347 238 332C241 300 241 266 236 232Z" fill="#b95d52" stroke="#86362c" stroke-width="1.6"/>')
    o.append('<path d="M190 236C186 268 186 300 189 330Q210 341 231 330C234 300 234 268 230 236Z" fill="url(#vag)" stroke="#a04a40" stroke-width=".8"/>')
    for i in range(13):
        y=258+i*5.7;j=rnd.uniform(-1,1);w=19.5
        o.append(ln('M%s %sq%s %s %s %s'%(f(210-w),f(y),f(w/2),f(3.6+j),f(w-1.5),f(1+j)),'#a9493f',1.1,.5)+ln('M%s %sq%s %s %s %s'%(f(210+w),f(y+1.5),f(-w/2),f(3.6-j),f(-w+1.5),f(1-j)),'#a9493f',1.1,.5)+ln('M%s %sq%s %s %s %s'%(f(211-w),f(y+1.6),f(w/2),f(3.6+j),f(w-3),f(1+j)),'#f6bdb0',.9,.6))
    o.append('<path d="M190 236C186 268 186 300 189 330Q194 334 199 335C195 300 195 268 198 240Z" fill="#8a352c" opacity=".22" filter="url(#b1)"/>')
    # central organ
    o.append('<path d="%s" fill="#7a3b2c" opacity=".35" transform="translate(3 5)" filter="url(#b3)"/>'%UT)
    o.append(fl(UT,'url(#myo)','#86362c',2))
    o.append('<g clip-path="url(#cu)">')
    for k in range(6): # muscle fibres following the wall
        q=.60+.066*k
        o.append(ln(P([(210+(x-210)*q,150+(y-150)*(q if y<150 else .9+.02*k)) for x,y in OUT_U]),'#9d4436' if k%2 else '#f6b5a3',.8,.42))
    for i in range(90):
        t=rnd.uniform(.2,2.94);rr=rnd.uniform(.66,.95);x=210-math.cos(t)*48*rr;y=134-math.sin(t)*44*rr
        a=t+math.pi/2;l=rnd.uniform(3,7);o.append(ln('M%s %sl%s %s'%(f(x),f(y),f(-math.cos(a)*l),f(-math.sin(a)*l)),rnd.choice(['#8f3b30','#f9c4b4']),.7,.35))
    o.append('<ellipse cx="184" cy="108" rx="20" ry="9" transform="rotate(-32 184 108)" fill="#fff" opacity=".33" filter="url(#b3)"/><path d="M262 110C262 160 240 195 232 236L246 236L276 120Z" fill="#702a22" opacity=".3" filter="url(#b3)"/></g>')
    # lining and cavity
    o.append('<path d="M174 118C188 112 199 110 210 110C221 110 232 112 246 118C241 146 224 174 216 198C214 212 215 228 217 250Q210 253 203 250C205 228 206 212 204 198C196 174 179 146 174 118Z" fill="url(#endo)" stroke="#7d2027" stroke-width="1.1"/>')
    o.append('<path d="M189 124C196 121 203 120 210 120C217 120 224 121 231 124C225 146 215 170 211.3 196L211.5 250H208.5L208.7 196C205 170 195 146 189 124Z" fill="#6d141d"/>')
    o.append('<path d="M191 125C197 122.5 203 121.6 210 121.6" fill="none" stroke="#e98a8a" stroke-width="1.2" opacity=".7"/>')
    for i in range(7):
        y=207+i*6;o.append(ln('M206 %sl-3.4 -2.6M214 %sl3.4 -2.6'%(y,y),'#f0a49b',.8,.7))
    # rounded lips of the neck
    o.append(ln('M191 246Q196 257 207 252M229 246Q224 257 213 252','#ffd3c6',1.4,.75))
    o.append(leader(210,52,210,98)+leader(375,212,356,190)+leader(268,314,226,306)+leader(44,84,66,99)+leader(268,236,224,232))
    o.append(CAP%'Front view, simplified (not to scale)')
    return '\n'.join(o)
OUT_U=[(188,238),(189,212),(181,186),(166,158),(157,132),(160,108),(180,91),(210,86),(240,91),(260,108),(263,132),(254,158),(239,186),(231,212),(232,238)]
UT=P(OUT_U+[(228,252),(216,257),(210,254),(204,257),(192,252)],True)

def male():
    rnd=random.Random(7);o=[]
    o.append(HEAD%('Male reproductive system, side view cross-section (simplified medical illustration)','A side-view medical cross-section of the lower body, facing left. A rounded sac sits behind the pubic bone, with a small round gland below it. A narrow tube runs from the sac, down through the gland, then curves forward and along the outer organ to its tip. In the pouch below, a large oval organ has a coiled tube along its back. A second narrow tube rises from the coiled tube, passes over the pubic bone, loops over and behind the sac, and joins the first tube at the gland. The rectum and lower spine are shown faintly at the back.'))
    BODY='M128 -5C116 30 104 66 106 104C107 124 112 136 108 152C96 170 84 196 76 226C72 242 72 256 78 264C84 270 96 270 103 262C110 248 116 232 128 216C126 244 118 276 124 306C130 334 152 348 178 348C206 348 226 330 232 304C236 286 238 270 250 262C272 256 292 256 310 262C324 268 334 284 352 306C372 330 398 340 425 344L425 -5Z'
    o.append('<defs>'+BLUR+rad('bg','#fffdfb','#fdf5ef','#f7e9df','cx=".5" cy=".45" r=".75"')
      +'<linearGradient id="sk" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#f3cdb4"/><stop offset=".55" stop-color="#f8dfcd"/><stop offset="1" stop-color="#fbeade"/></linearGradient>'
      +rad('bl','#fdeec2','#f0cf86','#c99a4e')+rad('pr','#eba493','#cf7563','#a14a3d')+rad('te','#fff0dc','#efcfae','#c08f6c')
      +rad('bo','#fffaea','#efe1c0','#d2bb8c')+grad('co','#e59f90','#cf7a6b','#b96456')+grad('sp','#f2b8aa','#e99f90','#dd8d7e')+rad('sv','#fbe0b9','#e5ae78','#b97c4a')
      +grad('re','#edc6b4','#e4b3a0','#dba592')+'<clipPath id="cb"><path d="%s"/></clipPath></defs>\n<rect width="420" height="380" fill="url(#bg)"/>'%BODY)
    o.append('<path d="%s" fill="#8a5a40" opacity=".22" transform="translate(3 4)" filter="url(#b3)"/>'%BODY)
    o.append(fl(BODY,'url(#sk)','#a86f52',2.2))
    o.append('<g clip-path="url(#cb)">')
    o.append(ln(BODY,'#fff3ea',7,.55)); o.append(ln(BODY,'#a86f52',2.2))
    # deep tissue tint
    o.append('<path d="M142 -5C130 40 126 80 134 112C150 180 190 216 250 236C300 246 330 220 345 170C360 110 366 50 366 -5Z" fill="#f0b8a4" opacity=".55" filter="url(#b8)"/>')
    # abdominal wall muscle
    o.append(fl(taper([(139,-6,5),(130,40,5),(129,80,5),(143,112,3)]),'#d98a78','#ab5d4d',.8))
    for y in range(4,104,9): o.append(ln('M%s %sl3 7'%(f(134-5*math.sin(y/110*2.2)),y),'#f3b8a8',.8,.6))
    # spine and rectum, muted
    for x,y,r,w,h in [(388,8,14,26,34),(385,44,4,24,30),(379,78,-8,20,28),(368,108,-20,16,24),(354,132,-34,12,20),(340,149,-48,9,16)]:
        o.append('<rect x="%s" y="%s" width="%s" height="%s" rx="5" transform="translate(%s %s) rotate(%s)" fill="url(#bo)" stroke="#b79f70" stroke-width="1" opacity=".85"/>'%(-w/2,-h/2,w,h,x,y,-r))
    RE=[(338,-8,15),(340,28,16),(330,60,17),(312,94,17),(303,130,16),(305,166,15),(316,196,11),(316,226,6.5),(311,262,5)]
    o.append(fl(taper(RE),'url(#re)','#b98270',1.2)+fl(taper(RE,.6),'#cf9684','none',0,'opacity=".55"')+'<g filter="url(#b1)">'+fl(taper(RE,.14,-.7),'#fbe3d8','none',0,'opacity=".9"')+'</g>')
    # pelvic floor muscle
    o.append(fl('M206 219C214 214 224 218 240 220C268 224 288 220 306 212L306 222C284 233 262 236 240 234C224 232 212 228 206 219Z','#cf7f6e','#a65848',.8,'opacity=".8"'))
    for i in range(12): o.append(ln('M%s %sl5 9'%(216+i*7,f(219+min(i,12-i)*.5)),'#f0b3a3',.7,.6))
    o.append('</g>')
    # outer organ: columns of tissue
    CO=[(200,186,.8),(195,182,4),(184,175,7),(160,170,9),(132,170,10.5),(112,188,11),(98,214,10.5),(90,238,9.5)]
    o.append(fl(taper(CO),'url(#co)','#944335',1.2)+'<g filter="url(#b1)">'+fl(taper(CO,.22,.55),'#f8c9bc','none',0,'opacity=".6"')+'</g>')
    for i,(x,y,w) in enumerate(sample(CO,9)):
        if w<7: continue
        for _ in range(3): o.append('<circle cx="%s" cy="%s" r=".8" fill="#8f3b30" opacity=".35"/>'%(f(x+rnd.uniform(-5.5,5.5)),f(y+rnd.uniform(-5,5))))
    SP=[(252,203,.8),(248,205,5.5),(240,207,9),(226,208,11),(202,201,9),(176,192,7),(150,186,6.5),(132,192,6.5),(118,210,6.5),(108,232,6.5),(99,248,8)]
    GL='M80 240C76 250 76 258 81 262C87 266 96 265 101 258C106 250 109 243 108 238C98 232 88 233 80 240Z'
    o.append(fl(taper(SP),'url(#sp)','#a5594a',1)); o.append(fl(GL,'#e79c90','#a5594a',1.1))
    # front bone
    o.append('<g transform="translate(157 137) rotate(24)"><ellipse rx="15" ry="27" fill="#7a4a30" opacity=".3" transform="translate(2 3)" filter="url(#b1)"/><ellipse rx="15" ry="27" fill="url(#bo)" stroke="#9c8454" stroke-width="1.5"/>')
    for _ in range(75):
        a=rnd.uniform(0,6.28);r=math.sqrt(rnd.random())*.8;o.append('<circle cx="%s" cy="%s" r="%s" fill="#b29a66" opacity=".5"/>'%(f(math.cos(a)*r*15),f(math.sin(a)*r*27),f(rnd.uniform(.5,1.2))))
    o.append('</g>')
    # sac (cut open)
    BL=[(186,106),(188,82),(206,64),(232,58),(258,68),(270,92),(264,116),(246,132),(236,142),(226,136),(204,124)]
    o.append('<path d="%s" fill="#7a4a30" opacity=".35" transform="translate(3 4)" filter="url(#b3)"/>'%P(BL,True)+fl(P(BL,True),'#d98f74','#93493a',1.6))
    inner=[(230+(x-230)*.86,98+(y-98)*.84) for x,y in BL];o.append(fl(P(inner,True),'url(#bl)','#b0753f',1))
    o.append('<ellipse cx="212" cy="82" rx="14" ry="7" transform="rotate(-35 212 82)" fill="#fff" opacity=".5" filter="url(#b1)"/>')
    # gland behind the sac: lobed
    for x,y,r in [(284,96,5.5),(287,104,6),(281,110,6.5),(284,118,6),(275,122,6.5),(276,131,5.5),(267,134,5.5),(262,141,4.5)]: o.append('<circle cx="%s" cy="%s" r="%s" fill="url(#sv)" stroke="#8c5a34" stroke-width="1.1"/>'%(x,y,r))
    # small round gland below the sac
    PR=[(214,152),(222,141),(238,139),(254,144),(262,156),(256,172),(242,181),(226,176),(216,166)]
    o.append('<path d="%s" fill="#5a241b" opacity=".35" transform="translate(2 3)" filter="url(#b1)"/>'%P(PR,True)+fl(P(PR,True),'url(#pr)','#7f3328',1.6))
    for _ in range(46):
        a=rnd.uniform(0,6.28);r=math.sqrt(rnd.random());o.append('<circle cx="%s" cy="%s" r="1.3" fill="%s" opacity=".4"/>'%(f(238+math.cos(a)*r*19),f(160+math.sin(a)*r*15),rnd.choice(['#f7c4b5','#8f3b30'])))
    # first tube
    U=P([(235,136),(237,160),(240,184),(240,199),(226,207),(202,201),(176,192),(150,186),(132,192),(118,210),(108,232),(95,249),(79,263)])
    o.append(ln(U,'#8a3428',5.4)+ln(U,'#fbe7a8',3)+ln(U,'#fff8dc',1,.8))
    # pouch contents
    o.append('<path d="M140 238C132 268 130 300 142 322C156 340 196 344 212 324C226 302 224 262 208 240C190 226 154 224 140 238Z" fill="#e8ae98" opacity=".6" filter="url(#b3)"/>')
    # cord and second tube, front part
    V=[(206,322),(214,306),(208,286),(207,262),(196,236),(170,214),(144,190),(126,160),(124,130),(134,104),(156,84),(186,62),(222,48),(256,54),(276,74),(277,98),(268,120),(258,138),(248,152)]
    o.append(ln(P(V[3:10]),'#c98a78',10,.55)); o.append(ln(P([(200,258),(188,234),(164,212),(140,188),(121,160),(119,132),(128,106)]),'#b8444a',1.4,.8)); o.append(ln(P([(206,252),(194,228),(168,206),(146,182),(131,156),(130,134),(138,112)]),'#6f7fb4',1.4,.75))
    # testis
    o.append('<g transform="translate(176 290) rotate(-10)"><ellipse rx="26" ry="37" fill="#6d3a25" opacity=".35" transform="translate(3 4)" filter="url(#b3)"/><ellipse rx="26" ry="37" fill="url(#te)" stroke="#8a5f42" stroke-width="1.7"/>')
    for k in (-.8,-.45,-.1,.25,.6): o.append(ln('M22 %sQ0 %s -20 %s'%(f(k*8),f(k*26),f(k*30)),'#b98760',.9,.5))
    for i in range(5):
        for j in range(4):
            x=-13+j*7;y=-22+i*11
            if (x/24)**2+(y/35)**2<.7: o.append(ln('M%s %sq1.6 -3 3.2 0t3.2 0'%(f(x),f(y)),'#b98760',.8,.5))
    o.append('<ellipse cx="-9" cy="-15" rx="6.5" ry="11" transform="rotate(16 -9 -15)" fill="#fff" opacity=".5" filter="url(#b1)"/></g>')
    # coiled tube on its back
    EP=[(163,254,.8),(166,251,4.5),(173,248,7.5),(185,246,9.5),(199,254,9.5),(207,272,6.8),(209,292,6),(207,310,6.4),(200,323,6.6),(192,330,4),(188,332,.8)]
    o.append(fl(taper(EP),'#dd9d63','#7f4c26',1.5))
    zs=sample(EP,11);z=[]
    for i,(x,y,w) in enumerate(zs[14:-12]):
        a=zs[i+13];b=zs[i+15];dx,dy=b[0]-a[0],b[1]-a[1];m=math.hypot(dx,dy) or 1;sg=[1,0,-1,0][i%4];z.append((x-dy/m*w*.62*sg,y+dx/m*w*.62*sg))
    o.append(ln(P(z),'#8d5a30',2.5,.6)+ln(P(z),'#f8d3a0',1.6))
    vp=P([(197,326),(212,322),(219,304),(217,280),(212,258)]+V[4:])
    o.append(ln(vp,'#6d3420',6.2)+ln(vp,'#e9b98c',4)+ln(vp,'#fff1dc',1.3,.85))
    o.append('<text x="230" y="102" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" font-style="italic" fill="#5a3a16">bladder</text>')
    o.append(leader(40,310,163,296)+leader(385,318,210,300)+leader(385,54,275,72)+leader(385,176,252,162)+leader(36,176,113,218))
    o.append(CAP%'Side view, simplified (not to scale)')
    return '\n'.join(o)
open(OUT+'/fig-female-repro.svg','w').write(female());open(OUT+'/fig-male-repro.svg','w').write(male())
