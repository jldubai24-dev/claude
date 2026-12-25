/* Saving is kept apart so an account or cloud save can replace it later */
window.Save=(()=>{const KEY='sleep-empire-1',num=(v,d=0)=>Number.isFinite(+v)&&+v>=0?+v:d;
 const fresh=()=>({v:1,coins:0,xp:0,level:1,total:0,up:[0,0,0,0],last:Date.now(),lazy:0,bestLazy:0,auto:false,seen:false,music:true,sound:true,lang:'',dreams:Array(16).fill(0),stick:Array(12).fill(0),dreamT:0,dreamReady:0,ignored:0,poked:0,fresh:false});
 const load=()=>{let s=fresh();try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object'){for(const k of['coins','xp','total','lazy','bestLazy'])s[k]=num(o[k]);s.level=Math.min(CFG.maxLevel,Math.max(1,Math.floor(num(o.level,1))));s.up=s.up.map((_,i)=>Math.floor(num(o.up?.[i])));s.last=num(o.last,Date.now());for(const k of['auto','seen','music','sound'])if(typeof o[k]==='boolean')s[k]=o[k];for(const k of['dreamT','dreamReady','ignored','poked'])s[k]=num(o[k]);s.dreamReady=Math.min(CFG.fun.dreamMax,Math.floor(s.dreamReady));for(const k of['dreams','stick'])s[k]=s[k].map((_,i)=>Math.floor(num(o[k]?.[i])));s.fresh=o.fresh===true;if(o.lang==='ko'||o.lang==='en')s.lang=o.lang;}}catch(e){}return s;};
 const store=s=>{try{s.last=Date.now();localStorage.setItem(KEY,JSON.stringify(s));return true;}catch(e){return false;}};
 const clear=()=>{try{localStorage.removeItem(KEY);}catch(e){}};
 return{load,store,clear,fresh};})();
