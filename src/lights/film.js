// THE LIGHT ITSELF, the same film as the app (its features/art/sksl.ts, ported from SkSL to GLSL): every picture is
// light behind a crisp dark edge, exposed the way film is (faint is deep red, strong is amber, strongest is warm white)
// and grained like the moving gradient behind it.
//
// Coordinates are CSS pixels of the page. Colour comes out premultiplied. Alpha is the dark thing standing in front (the
// disc, the land) or the light itself, whichever is more, so where there is neither the gradient shows exactly as it is.

export const VERT = `#version 300 es
in vec2 a; out vec2 p; uniform vec2 uView; uniform vec2 uOrg; uniform vec4 uBox;
void main(){ p=uBox.xy+a*uBox.zw; vec2 c=(p-uOrg)/uView*2.-1.; gl_Position=vec4(c.x,-c.y,0.,1.); }`;

export const FILM = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform vec4 uBox; uniform float uT; uniform float uA;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float sn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 expose(float I,float h){ h=clamp(h,0.,1.3334)*3.;
  vec3 rose=vec3(2.55,.26,.30),ember=vec3(2.75,.62,.17),gold=vec3(2.75,.98,.24),plum=vec3(1.95,.20,.33);
  vec3 k=h<1.?mix(rose,ember,h):h<2.?mix(ember,gold,h-1.):h<3.?mix(gold,plum,h-2.):mix(plum,rose,h-3.);
  float E=I*(.35+1.05*I); return 1.-exp(-E*k*1.25); }
vec3 film(vec2 p,float I,float h,float t){ vec2 gp=p*1.02+floor(t*10.)*vec2(3.7,9.1);
  float gn=(vn(gp)-.5)*1.25+(vn(gp*2.3+17.)-.5)*.85; float k=mix(1.35,.16,smoothstep(.02,.42,I)); I=max(0.,I*(1.+gn*k));
  vec3 c=expose(I,h); return c*(1.+(vec3(vn(gp+31.),vn(gp+57.),vn(gp+93.))-.5)*.62*(1.-smoothstep(.06,.5,I))); }
float ez(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
float turn(float d){ return abs(fract(d+.5)-.5); }
/* where round a centre, 0..1 clockwise from the top. Never asked on the centre's own row: there -0 turns left into right */
float place(vec2 v){ return fract(atan(v.x,abs(v.y)<1e-3?-1e-3:-v.y)/6.2831853+1.); }
/* noise round a circle: k cells a turn, never a seam at the top */
float wn(float a,float y,float k){ float x=a*k; float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); float j=floor(y),g=fract(y); g=g*g*(3.-2.*g); float a0=mod(i,k),a1=mod(i+1.,k);
  return mix(mix(h21(vec2(a0,j)),h21(vec2(a1,j)),f),mix(h21(vec2(a0,j+1.)),h21(vec2(a1,j+1.)),f),g); }
/* light dies before it reaches the edge of the piece of canvas it is drawn on */
float inside(float r){ vec2 q=min(p-uBox.xy,uBox.xy+uBox.zw-p); return ez(min(q.x,q.y)/r); }
/* how far the light may reach from a rim before it has to be gone */
float gone(float x,float far){ return 1.-ez((x-far*.42)/(far*.58)); }
/* the corona of one disc: v from its centre, x from its rim, R its radius, lob how lit this side is */
float corona(vec2 v,float x,float R,float s,float lob,float rim,float seed){ float bead=1.-smoothstep(3.6,9.,R);
  float a=place(v); float xp=max(x,0.); float z=sqrt(min(R,120.)/60.); float big=smoothstep(9.,24.,R); float lx=log(1.+xp*.10/z);
  float lean=(wn(a,3.+seed,7.)-.5)*.06*log(1.+xp*.05); float aw=fract(a+lean+1.);
  float n=wn(aw+.131,lx*.9-uT*.03+seed,18.)*.42+wn(aw+.417,lx*1.3-uT*.05+9.+seed,47.)*.33+wn(aw+.773,lx*2.-uT*.06+21.,131.)*.25;
  float fil=mix(1.,pow(clamp(n*1.62-.12,0.,1.5),1.75)*1.25,big*.86); float rays=mix(1.,fil,.35+.65*smoothstep(0.,26.*z,xp));
  return x>0.?exp(-xp/.95)*(rim*.30+lob*(.30+.75*s))+lob*rays*(exp(-xp/((3.+8.*s)*z))*(.12+.50*s)+exp(-xp/((13.+34.*s)*z))*(.03+.34*s*s)+exp(-xp/((40.+66.*s)*z))*.105*s*s)
    :max(exp(x/.8)*(.08*rim+lob*(.16+.5*s)),bead*(.35+1.1*s)); }
