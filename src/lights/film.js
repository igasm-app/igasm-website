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
