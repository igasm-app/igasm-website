// A LIT SHEET AND THE TWO WHO ARE UNDER IT, for the page of a code (/c). The app's own pictures (its docs/REDESIGN.md 5d,
// features/art/shaders/film.ts: `within`, `blush`, `risen`, `skin`, and the cloth), ported from SkSL to GLSL and cut down to what one
// page needs. Nothing that stands before the light is dead: the light goes a little way into it, red furthest, as into a
// hand held before a lamp. Coordinates are CSS pixels, colour comes out premultiplied (film.js).
import { FILM } from "./film.js";

/**
 * TWO WARM DISCS behind the hem. uOne is whoever sent the code, uTwo is you, in front: x, y, radius, how much light stands behind.
 * uHem is where the sheet begins, uUnder how much of the light under it comes up, uFinger a touch (x, y, its warmth).
 */
export const PAIR = `${FILM}
uniform vec4 uOne; uniform vec4 uTwo; uniform float uHem; uniform float uUnder; uniform vec3 uFinger;
vec3 inner(vec4 d,float x,float seed){ float k=d.z/84.,dep=max(-x,0.)/(k*.72); vec2 v=p-d.xy; float n=vn(v*.021/k+11.+seed)*.65+vn(v*.052/k+3.+seed)*.35;
  vec3 c=d.w*(.72+.56*n)*vec3(1.05*exp(-dep/54.)+.55*exp(-dep/13.),.150*exp(-dep/22.)+.24*exp(-dep/5.),.085*exp(-dep/16.)+.06*exp(-dep/4.))+vec3(.098,.024,.028)*(.80+.5*n);
  float b=max(uHem-p.y,0.)/k; c+=uUnder*vec3(exp(-b/84.)+.6*exp(-b/24.),.25*exp(-b/40.)+.34*exp(-b/14.),.17*exp(-b/34.)+.17*exp(-b/11.));
  if(uFinger.z>0.){ float f=length(p-uFinger.xy)/k; c+=uFinger.z*(vec3(1.10,.20,.115)*exp(-f*f/1352.)+vec3(.62,.075,.060)*exp(-f/44.)); }
  c=1.-exp(-c*1.1); float g=(vn(p*1.02+floor(uT*10.)*vec2(3.7,9.1))-.5)*1.1+(vn(p*2.35+17.)-.5)*.8; return c*(1.+g*.30*(1.-smoothstep(.10,.75,c.r))); }
float round_(vec4 d,float x,float seed){ float a=place(p-d.xy),xp=max(x,0.),k=d.z/84.; float n=wn(a,log(1.+xp*.1)*1.2+seed,31.); float low=smoothstep(-.2*d.z,.9*d.z,p.y-d.y);
  return x>0.?exp(-xp/1.05)*(.26+.42*d.w+.30*low)+exp(-xp/(7.*k))*(.05+.22*d.w)*(.55+.9*n)+exp(-xp/(26.*k))*(.03+.10*d.w)*(.4+1.2*n):exp(x/.8)*(.18+.35*d.w); }
void main(){
  float a=length(p-uOne.xy)-uOne.z,b=length(p-uTwo.xy)-uTwo.z; float A=1.-smoothstep(-.55,.5,a),B=1.-smoothstep(-.55,.5,b);
  float I=round_(uOne,a,0.)*(1.-B)+round_(uTwo,b,5.)*mix(1.,.62,A*(1.-B)); I*=inside(34.);
  vec3 col=film(p,I,.40,uT); vec3 body=A>0.?inner(uOne,a,0.)*A:vec3(0.); if(B>0.) body=mix(body,inner(uTwo,b,7.),B);
  float disc=max(A,B); laid(col*(1.-disc*.55)+body*(1.-min(I,1.)*.5),disc);
}`;

/**
 * THE SHEET, sewn double at its hem, with two lamps under it. What light leaves of linen is exp(-thickness), blue first; its folds
 * are a noise that knows its own slope (psrdnoise, Gustavson and McEwan 2021, MIT). uWords: below this line, and left of that
 * one, the light has a ceiling, so words can be read there; the folds stay. At the end it goes out into the paper.
 */