const vec3 COAL=vec3(.014,.009,.008);
void laid(vec3 c,float dark){ c=clamp(c,0.,1.); o=vec4(c,max(clamp(dark,0.,1.),max(c.r,max(c.g,c.b))))*uA; }
`;

/**
 * ONE ECLIPSE. A dark disc (or a dark slab: the phone) with light behind it. uS how strong, uHue its hue, uAt where the
 * light sits (0..1 clockwise from the top), uCover how much of the rim it covers, uRim how much of the quiet rim shows,
 * uRun a light that leaves uAt both ways round the rim and meets on the far side (a night kept). uFar below zero lays the
 * dark disc alone, over the light of its neighbours.
 */
export const ECLIPSE = `${FILM}
uniform vec2 uC; uniform vec2 uH; uniform float uR; uniform float uS; uniform float uHue; uniform float uAt; uniform float uCover; uniform float uRim; uniform float uRun; uniform float uSeed; uniform float uFar;
void main(){
  vec2 v=p-uC; vec2 q=abs(v)-uH+uR; float x=length(max(q,0.))+min(max(q.x,q.y),0.)-uR;
  if(uFar<0.){ laid(COAL,1.-smoothstep(-2.6,-1.4,x)); return; }
  if(x<-6.&&uR>10.){ laid(COAL,1.); return; }
  float a=place(v); float xp=max(x,0.);
  float ad=turn(a-uAt)*2.; float cov=mix(.10,1.15,uCover); float lob=smoothstep(cov+.22,cov-.38,ad);
  float edge=x>0.?gone(x,uFar):1.; float I=corona(v,x,uR,uS,lob,uRim,uSeed)*edge; float W=0.;
  if(uRun>0.){ float od=turn(a-uAt); float hd=min(uRun,1.)*.5; float lag=hd-od; float tl=lag>0.?exp(-lag/.085):exp(lag/.006); float keep=1.-ez((uRun-1.)/.7);
    float meet=exp(-pow((.5-od)/.06,2.))*ez((uRun-.86)/.14)*keep;
    W=tl*keep*(x>0.?exp(-xp/1.2)*1.25+exp(-xp/7.)*.55+exp(-xp/30.)*.15:exp(x/.9)*.9)+meet*(x>0.?exp(-xp/12.)*.60+exp(-xp/46.)*.18:0.); }
  float disc=1.-smoothstep(-.55,.5,x); vec3 col=film(p,I,uHue,uT); if(uRun>0.) col=1.-(1.-col)*(1.-film(p,W*edge,.46,uT));
  col+=COAL*disc*(1.-min(I,1.)); laid(col,disc);
}`;

/**
 * TWO LIGHTS MEETING. Two eclipses slide across each other; where their rims cross, light breaks out to both sides and
 * runs along one line. uP how far it has broken out. Drawn as one picture so the front disc really stands in front.
 */
export const MEET = `${FILM}
uniform vec2 uC0; uniform vec2 uC1; uniform float uR; uniform vec2 uS; uniform vec2 uHue; uniform float uP; uniform float uReach; uniform float uFar;
void main(){
  vec2 v0=p-uC0,v1=p-uC1; float x0=length(v0)-uR,x1=length(v1)-uR;
  float g0=corona(v0,x0,uR,uS.x,1.,0.,0.),g1=corona(v1,x1,uR,uS.y,1.,0.,5.); float in1=1.-smoothstep(-.5,.5,x1),in0=1.-smoothstep(-.5,.5,x0);
  float I0=g0*(1.-in1); float I1=g1; float H=(uHue.x*I0+uHue.y*I1)/max(I0+I1,1e-4); float I=I0*(x0>0.?gone(x0,uFar):1.)+I1*(x1>0.?mix(1.,.10,in0)*gone(x1,uFar):1.);
  float disc=max(in0,in1); vec3 col=film(p,I,H,uT); float W=0.; vec2 ax=uC1-uC0; float d=length(ax);
  if(uP>0.&&d<uR*2.&&d>.5){ vec2 n=ax/d,t=vec2(-n.y,n.x); vec2 m=(uC0+uC1)*.5; float h=sqrt(max(0.,uR*uR-d*d*.25));
    for(int i=0;i<2;i++){ float sg=i==0?1.:-1.; vec2 q=p-(m+t*h*sg); float along=dot(q,t)*sg,off=abs(dot(q,n)); float r=length(q);
      W+=uP*(exp(-pow(r/3.4,2.))*1.5+exp(-r/7.)*.75+(exp(-r/24.)*.26+exp(-r/70.)*.09)*mix(1.,.14,disc));
      float far=along>0.?exp(-along/(uReach*(.10+.55*uP)))*smoothstep(uReach*uP*1.06+30.,uReach*uP-90.,along):exp(along/5.);
      float wd=.75+max(along,0.)*.0022; W+=uP*far*(exp(-pow(off/wd,2.))*.92+exp(-off/(4.+max(along,0.)*.012))*.20+exp(-off/26.)*.045); } W*=inside(30.); }
  if(W>0.) col=1.-(1.-col)*(1.-film(p,W,.50,uT));
  col+=COAL*disc*(1.-min(I+W,1.)); laid(col,disc);
}`;

/**
 * THE RING OF NIGHTS, the app's signature: a dark disc with the nights as its corona. uProf row 0: r strength, g hue,
 * b lived. uBead is the bright point, uGhost what stays of today while the finger is elsewhere, uDraw lights the nights
 * in turn, uOpen closes the disc, uSpin turns the whole ring, uDeep keeps a very large disc dark only near its rim.
 */
export const RING = `${FILM}
uniform sampler2D uProf; uniform vec2 uC; uniform float uR; uniform float uL; uniform float uToday; uniform float uBead; uniform float uBeadOn; uniform float uGhost; uniform float uScrub; uniform float uDraw; uniform float uOpen; uniform float uSwell; uniform float uSpin; uniform float uDeep; uniform float uZ; uniform float uFar;
vec4 prof(float a){ return texture(uProf,vec2(a,.25)); }
/* hue is a turn: day 28 ends on the rose that day 1 starts with, so between two samples it goes the short way round */
float tint(float a){ int n=textureSize(uProf,0).x; float x=a*float(n)-.5,i=floor(x); float h0=texelFetch(uProf,ivec2((int(i)+n)%n,0),0).g,h1=texelFetch(uProf,ivec2((int(i)+1)%n,0),0).g; float d=h1-h0; d-=floor(d+.5); return fract(h0+d*(x-i)+1.)*1.3334; }
float dot1(vec2 q,float at,float x){ float a=at*6.2831853; vec2 b=vec2(sin(a),-cos(a))*(uR+.6); float d=length(q-b)/uZ;
  return exp(-pow(d/3.3,2.6))*1.5+(exp(-d/5.5)*.62+exp(-d/20.)*.20+exp(-d/64.)*.075)*(x>0.?1.:.42*exp(x/7.)); }
