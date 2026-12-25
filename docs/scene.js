/* Draws Slothy, the falling coins and the pile */
window.Scene=(()=>{const cv=document.getElementById('scene'),c=cv.getContext('2d'),P=CFG.pile,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let W=1,H=1,D=1,floor=1,R=16,hero=null,body=null,box={x:0,y:0,s:1},T=CFG.themes[0],t=0,slots=[],count=0,flying=0,pile=document.createElement('canvas'),pc=pile.getContext('2d'),fall=[],out=[],spark=[],z=[],bub=0,rain=0,onLand=()=>{},shake=0;
 const rnd=(a,b)=>a+Math.random()*(b-a);
 /* one crown coin, drawn once for each angle it can be seen at */
 const SQ=[.12,.3,.44,.6,.78,.94,1],coins=[];
 const crown=(g,r)=>{g.beginPath();g.moveTo(-.5*r,.34*r);g.lineTo(-.58*r,-.22*r);g.lineTo(-.26*r,.03*r);g.lineTo(0,-.42*r);g.lineTo(.26*r,.03*r);g.lineTo(.58*r,-.22*r);g.lineTo(.5*r,.34*r);g.closePath();};
 const make=()=>{coins.length=0;for(const q of SQ){const r=R*D,k=document.createElement('canvas');k.width=k.height=Math.ceil(r*2.5);const g=k.getContext('2d'),m=k.width/2,th=r*.30*(1-q*.75);
  g.translate(m,m);g.fillStyle='#a85f05';g.beginPath();g.ellipse(0,th*.55,r,r*q,0,0,7);g.fill();g.fillStyle='#d98a0c';g.fillRect(-r,-th*.45,2*r,th);
  const f=g.createLinearGradient(-r,-r*q,r,r*q);f.addColorStop(0,'#fff3a6');f.addColorStop(.35,'#ffd23c');f.addColorStop(1,'#f2a316');g.fillStyle=f;g.beginPath();g.ellipse(0,-th*.45,r,r*q,0,0,7);g.fill();
  g.lineWidth=r*.09;g.strokeStyle='#fff6c4';g.stroke();g.strokeStyle='#d8900f';g.lineWidth=r*.07;g.beginPath();g.ellipse(0,-th*.45,r*.76,r*.76*q,0,0,7);g.stroke();
  if(q>.25){g.save();g.translate(0,-th*.45);g.scale(1,q);crown(g,r*.82);g.fillStyle='#e79a12';g.fill();g.translate(0,-r*.05);crown(g,r*.82);g.fillStyle='#ffe98a';g.fill();g.restore();}coins.push(k);}};
 const coin=(g,x,y,q,a,k=1,al=1)=>{let i=0;while(i<SQ.length-1&&SQ[i]<q)i++;const s=coins[i],w=s.width/D*k;g.globalAlpha=al;if(a){g.save();g.translate(x,y);g.rotate(a);g.drawImage(s,-w/2,-w/2,w,w);g.restore();}else g.drawImage(s,x-w/2,y-w/2,w,w);g.globalAlpha=1;};
 /* resting places, worked out once: two hills beside the bed that meet in front of it */
 const heap=()=>{slots=[];const n=48,h=new Float32Array(n);let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  while(slots.length<P.max){const u=r(),e=Math.abs(2*u-1),lim=R*(.75+3.5*Math.pow(e,1.6)*Math.max(.55,Math.min(1,floor/460))+(u>.5?.4:0)),w=Math.ceil(n*R/W),i=Math.round(u*(n-1)),a=Math.max(0,i-w),b=Math.min(n-1,i+w);let s=0;for(let j=a;j<=b;j++)s+=h[j];s/=b-a+1;const grow=slots.length/P.max;if(s>lim*(.25+.9*grow))if(r()<.96)continue;
   slots.push({x:u*W,y:floor-s-R*.35,q:.36+r()*.26,a:(r()-.5)*.7});for(let j=a;j<=b;j++)h[j]+=R*.40*(1-.55*Math.abs(j-i)/(w+1));}
  slots.sort((p,q)=>0);};
 const paint=()=>{pc.setTransform(D,0,0,D,0,0);pc.clearRect(0,0,W,H);for(let i=0;i<count;i++){const s=slots[i];coin(pc,s.x,s.y,s.q,s.a);}};
 const place=()=>{if(!hero)return;const top=H*.17,room=floor-top;let s=Math.min(W*.93,room*1.0,460);box={s,x:(W-s)/2-W*.005,y:floor-s*.965-R*.6};};
 const size=()=>{const r=cv.getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;D=Math.min(devicePixelRatio||1,2);for(const k of[cv,pile]){k.width=Math.round(W*D);k.height=Math.round(H*D);}floor=H-4;R=Math.max(12,Math.min(20,W*.043));make();heap();place();paint();};
 const load=src=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src;});
 /* a soft copy of the body: it swells over the still picture, so Slothy breathes and the bed does not */
 const setTheme=async i=>{let a=null;for(let j=i;j>=0;j--)if(CFG.themes[j].hero){a=CFG.themes[j];break;}const im=await load(a.hero);if(!im)return;const k=document.createElement('canvas');k.width=k.height=Math.min(im.width,800);const g=k.getContext('2d'),n=k.width;g.drawImage(im,0,0,n,n);g.globalCompositeOperation='destination-in';g.translate(n*.47,n*.42);g.scale(1,.86);const f=g.createRadialGradient(0,0,n*.24,0,0,n*.42);f.addColorStop(0,'#000');f.addColorStop(1,'#0000');g.fillStyle=f;g.fillRect(-n,-n,2*n,2*n);body=k;hero=im;T=a;place();};
 const target=(coins,cheap)=>Math.round(P.max*Math.min(1,.10*Math.min(1,Math.log10(1+coins)/6)+.90*Math.pow(Math.min(1,coins/(cheap*9)),.8)));
 const drop=(burst)=>{const surplus=count+flying>=want,i=surplus?Math.max(0,Math.min(count-1,Math.floor(count-Math.random()*Math.min(count,50)))):count+flying;const s=slots[Math.min(i,P.max-1)];if(!s)return;if(!surplus)flying++;
  fall.push({x:s.x+rnd(-26,26),y:-R*2-rnd(0,burst?H*.5:40),vy:rnd(60,140),s,surplus,p:rnd(0,6),w:rnd(5,10),tx:s.x,life:0});};
 let want=0;
 const spend=(n,x,y)=>{for(let i=0;i<Math.min(26,n);i++){const s=slots[Math.max(0,count-1-i)]||slots[0];out.push({x:s.x,y:s.y,x0:s.x,y0:s.y,tx:x,ty:y,t:-i*.018});}};
 const twinkle=(x,y,n=8)=>{for(let i=0;i<n;i++)spark.push({x,y,vx:rnd(-90,90),vy:rnd(-160,-30),t:0,l:rnd(.4,.8),s:rnd(3,8)});};
 const star=(x,y,s,a)=>{c.globalAlpha=a;c.fillStyle='#fff6c9';c.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4,r=i%2?s*.24:s;c.lineTo(x+Math.cos(q)*r,y+Math.sin(q)*r);}c.fill();c.globalAlpha=1;};
 /* the robot butler: stands on whatever height the pile has under him, patrols and hops while he does the buying */
 let bot=null,B={x:0,y:0,s:0,in:0,hop:0,ph:0,dir:1,on:false};load('robot.webp').then(i=>{bot=i;});
 const robot=(dt,st)=>{if(!bot||!st.bot){B.on=false;B.in=0;return;}const s=Math.min(box.s*.36,H*.34);B.s=s;B.in=calm?1:Math.min(1,B.in+dt/1.1);const e=1-Math.pow(1-B.in,3),work=st.auto&&!calm;
  if(work)B.ph+=dt*.42;else B.ph+=(Math.round(B.ph)-B.ph)*Math.min(1,dt*2);const c0=(1-Math.cos(B.ph*Math.PI*2))/2,sw=Math.sin(B.ph*Math.PI*2),x=W-s*.95-(W*.30)*c0+(1-e)*(s+30),mid=x+s*.55;
  let top=floor-R*.7;for(let i=0;i<count;i++){const q=slots[i];if(Math.abs(q.x-mid)<s*.26&&q.y<top)top=q.y;}top=Math.min(floor-R*.9,top+R*.9);if(!B.on){B.y=top;B.on=true;}B.y+=(top-B.y)*Math.min(1,dt*5);B.hop=Math.max(0,B.hop-dt*2.6);
  const step=work&&Math.abs(sw)>.12,bob=B.in<1||step?Math.abs(Math.sin(t*9))*s*.03:0,h=Math.sin(B.hop*Math.PI)*s*.16,sq=1+.012*Math.sin(t*2.1);if(work&&Math.abs(sw)>.2)B.dir=sw>0?1:-1;if(!work)B.dir=1;
  c.fillStyle='rgba(22,6,40,.32)';c.beginPath();c.ellipse(mid,B.y-1,s*.27,s*.045,0,0,7);c.fill();c.save();c.translate(mid,B.y-bob-h);c.rotate((step?Math.sin(t*9)*.035:Math.sin(t*1.3)*.012));c.scale(B.dir,sq);c.drawImage(bot,-s*.55,-s*.985,s,s);c.restore();B.x=x;};
 const frame=(dt,st)=>{t+=dt;want=target(st.coins,st.cheap);
  // bring the pile to what the purse holds
  if(count>want+1){count=Math.max(want,count-Math.max(1,Math.ceil(dt*170)));flying=0;for(const f of fall)f.surplus=true;paint();}
  const lack=want-count-flying,rate=(calm?.5:1)*Math.min(P.rainMax,P.rainMin+1.0*Math.log10(1+st.income))+Math.min(26,Math.max(0,lack)*.55);rain+=dt*rate;while(rain>1){rain--;if(fall.length<70)drop(lack>12);}
  c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
  if(hero){const{x,y,s}=box,b=(1-Math.cos(t*1.35))/2;
   const sh=(cx,cy,rx,ry,a)=>{const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(22,6,40,'+a+')');g.addColorStop(.55,'rgba(22,6,40,'+a*.75+')');g.addColorStop(1,'rgba(22,6,40,0)');c.save();c.translate(cx,cy);c.scale(rx,ry);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();};sh(x+s*.5,y+s*.84,s*.56,s*.17,.62);
   c.drawImage(hero,x,y,s,s);if(body){const ax=x+s*.47,ay=y+s*.66,k=1+.022*b,m=1+.007*b;c.save();c.translate(ax,ay);c.scale(m,k);c.drawImage(body,x-ax,y-ay,s,s);c.restore();}
   // snore bubble
   const nx=x+s*T.nose[0],ny=y+s*T.nose[1];if(bub>=0){bub=b;const r=s*(.012+.052*b);c.fillStyle='rgba(190,232,255,.42)';c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.5;c.beginPath();c.arc(nx+r*.8,ny+r*.5,r,0,7);c.fill();c.stroke();c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.ellipse(nx+r*.5,ny+r*.12,r*.2,r*.13,-.7,0,7);c.fill();}else bub+=dt;
   if((z.length?z.at(-1).t:9)>1.25)z.push({t:0,k:rnd(.85,1.2)});z=z.filter(q=>q.t<3.6);for(const q of z){q.t+=dt;const u=q.t/3.6,f=s*(.045+.055*u)*q.k;c.globalAlpha=Math.min(1,q.t*3)*(1-u);c.font='900 '+f.toFixed(1)+'px Jua,sans-serif';c.fillStyle='#fff';c.strokeStyle='#5b2bb5';c.lineWidth=f*.2;c.lineJoin='round';const X=x+s*T.zzz[0]+s*.20*u+Math.sin(q.t*2)*5,Y=y+s*T.zzz[1]-s*.17*u;c.strokeText('Z',X,Y);c.fillText('Z',X,Y);}c.globalAlpha=1;}
  robot(dt,st);
  c.drawImage(pile,0,0,W,H);
  // glints on the pile
  for(let i=0;i<Math.min(5,count/20);i++){const k=Math.floor(t*.9+i*.37),s=slots[(k*47+i*91)%Math.max(1,count)],u=(t*.9+i*.37)%1;if(s)star(s.x,s.y-3,9*Math.sin(u*Math.PI),.9*Math.sin(u*Math.PI));}
  for(const f of fall){f.life+=dt;f.vy+=900*dt;f.y+=f.vy*dt;f.x+=(f.tx-f.x)*Math.min(1,dt*2.4);f.p+=f.w*dt;if(f.y>=f.s.y){f.done=1;onLand(f);if(f.surplus){f.done=0;if(f.b){f.done=1;}else{f.b=1;f.vy=-rnd(130,210);f.y=f.s.y;f.tx=f.x+rnd(-40,40);f.fade=0;}}else{flying=Math.max(0,flying-1);if(count<P.max&&count<want){const s=slots[count++];coin(pc,s.x,s.y,s.q,s.a);}}}
   if(f.b)f.fade+=dt*2.6;coin(c,f.x,f.y,Math.max(.12,Math.abs(Math.cos(f.p))),Math.sin(f.p*.5)*.4,1,f.b?Math.max(0,1-f.fade):1);}
  fall=fall.filter(f=>!f.done&&!(f.fade>1));
  for(const o of out){o.t+=dt;const u=Math.min(1,Math.max(0,o.t/.5)),e=u*u*(3-2*u);if(o.t>0)coin(c,o.x0+(o.tx-o.x0)*e,o.y0+(o.ty-o.y0)*e-90*Math.sin(u*Math.PI),.5+.5*Math.abs(Math.cos(u*9)),0,1-.45*u);}out=out.filter(o=>o.t<.5);
  for(const s of spark){s.t+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=260*dt;star(s.x,s.y,s.s*(1-s.t/s.l*.6),Math.max(0,1-s.t/s.l));}spark=spark.filter(s=>s.t<s.l);};
 return{jig:()=>{if(B.hop<=0)B.hop=1;},hitBot:(x,y)=>B.on&&x>B.x+B.s*.1&&x<B.x+B.s*.95&&y>B.y-B.s&&y<B.y,botHead:()=>({x:B.x+B.s*.55,y:B.y-B.s}),size,setTheme,frame,spend,twinkle,fill:(q,h)=>{want=target(q,h);count=want;flying=0;fall=[];paint();},pop:()=>{bub=-1.2;},hit:(x,y)=>{const u=(x-box.x)/box.s,v=(y-box.y)/box.s;return u>.12&&u<.85&&v>.08&&v<.62;},onPile:y=>y>floor-R*7,head:()=>({x:box.x+box.s*.56,y:box.y+box.s*.10}),set onLand(f){onLand=f;},get count(){return count;},get want(){return want;},get box(){return box;}};})();
