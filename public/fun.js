/* Dreams, gentle visitors, stickers and rest mode. Nothing here can be lost or failed. */
window.Fun=(()=>{const $=i=>document.getElementById(i),svg=s=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+s+'</svg>',O='stroke="#4a2289" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"',N='fill="none" '+O,eye=(x,y,g=9)=>`<circle cx="${x}" cy="${y}" r="2.2" fill="#33155f"/><circle cx="${x+g}" cy="${y}" r="2.2" fill="#33155f"/><path d="M${x+g/2-2.5} ${y+3.5}q2.5 3 5 0" ${N}/>`;
/* id, rarity 0 common · 1 rare · 2 legendary, picture, Korean, English */
const D=[
[0,`<path d="M17 46a11 11 0 0 1-1-22 15 15 0 0 1 28-3 12 12 0 0 1 4 25z" fill="#fff" ${O}/>${eye(27,34)}`,'솜사탕 구름','Fluffy cloud'],
[0,`<path d="M32 7l7.500 16 17.500 2-13 12 3.500 17.500L32 46 16.500 54.500 20 37 7 25l17.500-2z" fill="#ffd23f" ${O}/>${eye(27.5,31)}`,'졸린 별','Sleepy star'],
[0,`<path d="M42 8a25 25 0 1 0 14 34A21 21 0 0 1 42 8z" fill="#ffe58a" ${O}/>${eye(17,34,8)}`,'하품하는 달','Yawning moon'],
[0,`<path d="M42 32L57 20v24z" fill="#ff8a3d" ${O}/><ellipse cx="28" cy="32" rx="21" ry="15" fill="#ffa94d" ${O}/><path d="M30 18q8 14 0 28" ${N}/><circle cx="17" cy="29" r="2.600" fill="#33155f"/><path d="M11 37q4 3 7 0" ${N}/>`,'둥둥 물고기','Floating fish'],
[0,`<path d="M32 44q-4 8 1 14" ${N}/><ellipse cx="32" cy="25" rx="17" ry="20" fill="#ff6b8f" ${O}/><path d="M28 45h8l-4-4z" fill="#ff6b8f" ${O}/><path d="M22 20q2-7 8-8" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/>`,'하늘 풍선','Sky balloon'],
[0,`<path d="M14 26c2-14 34-14 36 0q0 8-18 8t-18-8z" fill="#ff8fb3" ${O}/><path d="M17 32l4 24h22l4-24q-15 5-30 0z" fill="#8d54f0" ${O}/><path d="M27 35l1 20M37 35l-1 20" ${N}/><circle cx="32" cy="11" r="4.500" fill="#ff3d5e" ${O}/>`,'컵케이크 산','Cupcake hill'],
[0,`<path d="M20 26l12 32 12-32z" fill="#f0b266" ${O}/><path d="M24 36l13 9M40 36l-13 9" ${N}/><circle cx="24" cy="21" r="10" fill="#b8f0d0" ${O}/><circle cx="41" cy="21" r="10" fill="#ffb3d1" ${O}/><circle cx="32" cy="13" r="9" fill="#fff3c4" ${O}/>`,'안 녹는 아이스크림','Ice cream that never melts'],
[0,`<path d="M11 31a21 19 0 0 1 42 0q-21 8-42 0z" fill="#ff5b5b" ${O}/><path d="M24 34l-2 20q10 5 20 0l-2-20z" fill="#fff3dd" ${O}/><circle cx="23" cy="22" r="3.500" fill="#fff"/><circle cx="37" cy="19" r="4" fill="#fff"/><circle cx="45" cy="27" r="2.800" fill="#fff"/>${eye(27.5,43)}`,'버섯 이웃','Mushroom neighbour'],
[0,`<path d="M13 15c2 26 18 36 39 32 3-1 3-5 0-6-14 0-24-9-27-27-2-5-11-5-12 1z" fill="#ffe14d" ${O}/><path d="M20 20c3 16 13 25 28 26" ${N}/>`,'미끄럼틀 바나나','Banana slide'],
[1,`<path d="M6 48a26 26 0 0 1 52 0" fill="none" stroke="#ff6b6b" stroke-width="6"/><path d="M12 48a20 20 0 0 1 40 0" fill="none" stroke="#ffd23f" stroke-width="6"/><path d="M18 48a14 14 0 0 1 28 0" fill="none" stroke="#4dc98a" stroke-width="6"/><path d="M24 48a8 8 0 0 1 16 0" fill="none" stroke="#5aa9ff" stroke-width="6"/><circle cx="13" cy="49" r="8" fill="#fff" ${O}/><circle cx="51" cy="49" r="8" fill="#fff" ${O}/>`,'무지개 침대','Rainbow bed'],
[1,`<path d="M8 36c0-16 36-20 40 0 1-6 3-8 9-9-1 6-2 8-5 10 0 14-10 17-22 17S8 49 8 36z" fill="#5aa9ff" ${O}/><path d="M10 43q14 8 34 1" ${N}/><circle cx="19" cy="35" r="2.600" fill="#33155f"/><path d="M27 20q-1-9-7-9M27 20q1-9 7-9" fill="none" stroke="#9fd8ff" stroke-width="4" stroke-linecap="round"/>`,'하늘 고래','Sky whale'],
[1,`<path d="M20 38l-9 9 11 2M44 38l9 9-11 2" fill="#ff6b8f" ${O}/><path d="M32 5c14 11 14 30 9 44H23C18 35 18 16 32 5z" fill="#fff" ${O}/><circle cx="32" cy="26" r="6.500" fill="#5aa9ff" ${O}/><path d="M26 51q6 14 12 0z" fill="#ffb01f" ${O}/>`,'느림보 로켓','Slow rocket'],
[1,`<path d="M31 32C18 4 2 18 10 30c4 5 12 5 21 2-12 2-17 20-6 21 6 0 8-12 7-21z" fill="#c78bff" ${O}/><path d="M33 32C46 4 62 18 54 30c-4 5-12 5-21 2 12 2 17 20 6 21-6 0-8-12-7-21z" fill="#ff9fd0" ${O}/><path d="M32 20v28M32 20q-2-8-7-9M32 20q2-8 7-9" ${N}/>`,'꿈나비','Dream butterfly'],
[2,`<path d="M9 56V28h9v7h8V18h12v17h8v-7h9v28z" fill="#e6d5ff" ${O}/><path d="M5 28l8.500-14L22 28zM22 18L32 4l10 14zM42 28l8.500-14L59 28z" fill="#8d54f0" ${O}/><path d="M26 56V46a6 6 0 0 1 12 0v10z" fill="#ffd23f" ${O}/>`,'베개 성','Pillow castle'],
[2,`<circle cx="31" cy="33" r="17" fill="#8d6bff" ${O}/><path d="M17 27q14 5 28 0M16 38q15 5 30 0" ${N}/><path d="M14 38C-4 48 8 52 32 40S68 14 47 24" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>`,'게으름 행성','Lazy planet'],
[2,`<path d="M9 50L5 19l15 12L32 9l12 22 15-12-4 31z" fill="#ffd23f" ${O}/><circle cx="32" cy="40" r="5" fill="#ff5b8f" ${O}/><circle cx="18" cy="42" r="3" fill="#5aa9ff" ${O}/><circle cx="46" cy="42" r="3" fill="#5aa9ff" ${O}/><circle cx="32" cy="8" r="3.500" fill="#fff" ${O}/>`,'잠꾸러기 왕관','Crown of naps']];
const V=[
[`<ellipse cx="32" cy="45" rx="26" ry="12" fill="#8a7ba8" ${O}/><path d="M12 40V33q20-22 40 0v7q-20 14-40 0z" fill="#ff4d5e" ${O}/><path d="M20 29q10-9 20-5" fill="none" stroke="#ffb3bb" stroke-width="4" stroke-linecap="round"/>`,'빨간 버튼','Red button'],
[`<path d="M9 23q23-19 46 0l-3 10-12-3v-7q-8-3-16 0v7l-12 3z" fill="#35c7f0" ${O}/><path d="M20 30h24l9 25H11z" fill="#1fa6d6" ${O}/><circle cx="32" cy="43" r="7.500" fill="#fff" ${O}/>`,'따르릉 전화','Ringing phone'],
[`<path d="M8 22l24-11 24 11v26L32 59 8 48z" fill="#dba063" ${O}/><path d="M8 22l24 11 24-11M32 33v26" ${N}/><path d="M20 16l24 11v9" fill="none" stroke="#ffe27a" stroke-width="5"/>`,'궁금한 택배','Mystery parcel'],
[`<path d="M15 14l-8 8M49 14l8 8M17 55l5-6M47 55l-5-6" ${N}/><circle cx="32" cy="34" r="20" fill="#ffd23f" ${O}/><circle cx="32" cy="34" r="14" fill="#fff" ${O}/><path d="M32 25v9l7 4" ${N}/>`,'부지런한 시계','Busy clock'],
[`<path d="M12 45c6-4 4-26 20-30 16 4 14 26 20 30z" fill="#ffc93a" ${O}/><circle cx="32" cy="12" r="4" fill="#ffe27a" ${O}/><circle cx="32" cy="50" r="6" fill="#d98a0c" ${O}/>`,'딸랑딸랑 종','Jingly bell'],
[D[12][1],'간질간질 나비','Tickly butterfly']];
const medal=(c,g)=>`<path d="M20 38l-6 20 10-4 6 7 4-20zM44 38l6 20-10-4-6 7-4-20z" fill="#8d54f0" ${O}/><circle cx="32" cy="25" r="20" fill="${c}" ${O}/><text x="32" y="32" font-size="${g.length>3?13:g.length>2?16:19}" text-anchor="middle" fill="#4a2289" font-family="Jua,sans-serif">${g}</text>`;
/* test, picture, Korean, English */
const T=[
[s=>s.bestLazy>=60,'1m','1분 동안 가만히','Still for 1 minute'],[s=>s.bestLazy>=600,'10m','10분 동안 숨만 쉬기','Only breathing for 10 minutes'],[s=>s.bestLazy>=3600,'1h','1시간 낮잠','One-hour nap'],[s=>s.bestLazy>=28800,'8h','꿀잠 8시간','A full night'],
[s=>s.ignored>=1,'1','처음으로 못 본 척','First time not looking'],[s=>s.ignored>=7,'7','손님 7번 못 본 척','Let 7 visitors pass'],[s=>s.ignored>=30,'30','흔들리지 않는 마음','Unshakeable calm'],
[s=>s.poked>=1,'!','에이, 눌러버렸네','Oops, pressed it'],[s=>kinds(s)>=1,'Zz','첫 번째 꿈','First dream'],[s=>kinds(s)>=8,'8','꿈 여덟 가지','Eight dreams'],[s=>kinds(s)>=D.length,'16','꿈 도감 완성','Every dream found'],[s=>s.up[3]>=1,'^^','로봇 집사와 친구','Friends with the butler']];
const kinds=s=>s.dreams.filter(n=>n>0).length,bonus=s=>1+.02*kinds(s);
const TX={ko:{book:'꿈 도감',dr:'꿈',st:'스티커',shh:'가만히 지켜봐요',won:'잘 참았어요!',poke:['뿅! 괜찮아요','하하, 간지러워','눌러도 괜찮아요'],news:'새로운 꿈',again:'또 만난 꿈',rar:['포근한 꿈','특별한 꿈','전설의 꿈'],plus:'앞으로 코인 +2%',ok:'좋아요',stk:'새 스티커',rest:'화면을 누르면 돌아와요',sub:(a,b)=>a+' / '+b,wait:'곧 꿈을 꿔요',cls:'닫기'},
en:{book:'Dream book',dr:'Dreams',st:'Stickers',shh:'Just watch it',won:'So calm!',poke:['Pop! That is fine','Ha, it tickles','Pressing is okay too'],news:'A new dream',again:'A dream you know',rar:['Cozy dream','Special dream','Legendary dream'],plus:'Coins +2% from now on',ok:'Nice',stk:'New sticker',rest:'Touch the screen to come back',sub:(a,b)=>a+' / '+b,wait:'A dream is on its way',cls:'Close'}};
let X,W,en=0,visit=null,next=CFG.fun.firstVisit,rest=false,stT=0,tab=0,queue=[];
const gap=s=>{const n=s.dreams.reduce((a,b)=>a+b,0)+s.dreamReady;return CFG.fun.dreamGap[Math.min(n,CFG.fun.dreamGap.length-1)];};
const cloud=()=>{const s=X.S;$('dream').hidden=!s.dreamReady||rest;$('dreamN').textContent=s.dreamReady>1?s.dreamReady:'';$('dot').hidden=!s.fresh;};
const grow=(s,sec)=>{let left=sec;s.dreamT+=left;while(s.dreamReady<CFG.fun.dreamMax&&s.dreamT>=gap(s)){s.dreamT-=gap(s);s.dreamReady++;}if(s.dreamReady>=CFG.fun.dreamMax)s.dreamT=0;cloud();};
const open=()=>{const s=X.S;if(!s.dreamReady)return;s.dreamReady--;
 // rarer the longer nobody touched; an unseen dream is always a little more likely
 const r=Eco.lazyRank(s.lazy),q=Math.random(),want=q<.03+.02*r?2:q<.22+.05*r?1:0;let L=D.map((d,i)=>i).filter(i=>D[i][0]===want);const un=L.filter(i=>!s.dreams[i]);if(un.length&&(Math.random()<.75||kinds(s)<3))L=un;const i=L[Math.floor(Math.random()*L.length)],isNew=!s.dreams[i];s.dreams[i]++;
 const got=Math.ceil(Eco.income(s)*(20+40*want));X.earn(got);if(isNew)s.fresh=true;
 $('dH').textContent=isNew?W.news:W.again;$('dP').innerHTML=svg(D[i][1]);$('dP').className='r'+want;$('dNm').textContent=D[i][2+en];$('dR').textContent=W.rar[want];$('dC').textContent='+'+X.short(got);$('dB').textContent=isNew?W.plus:'';$('dOk').textContent=W.ok;$('dreamer').hidden=false;X.sfx('dream',.6);cloud();X.draw();X.save();};
const leave=()=>{$('visit').hidden=true;visit=null;next=CFG.fun.visitGap*(.75+.5*Math.random());};
const come=()=>{const i=Math.floor(Math.random()*V.length);visit={i,t:0};$('vPic').innerHTML=svg(V[i][0]);$('visit').setAttribute('aria-label',V[i][1+en]);$('vSay').textContent=W.shh;$('visit').className='';$('visit').hidden=false;X.sfx('pop',.25);};
const done=poked=>{if(!visit||visit.end)return;visit.end=visit.t;const s=X.S,got=Math.ceil(Eco.income(s)*(poked?CFG.fun.pokePay:CFG.fun.visitPay));if(poked)s.poked++;else s.ignored++;$('vSay').textContent=poked?W.poke[Math.floor(Math.random()*W.poke.length)]:W.won+' +'+X.short(got);$('visit').className=poked?'poked':'won';X.earn(got);X.sfx(poked?'pop':'soft',.5);X.sparkle($('visit'));X.draw();};
const stickers=()=>{const s=X.S;T.forEach((t,i)=>{if(!s.stick[i]&&t[0](s)){s.stick[i]=1;s.fresh=true;queue.push(i);}});if(queue.length&&!visit&&!$('toast').classList.contains('in')&&!rest&&!document.querySelector('.sheet:not([hidden])')){const i=queue.shift();X.toast(W.stk,T[i][2+en]);X.earn(Math.ceil(Eco.income(s)*40));X.sfx('soft',.6);cloud();}};
const book=()=>{const s=X.S,all=tab?T:D,have=i=>tab?s.stick[i]:s.dreams[i];$('kH').textContent=W.book;$('kA').textContent=W.dr+' '+W.sub(kinds(s),D.length);$('kZ').textContent=W.st+' '+W.sub(s.stick.filter(Boolean).length,T.length);$('kA').setAttribute('aria-pressed',!tab);$('kZ').setAttribute('aria-pressed',!!tab);$('kC').textContent=W.cls;
 $('kG').innerHTML=all.map((d,i)=>{const h=have(i),nm=d[2+en];return'<div class="'+(h?'h r'+(tab?0:d[0]):'')+'">'+svg(tab?medal('#ffd23f',d[1]):d[1])+'<span>'+(h||tab?nm:'?')+'</span>'+(!tab&&h>1?'<em>'+h+'</em>':'')+'</div>';}).join('');$('kG').scrollTop=0;};
const setRest=v=>{rest=v;$('stage').classList.toggle('rest',v);$('restT').textContent=W.rest;if(v&&visit)leave();cloud();};
return{bonus,kinds,get rest(){return rest;},count:()=>D.length,stickersN:()=>T.length,open,done,come,
 init(x){X=x;$('dream').onclick=()=>{X.wake();open();};$('dOk').onclick=()=>{$('dreamer').hidden=true;X.sfx('pop',.4);};$('visit').onclick=()=>{X.wake();done(true);};$('bookB').onclick=()=>{X.S.fresh=false;cloud();book();$('bk').hidden=false;X.sfx('pop',.4);};$('kC').onclick=()=>{$('bk').hidden=true;};$('kA').onclick=()=>{tab=0;book();};$('kZ').onclick=()=>{tab=1;book();};$('restB').onclick=()=>{X.wake();setRest(true);X.sfx('soft',.4);};$('restL').onclick=()=>setRest(false);},
 words(l){en=l==='en'?1:0;W=TX[l];$('bookB').setAttribute('aria-label',W.book);$('restB').setAttribute('aria-label',en?'Rest mode':'쉼 모드');$('dream').setAttribute('aria-label',W.dr);cloud();},
 away(sec){grow(X.S,sec);return X.S.dreamReady;},
 reset(){if(visit)leave();next=CFG.fun.firstVisit;queue=[];cloud();},
 tick(dt){grow(X.S,dt);stT+=dt;if(stT>.6){stT=0;stickers();}const busy=rest||document.querySelector('.sheet:not([hidden])');
  if(visit){if(busy&&!visit.end)return;visit.t+=dt;if(visit.end!=null){if(visit.t-visit.end>1.9)leave();}else{$('vRing').style.strokeDashoffset=(100*visit.t/CFG.fun.visitStay).toFixed(1);if(visit.t>=CFG.fun.visitStay)done(false);}}
  else if(!busy&&(next-=dt)<=0)come();}};
})();