void main(){
  vec2 q=p-uC; float r=length(q); float x=r-uR; float hold=1.-smoothstep(uDeep*.35,uDeep,-x);
  if(x<-26.*uZ){ if(hold<=0.) discard; laid(COAL,uOpen*hold); /* near black, eight bits show their steps: a little noise hides them */ o.rgb=max(o.rgb*uOpen*hold+(h21(p*3.1)-.5)*.006*hold,0.); return; }
  float a=fract(place(q)-uSpin+1.); float xp=max(x,0.)/uZ; x/=uZ;
  float lean=(wn(a,3.,7.)-.5)*.055*log(1.+xp*.05); float aw=fract(a+lean+1.);
  vec4 d=prof(aw); float live=prof(a).b; float hue=tint(a);
  float near=exp(-pow(turn(aw-uBead)*uL/.95,2.)); float s=min(1.,d.r*mix(1.,mix(.60,1.34,near),uScrub));
  float lx=log(1.+xp*.10);
  float n1=wn(aw+.131,lx*.9-uT*.03,18.),n2=wn(aw+.417,lx*1.3-uT*.05+9.,47.),n3=wn(aw+.773,lx*2.-uT*.06+21.,131.),n4=wn(aw+.291,lx*2.6+40.,307.);
  float th=n1*.40+n2*.28+n3*.20+n4*.12; float fil=pow(clamp(th*1.55-.12,0.,1.4),1.7); float calm=mix(.05,.17,live)*mix(1.,.72,uScrub);
  float I=exp(-xp/1.05)*(mix(.30,.36,live)+.95*s*(.75+.5*n2));
  I+=exp(-xp/(5.+9.*s))*(calm*.55+.52*s)*mix(1.,fil*1.25,.45);
  I+=exp(-xp/(20.+52.*s))*(calm*.30+.36*s)*mix(1.,fil*1.4,.80);
  I+=exp(-xp/(60.+70.*s))*(.018+.10*s)*(.3+fil);
  I*=mix(.62,1.,live)*(1.+uSwell*.55*exp(-xp/90.));
  float ins=exp(min(x,0.)/.9)*(.18+.6*s)*mix(.4,1.,live);
  I=x>0.?I:ins;
  I*=ez((uDraw*1.16-a)/.14)*mix(ez(a/.05),1.,ez((uDraw-.84)/.16));
  vec2 qs=q; float c=cos(uSpin*6.2831853),sn_=sin(uSpin*6.2831853); qs=vec2(q.x*c+q.y*sn_,-q.x*sn_+q.y*c);
  I+=dot1(qs,uBead,x)*uBeadOn*mix(1.,1.12,uScrub);
  if(uGhost>0.) I+=dot1(qs,uToday,x)*uGhost*.34;
  I*=uOpen*(x>0.?gone(x*uZ,uFar):1.);
  vec3 col=film(p,I,hue,uT); float disc=(1.-smoothstep(-.55,.45,x*uZ))*uOpen*hold; col+=COAL*disc*(1.-min(I,1.)); laid(col,disc);
}`;

/**
 * A YEAR OF HORIZONS: thirteen low lands one behind the other, light behind each where its nights were. uProf has one
 * row a month: r height, g hue, b light close to the edge, a light further up. uDraw raises them from the front to the
 * back; the front one can start as the rim of the ring (uArc: centre and radius, uFlat 0 arc .. 1 land).
 */
export const YEAR = `${FILM}
uniform sampler2D uProf; uniform float uN; uniform vec4 uSpan; uniform float uPitch; uniform float uAmp; uniform float uDraw; uniform vec3 uArc; uniform float uFlat; uniform vec4 uSun0; uniform vec4 uSun1; uniform float uTop;
vec4 row(float k,float u){ return texture(uProf,vec2(clamp(u,.002,.998),(k+.5)/uN)); }
float up(float k){ return ez(uDraw*1.9-k/uN*.9); }
/* the lands stand closer together the further away they are */
float baseY(float k){ float f=k/(uN-1.); return uSpan.y+uSpan.w-(uSpan.w)*(1.-pow(1.-f,1.32)); }
float edge(float k,float u,out vec4 d){ d=row(k,u); float f=k/(uN-1.); float e=baseY(k)-d.r*uAmp*mix(1.,.62,f)*up(k)+(1.-up(k))*26.;
  if(k<.5&&uFlat<1.){ float dx=uSpan.x+u*uSpan.z-uArc.x; float arc=uArc.y-sqrt(max(uArc.z*uArc.z-dx*dx,0.)); e=mix(arc,e,uFlat); } return e; }
