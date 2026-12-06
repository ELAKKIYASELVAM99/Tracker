export const pad=n=>String(n).padStart(2,'0');
export const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
export const today=()=>ymd(new Date());
export const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
export const weekStart=s=>addDays(s,-((parse(s).getDay()+6)%7));
export const monthRange=s=>{const d=parse(s);return[ymd(new Date(d.getFullYear(),d.getMonth(),1)),ymd(new Date(d.getFullYear(),d.getMonth()+1,0))]};
export const presetRange=(p,c)=>{const t=today();switch(p){case'today':return[t,t];case'yesterday':{const y=addDays(t,-1);return[y,y]}
case'week':{const w=weekStart(t);return[w,addDays(w,6)]}case'lastweek':{const w=addDays(weekStart(t),-7);return[w,addDays(w,6)]}
case'month':return monthRange(t);case'lastmonth':return monthRange(addDays(monthRange(t)[0],-1));
case'custom':return[c?.[0]||'0000-01-01',c?.[1]||'9999-12-31'];default:return['0000-01-01','9999-12-31']}};
export const inRange=(d,[a,b])=>d>=a&&d<=b;
export const daysIn=([a,b])=>{const o=[];for(let d=a;d<=b&&o.length<400;d=addDays(d,1))o.push(d);return o};
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export const KEYS=['workouts','runs','office','learning','journal'];
export const load=(k,fb)=>{try{const v=JSON.parse(localStorage.getItem('lifelog_'+k));return v??fb}catch{return fb}};
export const save=(k,v)=>{try{localStorage.setItem('lifelog_'+k,JSON.stringify(v))}catch{}};
export const fmtPace=(dur,dist)=>{if(!(dur>0&&dist>0))return'–';const p=dur/dist;let m=Math.floor(p),s=Math.round((p-m)*60);if(s===60){m++;s=0}return`${m}:${pad(s)} min/km`};
export const metric={workouts:i=>+i.duration||0,runs:i=>+i.distance||0,learning:i=>+i.duration||0,office:i=>+i.hours||0};
export const isDone={workouts:()=>true,runs:()=>true,learning:i=>i.status==='Completed',office:i=>i.status==='Completed'};
export const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
export const courses=l=>{const m={};[...l].sort((a,b)=>a.date.localeCompare(b.date)).forEach(i=>{const c=i.course.trim(),t=i.topic.trim().toLowerCase();m[c]??=new Map();
const o=m[c].get(t)||{name:i.topic.trim(),done:false};o.done=o.done||i.status==='Completed';m[c].set(t,o)});
return Object.entries(m).map(([name,mp])=>{const ts=[...mp.values()],dn=ts.filter(t=>t.done).length;return{name,total:ts.length,dn,pct:Math.round(dn/ts.length*100),next:ts.find(t=>!t.done)}})};
