/* A small 3D engine: soft toy look, instanced shapes, one sun with shadows, one warm lamp, glowing sprites. */
window.GL=(()=>{
const cv=document.getElementById('view'),gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
const V3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],nor:a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l];},cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]};
const mul4=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;};
const persp=(f,a,n,F)=>{const t=1/Math.tan(f/2),d=1/(n-F);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(F+n)*d,-1,0,0,2*F*n*d,0]);};
const ortho=(s,n,F)=>new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(F-n),0,0,0,-(F+n)/(F-n),1]);
const look=(e,t,u=[0,1,0])=>{const z=V3.nor(V3.sub(e,t)),x=V3.nor(V3.cross(u,z)),y=V3.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V3.dot(x,e),-V3.dot(y,e),-V3.dot(z,e),1]);};
/* 3x4 matrices, row major */
const mat=(x=0,y=0,z=0,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx)=>{const a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz);
 return[(a*e+b*d*f)*sx,(b*d*e-a*f)*sy,b*c*sz,x,c*f*sx,c*e*sy,-d*sz,y,(a*d*f-b*e)*sx,(b*f+a*d*e)*sy,a*c*sz,z];};
const mm=(A,B)=>{const o=new Array(12);for(let r=0;r<3;r++){const i=r*4,a=A[i],b=A[i+1],c=A[i+2];o[i]=a*B[0]+b*B[4]+c*B[8];o[i+1]=a*B[1]+b*B[5]+c*B[9];o[i+2]=a*B[2]+b*B[6]+c*B[10];o[i+3]=a*B[3]+b*B[7]+c*B[11]+A[i+3];}return o;};
if(!gl){const no=()=>{},hx=h=>typeof h==='string'?[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255):h;return{off:true,mat,mm,put:no,glow:no,render:no,size:no,pace:no,drop:no,spot:()=>null,hex:hx,get W(){return innerWidth;},get H(){return innerHeight;},cap:1};}
/* ---- shapes ---- */
const shapes={};
const add=(name,P,N,I)=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);const buf=(d,t=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b;};buf(new Float32Array(P));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);buf(new Float32Array(N));gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);buf(new Uint16Array(I),gl.ELEMENT_ARRAY_BUFFER);
 const ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);for(let k=0;k<5;k++){gl.enableVertexAttribArray(2+k);gl.vertexAttribPointer(2+k,4,gl.FLOAT,false,80,k*16);gl.vertexAttribDivisor(2+k,1);}gl.bindVertexArray(null);shapes[name]={vao,ib,n:I.length,d:new Float32Array(20*64),c:0,cap:0};};