void main(){
  float u=(p.x-uSpan.x)/uSpan.z; float I=0.,H=0.,Hw=1e-4,A=0.; float far=1.;
  for(int i=0;i<13;i++){ float k=float(i); if(k>=uN) break; vec4 d; float e=edge(k,u,d); float h=e-p.y; float f=k/(uN-1.); float o_=up(k); float z=mix(1.,.62,f); float hue=d.g*1.3334;
    if(h<0.){ float un=exp(h/1.1)*(.07+.36*d.b)*o_; I+=un; H+=hue*un; Hw+=un; float deep=mix(uPitch*1.15,uPitch*.75,f); A=(1.-smoothstep(deep*.30,deep*1.25,-h)*.62)*o_; if(k<.5) A=(1.-smoothstep(40.,170.,-h))*o_; break; }
    float g=(exp(-h/.9)*(.16+.70*d.b)+exp(-h/(7.*z))*(.035+.34*d.b)+exp(-h/(22.*z))*.30*d.a+exp(-h/(60.*z))*.15*d.a)*o_; I+=g; H+=hue*g; Hw+=g; }
  for(int i=0;i<2;i++){ vec4 s=i==0?uSun0:uSun1; if(s.w<=0.||abs(p.x-uSpan.x-s.y*uSpan.z)>420.) continue; vec4 d; float k=s.x; float ey=edge(k,s.y,d); vec2 b=vec2(uSpan.x+s.y*uSpan.z,ey); vec2 q=p-b; float r=length(q);
    /* land in front of the sun hides it */ float vis=1.; for(int j=0;j<13;j++){ float kj=float(j); if(kj>=k) break; vec4 dj; if(p.y>edge(kj,u,dj)) vis=0.; } vec4 dk; float own=p.y>edge(k,u,dk)?.35*exp(-(p.y-edge(k,u,dk))/5.):1.;
    float g=s.w*vis*own*(exp(-pow(r/(3.0*s.z),2.4))*1.5+exp(-r/(6.*s.z))*.70+exp(-r/(22.*s.z))*.30+exp(-r/(64.*s.z))*.13+exp(-r/(150.*s.z))*.045); I+=g; H+=.52*g; Hw+=g; }
  I*=inside(1.)*ez((p.y-uTop)/70.);
  vec3 col=film(p,I,H/Hw,uT); col+=vec3(.012,.008,.007)*A*(1.-min(I,1.)); laid(col,A);
}`;

/**
 * A THREAD OF LIGHT from uP0 to uP1. Lying flat it spills a little on the floor in front of it (uFloor 1): the mark of a
 * choice, and the period's line. Without a floor it is the line between two things; uGo sends a brighter point along it.
 */
export const THREAD = `${FILM}
uniform vec2 uP0; uniform vec2 uP1; uniform float uS; uniform float uHue; uniform float uFloor; uniform float uGo; uniform float uSoft;
void main(){
  vec2 d=uP1-uP0; float len=max(length(d),.001); vec2 t=d/len,n=vec2(-t.y,t.x); vec2 q=p-uP0; float s=dot(q,t),y=dot(q,n); float ex=max(-s,s-len); float b=uS; float I=0.;
  float ends=smoothstep(.9,-.9,ex); float soft=mix(1.,.5,uFloor)+mix(0.,.5,uFloor)*smoothstep(0.,9.,min(s,len-s)); soft*=smoothstep(0.,uSoft,min(s,len-s)+1.); float lay=smoothstep(-10.,uSoft+14.,min(s,len-s));
  I+=exp(-pow(abs(y)/.95,2.))*ends*soft*(.62+.50*b)*min(1.,b*1.6);
  if(uFloor>.5){ float dn=max(y,0.); float sp=smoothstep(3.+dn*.62,-3.-dn*.42,ex); float gr=.80+.42*vn(vec2(p.x*.11,7.3)); I+=y>0.?(exp(-y/3.2)*.42+exp(-y/9.)*.20)*sp*gr*b*lay:0.; I+=y<=0.?exp(y/2.2)*.14*b*ends*soft:0.; }
  else I+=(exp(-abs(y)/3.4)*.24+exp(-abs(y)/12.)*.07)*ends*soft*b;
  I+=exp(-length(vec2(max(ex,0.),y))/9.)*.07*b*soft;
  if(uGo>0.&&uGo<1.){ float r=length(vec2(s-uGo*len,y)); I+=exp(-pow(r/2.8,2.))*1.3+exp(-r/7.)*.5+exp(-r/22.)*.16+exp(-abs(y)/1.4)*smoothstep(uGo*len,uGo*len-90.,s)*0.+exp(-abs(y)/1.3)*exp(-max(uGo*len-s,0.)/70.)*step(s,uGo*len)*step(0.,s)*.7; }
  laid(film(p,I*inside(6.),uHue,uT),0.);
}`;
