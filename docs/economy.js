window.Eco=(()=>{const U=CFG.upgrades,R=CFG.roadmap;
 const goal=l=>{for(let i=1;i<R.length;i++)if(l<=R[i][0]){const[a,x]=R[i-1],[b,y]=R[i],t=a>=100?(l-a)/(b-a):Math.log(l/a)/Math.log(b/a);return Math.exp(Math.log(x)+(Math.log(y)-Math.log(x))*t);}return R.at(-1)[1];};
 const need=l=>Math.ceil(goal(l)*CFG.levelSeconds(l));
 const theme=l=>{let i=0;CFG.themes.forEach((t,j)=>{if(l>=t.lv)i=j;});return i;};
 const base=(up,l)=>U.reduce((v,u,i)=>v*(1+u.add*up[i])*Math.pow(u.mul,up[i]),CFG.startIncome)*Math.pow(CFG.themeBonus,theme(l));
 const lazyRank=t=>{let i=0;CFG.lazy.forEach((q,j)=>{if(t>=q[0])i=j;});return i;};
 const income=s=>base(s.up,s.level)*(1+CFG.lazy[lazyRank(s.lazy)][1])*(1+.02*(s.dreams||[]).filter(n=>n>0).length);
 const cost=(i,n)=>Math.ceil(U[i].cost*Math.pow(U[i].grow,n));
 const gain=(s,i)=>{const n=s.up.slice();n[i]++;return base(n,s.level)-base(s.up,s.level);};
 const levels=s=>{let up=0;while(s.level<CFG.maxLevel&&s.xp>=need(s.level)){s.xp-=need(s.level);s.level++;up++;}return up;};
 const earn=(s,c)=>{if(!(c>0)||!Number.isFinite(c))return 0;s.coins+=c;s.total+=c;s.xp+=c;return levels(s);};
 const buy=(s,i)=>{const c=cost(i,s.up[i]);if(s.coins<c)return 0;s.coins=Math.max(0,s.coins-c);s.up[i]++;s.xp+=c*CFG.upgradeXp;levels(s);return c;};
 const best=s=>{let b=0,v=0;U.forEach((_,i)=>{const q=gain(s,i)/cost(i,s.up[i]);if(q>v){v=q;b=i;}});return b;};
 const away=(s,now)=>{const sec=(now-s.last)/1000;return sec>0?Math.min(sec,CFG.offlineHours*3600):0;};   // a clock set back earns nothing
 return{goal,need,theme,income,base,cost,gain,earn,buy,best,away,lazyRank};})();