export const SHEET = `${FILM}
uniform float uHem; uniform vec4 uL0; uniform vec4 uL1; uniform vec2 uWords; uniform float uU; uniform float uFold; uniform float uWeave; uniform float uEnd; uniform vec2 uSeeds;
float psrd(vec2 x,float alpha,out vec2 g){
  vec2 uv=vec2(x.x+x.y*.5,x.y); vec2 i0=floor(uv),f0=fract(uv); float cmp=step(f0.y,f0.x); vec2 o1=vec2(cmp,1.-cmp);
  vec2 i1=i0+o1,i2=i0+vec2(1.); vec2 v0=vec2(i0.x-i0.y*.5,i0.y),v1=vec2(v0.x+o1.x-o1.y*.5,v0.y+o1.y),v2=vec2(v0.x+.5,v0.y+1.);
  vec2 x0=x-v0,x1=x-v1,x2=x-v2; vec3 iu=vec3(i0.x,i1.x,i2.x),iv=vec3(i0.y,i1.y,i2.y);
  vec3 h=mod(iu,289.); h=mod((h*51.+2.)*h+iv,289.); h=mod((h*34.+10.)*h,289.);
  vec3 psi=h*.07482+alpha; vec3 gx=cos(psi),gy=sin(psi); vec2 g0=vec2(gx.x,gy.x),g1=vec2(gx.y,gy.y),g2=vec2(gx.z,gy.z);
  vec3 w=max(.8-vec3(dot(x0,x0),dot(x1,x1),dot(x2,x2)),0.); vec3 w2=w*w,w4=w2*w2; vec3 gd=vec3(dot(g0,x0),dot(g1,x1),dot(g2,x2));
  vec3 dw=-8.*w2*w*gd; g=10.9*(w4.x*g0+dw.x*x0+w4.y*g1+dw.y*x1+w4.z*g2+dw.z*x2); return 10.9*dot(w4,gd); }
vec3 heat(float T){ float t=(T-1000.)*.001; return vec3(1.,.10+.2375*t,.16+max(0.,.125*(t-.94))); }
vec3 devel(vec3 L){ float k=dot(L,vec3(.2126,.7152,.0722)); L+=k*vec3(.02,.06,.075)*smoothstep(.15,2.2,k); L=1.-exp(-L); return mix(L*12.92,1.055*pow(max(L,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),L)); }
const float PULL=.55,SLACK=.45,DEEP=.62,FLOW=.35;
vec3 folds(vec2 q,float who){ float U=uU; vec2 s=vec2(who*17.3,who*9.1); float t=who*1.9; vec2 g0,g1,g2,g3,o=s; float w=psrd(q/(vec2(240.,430.)*U)+o,t*.10,g0);
  q.x+=(sin(q.y*.0095/U+s.x*.289)*.5+w*.8)*15.*U*SLACK+FLOW*U*(sin(q.y*.0256/U+s.x*.289)*14.6+w*9.);
  float pleat=mix(.50,1.28,smoothstep(-.60,.70,psrd(vec2(q.x/(uFold*3.3)+o.y,q.y/(760.*U)+o.x),0.,g3)));
  vec2 u=vec2(q.x/uFold,q.y/(mix(560.,1500.,PULL)*U))+o.yx+vec2(w*.28*SLACK,0.); u.x+=psrd(u,t*.07,g1)*.16;
  float f1=psrd(u,t*.07,g1),f2=psrd(u*vec2(2.6,1.7)+o+vec2(f1*.25+w*.5*SLACK,4.),-t*.05,g2); float slope=(g1.x+g2.x*.34)*.52*DEEP*pleat;
  float top=(f1+f2*.22)*pleat,rate=abs(g1.x+g2.x*.57)/uFold; float over=smoothstep(.10,.10+mix(.62,max(.03,2.2*rate),smoothstep(-.18,.30,slope)),top);
  return vec3(slope,over*.95+exp(-abs(top-.10)/max(.02,1.3*rate))*smoothstep(.10,.45,slope)*.55,f1); }
void main(){
  vec2 c0=p,size=uBox.zw,s=p; float down=max(0.,p.y-uHem); float mx=size.x*.5; s.x=mx+(p.x-mx)/(1.+down*.0018); float V=sqrt(uU); vec2 lean=vec2(.08,.1);
  vec2 g; float d1=uHem-p.y+2.5*uU-psrd(vec2((s.x-mx)/(uFold*1.4),7.3)+vec2(uSeeds.x*9.1,uSeeds.x*17.3),0.,g)*min(2.6*uU,uFold*.05);
  if(d1>90.){ o=vec4(0.); return; }
  vec2 b=vec2(cos(lean.x),sin(lean.x)); vec2 r=vec2(s.x-mx,size.y*.5-p.y); vec3 f=folds(vec2(dot(r,b),dot(r,vec2(-b.y,b.x))),uSeeds.x);
  float calmer=1.; for(int i=0;i<2;i++){ vec4 l=i==0?uL0:uL1; vec2 e=(p-l.xy)/(l.z*1.2); calmer=min(calmer,1.-.25*exp(-dot(e,e))); }
  float slope=f.x*calmer; float thick=1.+(sqrt(1.+slope*slope*2.1)-1.)+f.y*calmer; float band=7.1*V;
  thick+=.62*smoothstep(-band-.7,-band+.7,d1)+.45*exp(-abs(d1+band)/.8)+1.2*exp(min(0.,d1)/.8);
  vec3 through=exp(-vec3(.33,.90,1.18)*thick),L=vec3(0.);
  vec2 c=p/uWeave; c.x+=f.z*1.6; c.y-=slope*.9; vec2 id=floor(c),fr=abs(fract(c)-.5); vec2 gs; float sx=psrd(vec2(id.x*7.31,p.y/19.),0.,gs),sy=psrd(vec2(p.x/23.,id.y*5.77),0.,gs);
  float wx=.30+.13*sx+.07*(h21(vec2(id.x,3.))-.5),wy=.30+.13*sy+.07*(h21(vec2(7.,id.y))-.5); float tx=smoothstep(wx-.16,wx+.16,fr.x),ty=smoothstep(wy-.16,wy+.16,fr.y); float cloth=mix(1.,mix(.50,1.,max(tx,ty))+tx*ty*1.5,.36);
  vec3 K=heat(2200.); vec2 bb=vec2(b.x,-b.y);
  for(int i=0;i<2;i++){ vec4 l=i==0?uL0:uL1; vec2 d=p-l.xy+bb*slope*l.z*.34; float dd=dot(d,d),zz=l.z*l.z;
    L+=(K*l.w*pow(1.+dd/(zz*1.3),-2.)*cloth+vec3(1.,.085,0.)*l.w*.0045*pow(1.+dd/(zz*32.),-1.7))*through*(1.-.55*clamp(slope,-1.2,1.2)*dot(d,bb)/sqrt(dd+zz*.5)); }
  float yl=dot(L,vec3(.2126,.7152,.0722)),lo=ez((c0.y-uHem)/max(uWords.x-uHem-6.,1.)*.92+.08)*smoothstep(uWords.y+190.,uWords.y+30.,c0.x); float bi=yl*(exp(3.9*lo)-1.)/48.4/.072; L/=sqrt(1.+bi*bi);
  vec3 col=devel(L); float lum=max(col.r,max(col.g,col.b)); col*=1.+(vec3(vn(p*1.6+3.),vn(p*1.6+41.),vn(p*1.6+77.))-.5)*.34*(1.-smoothstep(.05,.7,lum)); col+=vec3(.020,.012,.010)*(1.-lum);
  col=mix(col,vec3(11.,7.,6.)/255.,ez((c0.y-(size.y-uEnd))/uEnd));
  if(d1<-.7){ laid(col,1.); return; }
  float F=0.,dn=max(d1,0.); for(int i=0;i<2;i++){ vec4 l=i==0?uL0:uL1; vec2 v=vec2(p.x-l.x,uHem-l.y); F+=l.w*.17*pow(1.+dot(v,v)/(l.z*l.z*20.),-1.5); }
  float I=F*(exp(-dn/1.3)*.30+exp(-dn/3.)*.34+exp(-dn/9.)*.28+exp(-dn/26.)*.13)*(.80+.42*vn(vec2(p.x*.10,4.))); float over1=smoothstep(.7,-.7,d1);
  laid(mix(film(p,I,.40,uSeeds.x),col,over1),over1);
}`;
