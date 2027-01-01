// THE CLOTH OF THE APP, FOR THE WEB. Carried over line by line from the app's own shaders (igasm, features/art/shaders:
// film, silk, bed), so the sheet here is the sheet there: the same dye, the same threads, the same folds, the same sewn
// hem. What the web has more is THE THING under it: a height under the cloth, with the folds that run off its corners and
// the light of its screen coming through.
//
// Three pictures are made once for a window and kept: the folds as they were laid (LAID), the threads (THREADS) and how the
// cloth lies over the thing (LIES_OVER). What is drawn again while something moves (BED) only reads them, so it is light
// enough for sixty pictures a second on a phone.
//
// Everything is worked out in the icon's own units, 1024 of them across a phone (`unit()` of them to a point). Hyphens only.

/** Noise, film and thread: the app's own (FILM, CLOTH, GLOW, SILK). psrd: psrdnoise, Gustavson and McEwan 2021, MIT. */
const HAND = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 size; uniform float pull;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float sn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float ez(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
float psrd(vec2 x,float alpha,out vec2 g){
  vec2 uv=vec2(x.x+x.y*.5,x.y); vec2 i0=floor(uv),f0=fract(uv); float cmp=step(f0.y,f0.x); vec2 o1=vec2(cmp,1.-cmp);
  vec2 i1=i0+o1,i2=i0+vec2(1.); vec2 v0=vec2(i0.x-i0.y*.5,i0.y),v1=vec2(v0.x+o1.x-o1.y*.5,v0.y+o1.y),v2=vec2(v0.x+.5,v0.y+1.);
  vec2 x0=x-v0,x1=x-v1,x2=x-v2; vec3 iu=vec3(i0.x,i1.x,i2.x),iv=vec3(i0.y,i1.y,i2.y);
  vec3 h=mod(iu,289.); h=mod((h*51.+2.)*h+iv,289.); h=mod((h*34.+10.)*h,289.);
  vec3 psi=h*.07482+alpha; vec3 gx=cos(psi),gy=sin(psi); vec2 g0=vec2(gx.x,gy.x),g1=vec2(gx.y,gy.y),g2=vec2(gx.z,gy.z);
  vec3 w=max(.8-vec3(dot(x0,x0),dot(x1,x1),dot(x2,x2)),0.); vec3 w2=w*w,w4=w2*w2; vec3 gd=vec3(dot(g0,x0),dot(g1,x1),dot(g2,x2));
  vec3 dw=-8.*w2*w*gd; g=10.9*(w4.x*g0+dw.x*x0+w4.y*g1+dw.y*x1+w4.z*g2+dw.z*x2); return 10.9*dot(w4,gd); }
float ps(vec2 x,float a){ vec2 g; return psrd(x,a,g); }
float unit(){ return 2.547/clamp(size.x/402.,.93,1.7); }
// across: as on a phone; on a wider window everything hangs on its middle
float mid(float x,float s){ return x-size.x*s*.5+512.; }
float silk(vec2 uv,float am){ float pitch=2.55; float u=uv.x/pitch+2.6*sn(uv*vec2(.009,.013)); float id=floor(u),f=fract(u)-.5; float r1=h21(vec2(id,1.)),r2=h21(vec2(id,7.)); float prof=sqrt(max(0.,1.-f*f*3.7)); float k=abs(fract(uv.y/(pitch*9.)+r1)-.5);
  float dive=smoothstep(.085,.0,k)*(.10+.16*r2); float thin=sn(vec2(id*1.7+3.,uv.y/38.+r2*9.)),band=sn(vec2(u*.21,uv.y/190.)),weft=sn(vec2(uv.x/64.,uv.y/2.1))*.6+sn(vec2(uv.x/150.+7.,uv.y/4.4))*.4;
  return mix(1.,(.60+.40*prof)*(1.-dive)*(.74+.40*thin)*(.90+.20*band)*(.88+.24*weft)*1.24,am); }
// what a room lit from over the edge does to a slope: how light it is, and how much of the light it throws back
vec2 lies(vec2 g,float curved){ vec3 n=normalize(vec3(-g,1.)); const vec3 lr=vec3(-.4075,-.7131,.5705),hr=vec3(-.2299,-.4024,.8861); float r=max(dot(n,hr),0.),r2=r*r,r6=r2*r2*r2;
  return vec2(max(0.,dot(n,lr)*.75+.25)/.6779*(1.-.42*max(curved,0.))*(1.+.10*max(-curved,0.)),max(0.,r6*r6*r6*r6*r2-.0432)*.9+max(0.,r6-.484)*.16); }
vec3 glow(float v){ v=max(v,1e-5); return vec3(5.6*pow(v,.60),2.15*pow(v,1.28),1.05*pow(v,2.05)+.012*pow(v,.42))*smoothstep(0.,.00012,v); }
vec3 devel(vec3 L){ float k=dot(L,vec3(.2126,.7152,.0722)); L+=k*vec3(.02,.06,.075)*smoothstep(.15,2.2,k); L=1.-exp(-L); return mix(L*12.92,1.055*pow(max(L,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),L)); }
`;

/** The edge of the sheet lies this far under the top of its own picture. */
export const OVER = 30;

export const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a*2.-1.,0.,1.); }`;

/** THE FOLDS, LAID ONCE. All long folds leave one place where a hand has drawn the sheet up, outside the window at its upper
 *  right: they lie and never hang. Kept: how steep the cloth is (r, g) and how much of it lies on itself (b). */
export const LAID = `${HAND}
uniform float grain; uniform float way; out vec4 o;
float folds(vec2 p,vec2 c){ vec2 q=p-c; float r=length(q),a=atan(-q.x,q.y); a+=.030*ps(p/520.,1.);
  vec2 u=vec2(a*2.79+12.55+way,r/1700.+2.59); float v=ps(u,.37); v=ps(u+vec2(.6*v,0.),.37); v=ps(u+vec2(.6*v,0.),.37); float w=ps(u*vec2(2.3,1.2)+vec2(5.1+v*.25,3.7),0.);
  return 120.*smoothstep(-60.,460.,r)*(v+.1*w)+2.2*ps(p/vec2(170.,230.)+7.,.5); }
void main(){
  vec2 p0=gl_FragCoord.xy/grain; float s=unit(),e=1.5; vec2 p=p0*s,c=vec2(pull*s,(${OVER}.-58.*2.547/s)*s);
  p.x=mid(p.x,s); c.x=mid(c.x,s); float h=folds(p,c); vec2 g=vec2(folds(p+vec2(e,0.),c)-h,folds(p+vec2(0.,e),c)-h)/e; float lap=clamp((folds(p+vec2(16.,-16.),c)+folds(p+vec2(-16.,16.),c)-2.*h)/16.,-1.,1.);
  o=vec4(g,lap,1.); }`;

/** THE THREADS, woven once, as fine as the glass can show them. They follow the folds a little. */
export const THREADS = `${HAND}
uniform sampler2D laid; uniform vec2 room; uniform float dense; out vec4 o;
void main(){ vec2 p0=gl_FragCoord.xy/dense; float s=unit(); vec2 p=p0*s; vec3 c=texture(laid,p0/room).rgb; float shade=lies(c.xy,c.z).x*.5;
  o=vec4(vec3(silk(vec2(p.x*.985-p.y*.17,p.y*.985+p.x*.17)+vec2(12.,7.)*(shade-.5),.62)*.7),1.); }`;

/** HOW THE CLOTH LIES OVER THE THING, in the thing's own place (its middle in the middle of the picture). It is drawn taut over
 *  the top, rounds the edge, and comes down to the bed like a tent that is not equally wide everywhere; at the corners there
 *  is too much of it, and it falls into pleats that run away from there. Kept: how steep (r, g), how much lies on itself (b),
 *  and how high it stands (a). */
export const LIES_OVER = `${HAND}
uniform vec2 room; uniform float grain; uniform vec3 body; uniform float tall; out vec4 o;
float box(vec2 q,vec2 b,float r){ vec2 d=abs(q)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
// one corner: a ridge runs out from it, hollows on both sides, and a smaller ridge beyond one of them
float pleats(float a,float who,float far){ float j1=h21(vec2(who,1.3))-.5,j2=h21(vec2(who,4.7))-.5,j3=h21(vec2(who,8.1))-.5,m=.785+j1*.34; a+=(.30*j2)*far+.12*ps(vec2(far*1.1,who),0.);
  float open=.22+.07*far; vec4 x=(a-m-vec4(0.,.58+.12*j3,-.60+.12*j2,-1.06+.1*j3))/(open*vec4(1.,1.15,1.30,1.)); vec4 b=exp(-x*x); return dot(b,vec4(1.,-.70,-.78,.40)); }
vec2 high(vec2 q){ float k=body.x/120.; float sd=box(q,body.xy,body.z),turn=atan(q.y+.013,q.x+.017);
  float wide=k*(40.+9.*ps(vec2(turn*1.1,2.3),0.)+6.*ps(q/(80.*k),.0)),sp=3.6*log(1.+exp(sd/3.6)),tent=pow(max(0.,1.-sp/wide),1.75);
  vec2 r=clamp(abs(q)/body.xy,0.,1.); float h=tall*tent*(1.+.05*ps(q/(95.*k)+4.,0.))+.42*tall*(1.-pow(r.x,2.4))*(1.-pow(r.y,7.))*(1.+.12*ps(q/(150.*k)+9.,0.));
  vec2 e=abs(q)-(body.xy-body.z); float far=length(e),a=atan(e.y+.011,e.x+.013),who=(q.x>0.?3.7:0.)+(q.y>0.?8.3:0.),side=smoothstep(-.80,.20,a)*smoothstep(2.37,1.37,a),out1=max(far-body.z,0.);
  h+=tall*side*(q.y>0.?.30:1.)*pleats(a,who,out1/(100.*k))*smoothstep(0.,24.*k,out1)*.60*exp(-out1/(60.*k));
  return vec2(h,tent); }
void main(){ vec2 q=gl_FragCoord.xy/grain-room*.5; float e=1.; vec2 h=high(q); vec2 g=vec2(high(q+vec2(e,0.)).x-h.x,high(q+vec2(0.,e)).x-h.x)/e;
  float d=5.,lap=(high(q+vec2(d,0.)).x+high(q-vec2(d,0.)).x+high(q+vec2(0.,d)).x+high(q-vec2(0.,d)).x-4.*h.x)/d; vec2 m=min(q+room*.5,room*.5-q); float end=ez(min(m.x,m.y)/28.);
  o=vec4(g*end,clamp(lap,-1.,1.)*end,h.y*end); }`;

/** THE BED: one sheet of deep wine over the lower part of the window, clear above its hem. */
export const BED = `${HAND}
uniform sampler2D laid; uniform sampler2D threads; uniform sampler2D lain;
uniform float dense; uniform vec2 room; uniform vec2 weave; uniform float hem; uniform float lag; uniform float plain; uniform float night;
uniform vec4 thing; uniform vec4 body; uniform vec2 about; uniform float lift; uniform vec4 lamp; uniform vec4 foot; uniform float burn; uniform float fade; uniform vec4 touch[5]; uniform float warm[5];
out vec4 o;
float box(vec2 q,vec2 b,float r){ vec2 d=abs(q)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
float slope(float x,float s){ return clamp((x/s-size.x*.5)/min(size.x*.5,720.),-1.5,1.5); }
float topY(float x,float s){ float t=slope(x,s); return (${OVER}.+1.4+3.3*t+1.6*t*t*t)*s+5.*ps(vec2(mid(x,s)/215.,3.1),0.); }
float hemY(float x,float s){ return topY(x,s)+(33.+2.2*slope(x,s))*s+4.6*ps(vec2(mid(x,s)/270.,8.4),0.); }
// how high the lining stands that is turned down over the sheet: a roll at the edge, a few soft folds, and the hem that lifts itself a little
float lining(vec2 p,vec2 c,float t0,float h0){ float y=p.y-t0; vec2 q=p-c; float a=atan(-q.x,q.y),r=length(q)/1300.; float k=ps(vec2(a*2.3+4.9,r),1.2); k=ps(vec2(a*2.3+4.9+.42*k,r),1.2);
  float roll=clamp(1.-y/26.,0.,1.),up=max(h0-p.y,0.)/30.; return 20.*sqrt(max(0.,1.-roll*roll))+(40.*k*smoothstep(-20.,90.,y))*(1.-plain)+13.*exp(-up*up); }
float cooling(float h,float l){ return mix(1.,pow(1.-h,1.7),smoothstep(8.,90.,l)); }
vec2 at(vec2 p){ vec2 q=p-thing.xy; return vec2(q.x*thing.z+q.y*thing.w,q.y*thing.z-q.x*thing.w); }
void main(){
  vec2 w0=vec2(gl_FragCoord.x/dense,size.y-gl_FragCoord.y/dense);
  // over the thing the edge has further to go: it rises there
  float here=box(at(vec2(w0.x,hem+6.)),body.xy,body.z),rise=lift*body.w*smoothstep(34.,-10.,here);
  vec2 p0=vec2(w0.x,w0.y-hem+${OVER}.+rise); float s=unit(),d=p0.y-${OVER}.; if(d<-12.){ o=vec4(0.); return; }
  vec2 p=p0*s; float t0=${OVER}.*s,h0=t0+34.*s; bool edge=d<54.; if(edge){ t0=topY(p.x,s); h0=hemY(p.x,s); }
  float aside=1.-.62*ez((abs(w0.x-size.x*.5)-250.)/680.),dt=p.y-t0,dl=h0-p.y; d=max(dt/s,0.); float see=1.-plain,taut=clamp(abs(lag)/70.,0.,1.)*see;
  // under the edge, on the thing itself, a breath of shade
  float contact=.55*lift*smoothstep(3.,-3.,box(at(w0),body.xy,body.z));
  if(dt<-3.*s){ o=vec4(0.,0.,0.,contact*exp(-max(-dt/s-2.,0.)/3.6)); if(-dt/s>11.) o=vec4(0.); return; }
  // what shines: the thing's own light, and a finger, under which the cloth lies smooth
  vec2 q=at(w0); float sd=box(q,body.xy,body.z),f=0.,calm=1.;
  for(int i=0;i<5;i++){ if(warm[i]<=0.) continue; vec2 a=w0-touch[i].xy,b=touch[i].zw-touch[i].xy; float h=clamp(dot(a,b)/max(dot(b,b),1.),0.,1.); vec2 m=a-b*h; float r=dot(m,m),k=warm[i]*cooling(h,length(b)); f+=k*(exp(-r/1300.)+.28*exp(-sqrt(r)/40.)); calm*=1.-.5*k*exp(-r/3600.); }
  vec4 over=texture(lain,q/about+.5); vec2 og=vec2(over.x*thing.z-over.y*thing.w,over.x*thing.w+over.y*thing.z)*lift;
  // the folds over it bend its outline, and behind it, away from the room's own light, the cloth lies in its shadow
  vec2 from=vec2(p0.x,p0.y-lag*(1.-exp(-d/170.))*.8); vec3 c=texture(laid,from/room).rgb; vec2 b2=vec2(c.x*thing.z+c.y*thing.w,c.y*thing.z-c.x*thing.w),ql=q+b2*9.;
  vec2 lq=(ql-lamp.xy)/lamp.z; lq.y*=lq.y>0.?.92:.74; float near=dot(lq,lq),soft=box(ql,body.xy-3.,body.z*1.5),pen=24.*min(near*.22,1.)*step(.001,lamp.w),in0=smoothstep(9.+pen,-15.-pen,soft),out0=max(soft,0.);
  vec2 fq=(ql-foot.xy)/foot.z; float shines=lamp.w*(.92*exp(-near)+.060*exp(-near*.42)+.0016*exp(-near*.07))+foot.w*exp(-dot(fq,fq)),all=lamp.w+foot.w;
  float v=in0*shines+(.070*exp(-out0/11.)+.011*exp(-out0/34.))*(.10*all+.90*shines)*(1.-in0);
  vec2 away=vec2(.50,.86)*26.,qa=q-vec2(away.x*thing.z+away.y*thing.w,away.y*thing.z-away.x*thing.w); float behind=clamp(texture(lain,qa/about+.5).w-over.w,0.,1.)*lift;
  vec3 L=vec3(0.);
  if(dl<1.5*s){
    // the sheet, a breath behind its edge
    float on=over.w*lift;
    vec2 g=c.xy*mix(1.,.66,on)*mix(1.,.80,smoothstep(70.,0.,sd)*lift)+og; float lap=c.z*mix(1.,.7,on)+over.z*lift;
    vec2 li=lies(g,clamp(lap,-1.,1.)); float shade=mix(1.,.10+.90*li.x,see*calm*(1.+.35*taut)),sheen=li.y*see*calm; shade=max(shade,.10);
    vec2 gq=vec2(g.x*thing.z+g.y*thing.w,g.y*thing.z-g.x*thing.w); float faces=1.-.62*clamp(dot(gq,lq)/sqrt(near+.30),-1.1,1.1);
    float thick=.75*(sqrt(1.+dot(g,g)*1.7)-1.)+max(lap,0.)+.10*max(-lap,0.);
    float wv=texture(threads,from/weave).r/.7,dn=d*night,sky=(.200*exp(-dn/62.)+.085*exp(-dn/330.))*aside+.0035;
    L=sky*(vec3(1.,.0425,.0665)*shade+vec3(.52,.036,.052)*sheen); float low=max(-dl,0.); L*=1.-(.60*exp(-low/13.)+.30*exp(-low/52.)); L*=mix(1.,wv,.72)*(1.-.62*behind*ez((40.-q.y)/120.+.35));
    // the light through it: it falls off by itself, thick cloth keeps it back, and where words stand there is only as much as they can bear
    float z=ez((w0.y-burn+fade)/fade),most=.0017,l=(v*pow(1./(1.+v*v/most/most),.5*z)*mix(1.,faces,see)+f*mix(.022,.0062,z))*exp(-2.6*min(thick,1.5)*see);
    L+=glow(l)*mix(1.,wv,.42);
  }
  if(edge&&dl>-1.5*s){
    // the lining, turned down over it, with its hem sewn by hand
    float e=1.5,vl=v/.085; vec2 c=vec2(max(pull,size.x*1.11)*s,(${OVER}.-58.*2.547/s)*s); float h=lining(p,c,t0,h0); vec2 g=vec2(lining(p+vec2(e,0.),c,topY(p.x+e,s),hemY(p.x+e,s))-h,lining(p+vec2(0.,e),c,t0,h0)-h)/e+og*.55; vec2 on=lies(g,0.);
    float two=.9*smoothstep(29.,26.,dl)+.7*(sqrt(1.+dot(g,g)*1.6)-1.),wl=silk(vec2(p.x*.91+p.y*.41,p.y*.91-p.x*.41)+g*8.,.62*see),sky=.148*aside;
    vec3 T=sky*(vec3(1.,.046,.071)*on.x+vec3(.52,.050,.068)*on.y)+glow((min(vl,1.6)*.013+f*.014)*exp(-1.1*two))*mix(1.,wl,.6); T*=1.-.34*exp(-abs(dl-28.)/2.4);
    float sp=17.,hx=p.x/sp,ix=floor(hx),j1=h21(vec2(ix,3.))-.5,j2=h21(vec2(ix,9.))-.5; vec2 sq=vec2((fract(hx)-.5)*sp-j1*1.6,dl-17.5-j2*1.5),sa=vec2(-4.9,-1.-j2),ba=vec2(9.8,2.+j1+j2),pa=sq-sa,pb=pa-vec2(.8,-2.); float bb=dot(ba,ba),h1=clamp(dot(pa,ba)/bb,0.,1.),st=length(pa-ba*h1)-1.75,sh=length(pb-ba*clamp(dot(pb,ba)/bb,0.,1.))-2.1;
    T*=1.+.16*cos((fract(hx)-.5)*6.2832)*exp(-pow((dl-17.5)/9.,2.))*sign(dl-17.49)*smoothstep(0.,3.,abs(dl-17.5))*see; T*=1.-.55*smoothstep(1.8,-1.2,sh)*see;
    vec3 sewn=(vec3(.080,.0135,.0135)*aside+T*1.25+glow(min(vl,1.6)*.012)*.4)*(1.+.40*clamp((sq.y+1.2)/2.4,-1.,1.)); T=mix(T,sewn,smoothstep(.75,-.75,st)*.92*see)*mix(1.,wl,.78);
    // light on the roll of the edge, from under it
    T+=glow(.0030+min(.30*vl*vl,.5)+.010*f)*(exp(-pow((dt-3.6)/3.4,2.))+.10*exp(-max(dt,0.)/15.))*mix(1.,wl,.7)+glow(.0012+.03*min(vl,1.6))*exp(-pow((dl-1.6)/1.5,2.))*.8;
    float fz=.9*(vn(p/7.)-.5)+.30*(vn(p*1.1)-.5); L=mix(L,T,clamp((dl+fz)*2.1/s+.5,0.,1.));
  }
  float fr=.45*(vn(p/7.)-.5)+.15*(vn(p*1.1)-.5),a1=clamp((dt+fr)*2.1/s+.5,0.,1.);
  vec3 ink=(devel(L+vec3(.0075,.0013,.0027))+(h21(gl_FragCoord.xy*.37+3.)-.5)*.010)*a1; o=vec4(clamp(ink,0.,1.),max(a1,contact*(1.-a1))); }`;