const grid=(name,u,v,f)=>{const P=[],N=[],I=[],e=1e-3;for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){const a=i/u,b=j/v,p=f(a,b);P.push(...p);let q;const bb=Math.min(1-2*e,Math.max(2*e,b)),o=f(a,bb),du=V3.sub(f(a+e,bb),o),dv=V3.sub(f(a,bb+e),o);q=V3.nor(V3.cross(dv,du));N.push(...q);}for(let j=0;j<v;j++)for(let i=0;i<u;i++){const k=j*(u+1)+i,l=k+u+1;I.push(k,l,k+1,k+1,l,l+1);}add(name,P,N,I);};
const TAU=Math.PI*2;
grid('ball',24,16,(a,b)=>{const t=a*TAU,p=b*Math.PI;return[-Math.sin(p)*Math.cos(t),Math.cos(p),Math.sin(p)*Math.sin(t)];});
{const prof=[[0,1],[.86,1],[.95,.985],[.99,.94],[1,.88],[1,-.88],[.99,-.94],[.95,-.985],[.86,-1],[0,-1]];const P=[],N=[],I=[],U=32;const nr=[[0,1],[0,1],[.38,.92],[.8,.6],[1,0],[1,0],[.8,-.6],[.38,-.92],[0,-1],[0,-1]];prof.forEach((q,j)=>{for(let i=0;i<=U;i++){const t=i/U*TAU;P.push(-q[0]*Math.cos(t),q[1],q[0]*Math.sin(t));N.push(-nr[j][0]*Math.cos(t),nr[j][1],nr[j][0]*Math.sin(t));}});for(let j=0;j<prof.length-1;j++)for(let i=0;i<U;i++){const k=j*(U+1)+i,l=k+U+1;I.push(k,l,k+1,k+1,l,l+1);}add('cyl',P,N,I);}
grid('cone',20,6,(a,b)=>{const t=a*TAU,r=b<.8?b/.8*.96+.04*(b>0):1-(b-.8)/.2,y=b<.8?1-b/.8*2:-1;return[-r*Math.cos(t),y,r*Math.sin(t)];});
const tor=(name,R,arc,u,v)=>grid(name,u,v,(a,b)=>{const t=(a-.5)*arc+Math.PI/2,p=b*TAU,r=1+R*Math.cos(p);return[r*Math.cos(t),r*Math.sin(t),-R*Math.sin(p)];});
tor('ring',.2,TAU,32,10);tor('thin',.06,TAU,36,8);tor('arc',.13,Math.PI*.8,14,8);
/* soft box, and a pillow that is thin at its seams */
const cube=(name,n,f)=>{const P=[],N=[],I=[];for(let s=0;s<6;s++){const o=P.length/3;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=i/n*2-1,b=j/n*2-1,q=[[a,b,1],[-a,b,-1],[1,b,-a],[-1,b,a],[a,1,-b],[a,-1,b]][s],[p,m]=f(q);P.push(...p);N.push(...m);}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=o+j*(n+1)+i,l=k+n+1;I.push(k,k+1,l,k+1,l+1,l);}}add(name,P,N,I);};
const soft=(name,r,n)=>cube(name,n,q=>{const w=q.map(c=>Math.sign(c)*Math.min(1,Math.abs(c)<.999?1-(1-Math.abs(c)):1)),c=w.map(v=>Math.max(-1+r,Math.min(1-r,v))),d=V3.nor(V3.sub(w,c));return[[c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r],d];});
/* extra rows near the edge keep the rounded corners smooth */
const edge=(r)=>v=>{const s=Math.sign(v),a=Math.abs(v);return s*(a<.5?a*2*(1-r):(1-r)+(a-.5)*2*r);};
const soft2=(name,r,n)=>{const e=edge(r);cube(name,n,q=>{const w=q.map(e),c=w.map(v=>Math.max(-1+r,Math.min(1-r,v))),d=V3.nor(V3.sub(w,c));return[[c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r],d];});};
soft2('box',.16,8);soft2('puff',.55,10);
{const pw=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);grid('pillow',36,18,(a,b)=>{const t=a*TAU,p=b*Math.PI,sp=Math.pow(Math.max(0,Math.sin(p)),.62),c=-Math.cos(t),d=Math.sin(t),x=pw(c,.42),z=pw(d,.42),k=1+.07*Math.pow(Math.abs(c*d)*2,3);return[x*sp*k,pw(Math.cos(p),1.15),z*sp*k];});}
{const P=[],N=[],I=[],pt=[];for(let i=0;i<10;i++){const t=i*TAU/10+Math.PI/2,r=i%2?.46:1;pt.push([r*Math.cos(t),r*Math.sin(t)]);}for(const s of[1,-1]){const o=P.length/3;P.push(0,0,.42*s);N.push(0,0,s);pt.forEach((p,i)=>{P.push(p[0],p[1],.13*s);N.push(...V3.nor([p[0]*.5,p[1]*.5,s*.8]));});for(let i=0;i<10;i++)s>0?I.push(o,o+1+i,o+1+(i+1)%10):I.push(o,o+1+(i+1)%10,o+1+i);}pt.forEach((p,i)=>{const q=pt[(i+1)%10],o=P.length/3,n=V3.nor([q[1]-p[1],-(q[0]-p[0]),0]);for(const[a,s]of[[p,1],[p,-1],[q,1],[q,-1]]){P.push(a[0],a[1],.13*s);N.push(...n);}I.push(o,o+1,o+2,o+2,o+1,o+3);});add('star',P,N,I);}
/* ---- shaders ---- */
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a);}return{p,u};};
const VIN='layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 m0;layout(location=3)in vec4 m1;layout(location=4)in vec4 m2;layout(location=5)in vec4 col;layout(location=6)in vec4 mt;vec3 wp(){vec4 q=vec4(p,1);return vec3(dot(m0,q),dot(m1,q),dot(m2,q));}';
const NOISE='float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}';
const main=prog(VIN+`uniform mat4 vp,sp;out vec3 W,N,O;out vec4 C,M,S;flat out vec3 Z;void main(){vec3 w=wp();W=w;O=p;vec3 a=vec3(m0.x,m1.x,m2.x),b=vec3(m0.y,m1.y,m2.y),c=vec3(m0.z,m1.z,m2.z);Z=vec3(length(a),length(b),length(c));N=n.x*a/max(dot(a,a),1e-6)+n.y*b/max(dot(b,b),1e-6)+n.z*c/max(dot(c,c),1e-6);C=col;M=mt;S=sp*vec4(w+normalize(N)*.035,1);gl_Position=vp*vec4(w,1);}`,
`in vec3 W,N,O;in vec4 C,M,S;flat in vec3 Z;out vec4 o;uniform vec3 eye,sun,sunC,skyC,gndC,fogC,lampP,lampC;uniform float fogD,time,shOn;uniform sampler2DShadow sh;`+NOISE+`
float shadow(){vec3 q=S.xyz/S.w*.5+.5;if(q.z>1.||any(lessThan(q.xy,vec2(0)))||any(greaterThan(q.xy,vec2(1))))return 1.;float s=0.,e=1./1536.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(sh,vec3(q.xy+vec2(i,j)*e*1.3,q.z-.0012));return s/9.;}
void main(){vec3 n=normalize(N),v=normalize(eye-W);vec3 c=C.rgb;float k=M.x,fz=1.;vec3 q=O*Z;
if(k>.5&&k<1.5){float f=ns(vec3(q.x*34.,q.y*11.,q.z*34.)),g=ns(q*5.);c*=.80+.30*f+.12*g;n=normalize(n+(f-.5)*.30*vec3(ns(q*41.)-.5,.2,ns(q*37.+9.)-.5)*2.);fz=1.25;}
else if(k>1.5&&k<2.5){float s=step(.5,fract(q.x*1.6+.25));c=mix(c,c*.82+.12,s);}
else if(k>2.5&&k<3.5){vec2 g=fract(q.xz*.5)-.5;vec2 id=floor(q.xz*.5);float ch=mod(id.x+id.y,2.);c*=mix(.90,1.05,ch);float l=min(.5-abs(g.x),.5-abs(g.y));c*=.86+.14*smoothstep(0.,.02,l);}
else if(k>3.5&&k<4.5){vec2 g=fract(q.xz*.9)-.5;float d=length(g);c=mix(c,vec3(1.,.93,.62),smoothstep(.15,.12,d));}
else if(k>4.5&&k<5.5){float w=fract(q.x*.62+.5);float l=min(w,1.-w);c*=.90+.16*ns(vec3(q.x*2.,q.y*2.,q.z*.7)*3.)+.05*step(.5,fract(floor(q.x*.62+.5)*.5));c*=.80+.20*smoothstep(0.,.03,l);}
else if(k>5.5&&k<6.5){float f=ns(W*vec3(1.3,1.,1.3));c*=.93+.12*f;c+=.18*step(.93,ns(W*17.))*vec3(.8,.9,1.);}
else if(k>6.5&&k<7.5){float f=ns(W*vec3(2.3,1.,2.3)+40.),g=ns(W*.6+40.);c*=.84+.12*f+.18*g;}
else if(k>7.5&&k<8.5){float a=fract(q.x*.9+q.z*.9);c=mix(c,c*.72+vec3(.05,.03,.12),smoothstep(.46,.5,a)*smoothstep(1.,.96,a));}
float nl=dot(n,sun),s=mix(1.,shadow(),shOn);float d=smoothstep(-.25,.75,nl)*mix(.30,1.,s*smoothstep(-.05,.25,nl)+.0);
vec3 amb=mix(gndC,skyC,n.y*.5+.5);vec3 L=amb+sunC*d;vec3 lp=lampP-W;float ld=length(lp);L+=lampC*max(0.,dot(n,lp/ld)*.6+.4)/(1.+ld*ld*.045);
vec3 col=c*L;float r=pow(1.-max(0.,dot(n,v)),2.6)*M.z*fz;col+=r*(skyC*.9+sunC*.25)*(.45+.55*c)*(.5+.5*n.y+.25);
vec3 hv=normalize(sun+v);col+=M.y*sunC*(pow(max(0.,dot(n,hv)),60.)*.9*s+pow(max(0.,dot(n,hv)),9.)*.10);col+=c*C.a;
float f=1.-exp(-pow(max(0.,length(eye-W)-fogD*.35)/fogD,2.));col=mix(col,fogC,f);col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.10);col=col/(1.+max(vec3(0),col-.75)*.55);o=vec4(pow(clamp(col,0.,1.),vec3(.94)),M.w);}`);
const shp=prog(VIN+'uniform mat4 sp;void main(){gl_Position=sp*vec4(wp(),1);}','void main(){}');
const sky=prog('out vec2 U;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);U=q*2.-1.;gl_Position=vec4(U,.9999,1);}',`in vec2 U;out vec4 o;uniform mat4 iv;uniform vec3 a,b,c,moon;uniform float stars,gal,time,aur,msz;`+NOISE+`
void main(){vec4 q=iv*vec4(U,1,1),e=iv*vec4(U,-1,1);vec3 d=normalize(q.xyz/q.w-e.xyz/e.w);float y=d.y;vec3 k=mix(b,a,smoothstep(0.02,.75,y));k=mix(c,k,smoothstep(-.18,.16,y));
if(stars>0.){vec3 g=d*90.;vec3 i=floor(g);float h=h1(i);vec3 f=fract(g)-.5;float s=step(.945,h)*smoothstep(.42,.0,length(f))*1.3*(.55+.45*sin(time*1.6+h*900.));k+=stars*s*vec3(1.,.95,1.)*smoothstep(-.05,.3,y);}
if(gal>0.){vec3 m=normalize(vec3(.35,.62,-1.));float u=dot(d,m);vec3 t=normalize(cross(vec3(0,1,0),m)),w=cross(m,t);vec2 p=vec2(dot(d,t),dot(d,w)*2.1+dot(d,t)*.5);float r=length(p),an=atan(p.y,p.x)+r*9.-time*.02;float arm=.5+.5*cos(an*2.);float g=step(0.,u)*(exp(-r*7.)*.75+exp(-r*3.4)*arm*.42*(.55+.75*ns(vec3(p*9.,1.))));k+=gal*g*mix(vec3(.75,.35,1.),vec3(1.,.85,.75),exp(-r*9.));}
if(aur>0.){float w=ns(vec3(d.x*3.+time*.05,d.z*3.,time*.06));float l=smoothstep(.12,.32,y)*smoothstep(.85,.35,y);k+=aur*l*pow(w,2.)*mix(vec3(.2,1.,.7),vec3(.8,.35,1.),w*.9);}
if(msz>0.){float u=dot(d,moon);float r=acos(clamp(u,-1.,1.));k+=vec3(1.,.9,.7)*.30*exp(-r*r/(msz*msz*9.));float mk=smoothstep(msz,msz*.96,r);k=mix(k,vec3(1.,.95,.82)*(.86+.18*ns(d*22.)),mk);}
o=vec4(k,1);}`);
const spr=prog('layout(location=0)in vec4 a;layout(location=1)in vec4 c;layout(location=2)in vec2 k;uniform mat4 vp;uniform vec3 R,T;out vec2 U;out vec4 C;flat out float K;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;U=q;C=c;K=k.x;float s=sin(k.y),e=cos(k.y);q=mat2(e,s,-s,e)*q;gl_Position=vp*vec4(a.xyz+(R*q.x+T*q.y)*a.w,1);}',`in vec2 U;in vec4 C;flat in float K;out vec4 o;float sg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
void main(){float r=length(U),a=0.;vec3 c=C.rgb;if(K<.5){a=pow(max(0.,1.-r),2.);}
else if(K<1.5){float t=atan(U.x,U.y),m=cos(floor(.5+t*.7957747)*1.2566371-t)*r;a=smoothstep(.62,.5,m+ .16*(r-.4));a=max(a,0.);c+=.25*(1.-r);}
else if(K<2.5){a=smoothstep(.12,.04,abs(r-.82));}
else if(K<3.5){float d=min(sg(U,vec2(-.5,.55),vec2(.5,.55)),min(sg(U,vec2(.5,.55),vec2(-.5,-.55)),sg(U,vec2(-.5,-.55),vec2(.5,-.55))));a=smoothstep(.34,.28,d);c=mix(vec3(.30,.13,.62),c,smoothstep(.20,.15,d));}
else if(K<4.5){vec2 p=U*1.15;p.y=p.y*1.05+.25-abs(p.x)*.62;a=smoothstep(.78,.70,length(p*vec2(1.,1.12)));}
else if(K<5.5){a=smoothstep(1.,.25,r)*.9;}
else if(K<6.5){a=step(abs(U.x),.8)*step(abs(U.y),.42);}
else {a=smoothstep(1.,.94,r);c=mix(c*.78,c,smoothstep(.80,.72,r));c+=.25*smoothstep(.5,.1,length(U-vec2(-.3,.35)));}
a*=abs(C.a);if(a<.004)discard;o=vec4(c*a,C.a<0.?0.:a);}`);
const sv=gl.createVertexArray(),sb=gl.createBuffer();gl.bindVertexArray(sv);gl.bindBuffer(gl.ARRAY_BUFFER,sb);[[0,4,0],[1,4,16],[2,2,32]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,40,o);gl.vertexAttribDivisor(l,1);});gl.bindVertexArray(null);
let sd=new Float32Array(10*600),sc=0;const empty=gl.createVertexArray();
const SZ=1536,dt=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dt);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SZ,SZ,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dt,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
/* ---- drawing calls ---- */
const hexes=new Map(),hex=h=>{if(typeof h!=='string')return h;let v=hexes.get(h);if(!v){const n=parseInt(h.slice(1),16);v=[(n>>16)/255,(n>>8&255)/255,(n&255)/255].map(c=>Math.pow(c,1.25));hexes.set(h,v);}return v;};
/* o: k pattern · g gloss · r rim · e glow */
const put=(name,m,col,o)=>{const s=shapes[name];if((s.c+1)*20>s.d.length){const n=new Float32Array(s.d.length*2);n.set(s.d);s.d=n;}const d=s.d,i=s.c++*20;for(let k=0;k<12;k++)d[i+k]=m[k];const c=hex(col);d[i+12]=c[0];d[i+13]=c[1];d[i+14]=c[2];d[i+15]=o?.e||0;d[i+16]=o?.k||0;d[i+17]=o?.g??.25;d[i+18]=o?.r??.55;d[i+19]=1;};
const glow=(x,y,z,s,col,a=1,kind=0,rot=0,addv=kind===0)=>{if((sc+1)*10>sd.length){const n=new Float32Array(sd.length*2);n.set(sd);sd=n;}const c=hex(col),i=sc++*10;sd[i]=x;sd[i+1]=y;sd[i+2]=z;sd[i+3]=s;sd[i+4]=c[0];sd[i+5]=c[1];sd[i+6]=c[2];sd[i+7]=addv?-a:a;sd[i+8]=kind;sd[i+9]=rot;};
let W=1,H=1,D=1,cap=Math.min(2,devicePixelRatio||1),VP=null,cost=16,bad=0;
const size=()=>{const r=cv.getBoundingClientRect();W=r.width||1;H=r.height||1;D=Math.min(cap,Math.sqrt(2.6e6/(W*H)));cv.width=Math.round(W*D);cv.height=Math.round(H*D);};
const inv=m=>{const a=m,r=new Float32Array(16),b=[a[0]*a[5]-a[1]*a[4],a[0]*a[6]-a[2]*a[4],a[0]*a[7]-a[3]*a[4],a[1]*a[6]-a[2]*a[5],a[1]*a[7]-a[3]*a[5],a[2]*a[7]-a[3]*a[6],a[8]*a[13]-a[9]*a[12],a[8]*a[14]-a[10]*a[12],a[8]*a[15]-a[11]*a[12],a[9]*a[14]-a[10]*a[13],a[9]*a[15]-a[11]*a[13],a[10]*a[15]-a[11]*a[14]],d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);
 r[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;r[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;r[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;r[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;r[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;r[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;r[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;r[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;r[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;r[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;r[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;r[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;r[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;r[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;r[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;r[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return r;};
const each=()=>{for(const k in shapes){const s=shapes[k];if(!s.c)continue;gl.bindVertexArray(s.vao);gl.drawElementsInstanced(gl.TRIANGLES,s.n,gl.UNSIGNED_SHORT,0,s.c);}};
/* E: scene light · C: {eye,at,w,h} the camera backs away until w by h units fit */
const render=(E,C,time)=>{const asp=W/H,vf=.62,tn=Math.tan(vf/2),need=Math.max(C.h/(2*tn),C.w/(2*tn*asp)),dir=V3.nor(V3.sub(C.eye,C.at)),eye=[C.at[0]+dir[0]*need,Math.max(.4,C.at[1]+dir[1]*need),C.at[2]+dir[2]*need];
 const P=persp(vf,asp,.5,400),Vw=look(eye,C.at),vp=mul4(P,Vw);VP=vp;const sun=V3.nor(E.sun),f=E.focus||C.at,rs=E.reach||14,q=rs*2/SZ,fx=[f[0],f[1],f[2]];const se=[fx[0]+sun[0]*40,fx[1]+sun[1]*40,fx[2]+sun[2]*40],sv4=look(se,fx);const sp=mul4(ortho(rs,1,90),sv4);
 for(const k in shapes){const s=shapes[k];if(!s.c)continue;gl.bindBuffer(gl.ARRAY_BUFFER,s.ib);const b=s.d.subarray(0,s.c*20);if(s.cap<s.d.length){gl.bufferData(gl.ARRAY_BUFFER,s.d.byteLength,gl.DYNAMIC_DRAW);s.cap=s.d.length;}gl.bufferSubData(gl.ARRAY_BUFFER,0,b);}
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,SZ,SZ);gl.clearDepth(1);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,3);gl.useProgram(shp.p);gl.uniformMatrix4fv(shp.u.sp,false,sp);each();gl.disable(gl.POLYGON_OFFSET_FILL);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 let u=sky.u;gl.useProgram(sky.p);gl.depthMask(false);gl.uniformMatrix4fv(u.iv,false,inv(vp));gl.uniform3fv(u.a,hex(E.top));gl.uniform3fv(u.b,hex(E.mid));gl.uniform3fv(u.c,hex(E.low));gl.uniform1f(u.stars,E.stars||0);gl.uniform1f(u.gal,E.gal||0);gl.uniform1f(u.aur,E.aur||0);gl.uniform1f(u.msz,E.moon?.[3]||0);gl.uniform3fv(u.moon,V3.nor((E.moon||[0,1,0]).slice(0,3)));gl.uniform1f(u.time,time%600);gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);
 u=main.u;gl.useProgram(main.p);gl.uniformMatrix4fv(u.vp,false,vp);gl.uniformMatrix4fv(u.sp,false,sp);gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.sun,sun);const m=(c,k)=>hex(c).map(v=>v*k);gl.uniform3fv(u.sunC,m(E.sunC,E.sunK??1));gl.uniform3fv(u.skyC,m(E.skyC,E.skyK??.6));gl.uniform3fv(u.gndC,m(E.gndC,E.gndK??.45));gl.uniform3fv(u.fogC,hex(E.fog||E.low));gl.uniform1f(u.fogD,E.fogD||90);gl.uniform1f(u.shOn,1);gl.uniform3fv(u.lampP,E.lamp||[0,5,0]);gl.uniform3fv(u.lampC,m(E.lampC||'#000000',E.lampK??1));gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,dt);gl.uniform1i(u.sh,0);each();
 if(sc){gl.useProgram(spr.p);gl.bindVertexArray(sv);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,sd.subarray(0,sc*10),gl.DYNAMIC_DRAW);gl.uniformMatrix4fv(spr.u.vp,false,vp);gl.uniform3f(spr.u.R,Vw[0],Vw[4],Vw[8]);gl.uniform3f(spr.u.T,Vw[1],Vw[5],Vw[9]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,sc);gl.depthMask(true);gl.disable(gl.BLEND);}
 gl.bindVertexArray(null);for(const k in shapes)shapes[k].c=0;sc=0;};
/* slow phone: draw fewer pixels rather than fewer frames */
const pace=ms=>{cost+=(Math.min(80,ms)-cost)*.05;if(cost>23&&cap>1){if(++bad>50){cap=Math.max(1,cap-.25);size();bad=0;cost=16;}}else bad=0;};
const spot=(x,y,z)=>{if(!VP)return null;const w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];if(w<=0)return null;return[(( VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/w*.5+.5)*W,(.5-(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/w*.5)*H,w];};
const drop=()=>{for(const k in shapes)shapes[k].c=0;sc=0;};
return{drop,gl,mat,mm,put,glow,render,size,pace,spot,hex,get W(){return W;},get H(){return H;},get cap(){return cap;}};})();
