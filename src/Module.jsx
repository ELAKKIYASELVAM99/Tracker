import {createContext,useContext,useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Briefcase,GraduationCap,Dumbbell,Footprints,BookOpen,Plus,Pencil,Trash2,X,Eye} from 'lucide-react';
import {today,parse,presetRange,inRange,fmtPace,sum,courses} from './utils';
export const Ctx=createContext();export const useApp=()=>useContext(Ctx);
const S3=['Pending','In Progress','Completed'],L3=['Not Started','In Progress','Completed'];
const cnt=(l,s)=>l.filter(i=>i.status===s).length;
export const MODS={
office:{key:'office',path:'/office',title:'Office',item:'task',icon:Briefcase,sts:S3,val:i=>`${i.hours} h`,label:i=>i.title,
 fields:[{n:'date',l:'Date',t:'date'},{n:'title',l:'Task title',t:'text'},{n:'description',l:'Description',t:'textarea',opt:1},{n:'hours',l:'Time spent (hours)',t:'number',step:'0.25'},{n:'status',l:'Status',t:'select',o:S3}],
 cols:[['Date',i=>i.date],['Task',i=>i.title],['Hours',i=>i.hours],['Status',i=>i.status,1]],
 stats:l=>[['Total tasks',l.length],['Completed',cnt(l,'Completed')],['Pending',cnt(l,'Pending')],['In progress',cnt(l,'In Progress')],['Total hours',sum(l,i=>+i.hours).toFixed(1)]]},
learning:{key:'learning',path:'/learning',title:'Learning',item:'learning activity',icon:GraduationCap,sts:L3,val:i=>`${i.duration} min`,label:i=>`${i.course}: ${i.topic}`,
 fields:[{n:'course',l:'Course name',t:'text',dl:1},{n:'topic',l:'Topic name',t:'text'},{n:'date',l:'Learning date',t:'date'},{n:'duration',l:'Duration (minutes)',t:'number'},{n:'status',l:'Status',t:'select',o:L3},{n:'notes',l:'Notes',t:'textarea',opt:1}],
 cols:[['Date',i=>i.date],['Course',i=>i.course],['Topic',i=>i.topic],['Min',i=>i.duration],['Status',i=>i.status,1]],
 stats:l=>{const c=courses(l),t=sum(c,x=>x.total),d=sum(c,x=>x.dn);return[['Courses',c.length],['Topics completed',d],['Learning hours',(sum(l,i=>+i.duration)/60).toFixed(1)],['Active courses',c.filter(x=>x.pct<100).length],['Overall progress',(t?Math.round(d/t*100):0)+'%']]}},
workouts:{key:'workouts',path:'/gym',title:'Gym',item:'workout',icon:Dumbbell,val:i=>`${i.duration} min`,label:i=>i.name,
 fields:[{n:'date',l:'Workout date',t:'date'},{n:'name',l:'Session name',t:'text'},{n:'muscle',l:'Muscle group',t:'select',o:['Chest','Back','Legs','Shoulders','Arms','Core','Full body']},{n:'duration',l:'Duration (minutes)',t:'number'},{n:'exercises',l:'Exercises',t:'exercises'},{n:'notes',l:'Notes',t:'textarea',opt:1}],
 cols:[['Date',i=>i.date],['Session',i=>i.name],['Muscle',i=>i.muscle],['Exercises',i=>i.exercises.length],['Min',i=>i.duration]],
 stats:l=>{const w=presetRange('week'),m=presetRange('month'),c={};l.forEach(i=>c[i.muscle]=(c[i.muscle]||0)+1);const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];
 return[['Sessions',l.length],['Total minutes',sum(l,i=>+i.duration)],['This week',l.filter(i=>inRange(i.date,w)).length],['This month',l.filter(i=>inRange(i.date,m)).length],['Top muscle group',top?top[0]:'–']]}},
runs:{key:'runs',path:'/running',title:'Running',item:'run',icon:Footprints,val:i=>`${i.distance} km`,label:i=>i.route||'Run',
 fields:[{n:'date',l:'Date',t:'date'},{n:'route',l:'Route / location',t:'text'},{n:'distance',l:'Distance (km)',t:'number',step:'0.01'},{n:'duration',l:'Duration (minutes)',t:'number',step:'0.1'},{n:'calories',l:'Calories burned',t:'number',opt:1},{n:'notes',l:'Notes',t:'textarea',opt:1}],
 cols:[['Date',i=>i.date],['Route',i=>i.route],['km',i=>i.distance],['Min',i=>i.duration],['Pace',i=>fmtPace(+i.duration,+i.distance)],['Cal',i=>i.calories||'–']],
 stats:l=>{const d=sum(l,i=>+i.distance),t=sum(l,i=>+i.duration);return[['Total km',d.toFixed(1)],['Avg pace',fmtPace(t,d)],['Total minutes',t],['Sessions',l.length],['Longest (km)',l.length?Math.max(...l.map(i=>+i.distance)):0]]}},
journal:{key:'journal',path:'/journal',title:'Journal',item:'journal entry',icon:BookOpen,unique:1,val:()=>'',label:i=>`Journal ${i.date}`,
 fields:[{n:'date',l:'Journal date',t:'date'},{n:'done',l:'What did I accomplish today?',t:'textarea'},{n:'learned',l:'What did I learn?',t:'textarea'},{n:'improve',l:'What can I improve?',t:'textarea'},{n:'goals',l:"Tomorrow's goals",t:'textarea'}],
 cols:[],stats:l=>[['Entries',l.length]]}};
const validate=(mod,v)=>{const e={};for(const f of mod.fields){const x=v[f.n];
 if(f.t==='exercises'){const ok=x.length&&x.every(r=>r.name.trim()&&+r.sets>0&&+r.reps>0&&Number.isInteger(+r.sets)&&Number.isInteger(+r.reps));if(!ok)e[f.n]='Each exercise needs a name and positive whole sets and reps';continue}
 if(f.opt&&(x===''||x==null))continue;
 if(f.t==='date'){if(!/^\d{4}-\d{2}-\d{2}$/.test(x)||isNaN(parse(x)))e[f.n]='Enter a valid date'}
 else if(f.t==='number'){if(!(+x>0))e[f.n]='Must be greater than zero'}
 else if(!String(x).trim())e[f.n]='Required'}return e};
export const Modal=({title,onClose,children})=>(<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal" role="dialog" aria-modal="true" aria-label={title}><div className="mh"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={onClose}><X size={18}/></button></div>{children}</div></div>);
export const Confirm=({text,onYes,onNo})=>(<Modal title="Please confirm" onClose={onNo}><p>{text}</p><div className="row end"><button className="btn" onClick={onNo}>Cancel</button><button className="btn danger" onClick={onYes}>Delete</button></div></Modal>);
export const Empty=({text,action,onAction})=>(<div className="empty"><p>{text}</p>{onAction&&<button className="btn primary" onClick={onAction}><Plus size={16}/>{action}</button>}</div>);
export const Stat=({l,v})=><div className="stat"><div className="sl">{l}</div><div className="sv">{v}</div></div>;
function Form({mod,init,onSave,onCancel}){
 const {data}=useApp();
 const [v,setV]=useState(()=>init.id?init:{...Object.fromEntries(mod.fields.map(f=>[f.n,f.t==='select'?f.o[0]:f.t==='date'?today():f.t==='exercises'?[{name:'',sets:'',reps:''}]:''])),...init});
 const [err,setErr]=useState({});const set=(n,x)=>setV(p=>({...p,[n]:x}));
 const submit=e=>{e.preventDefault();const er=validate(mod,v);setErr(er);if(Object.keys(er).length)return;onSave(v)};
 const setEx=(i,k,x)=>set('exercises',v.exercises.map((r,j)=>j===i?{...r,[k]:x}:r));
 return(<form onSubmit={submit} noValidate>
  {mod.fields.map(f=>(<div className="field" key={f.n}><label htmlFor={f.n}>{f.l}</label>
   {f.t==='textarea'?<textarea id={f.n} rows={3} value={v[f.n]} onChange={e=>set(f.n,e.target.value)}/>
   :f.t==='select'?<select id={f.n} value={v[f.n]} onChange={e=>set(f.n,e.target.value)}>{f.o.map(o=><option key={o}>{o}</option>)}</select>
   :f.t==='exercises'?<div>{v.exercises.map((r,i)=>(<div className="exrow" key={i}>
     <input aria-label="Exercise name" placeholder="Exercise" value={r.name} onChange={e=>setEx(i,'name',e.target.value)}/>
     <input aria-label="Sets" type="number" placeholder="Sets" value={r.sets} onChange={e=>setEx(i,'sets',e.target.value)}/>
     <input aria-label="Reps" type="number" placeholder="Reps" value={r.reps} onChange={e=>setEx(i,'reps',e.target.value)}/>
     <button type="button" className="icon" aria-label="Remove exercise" disabled={v.exercises.length<2} onClick={()=>set('exercises',v.exercises.filter((_,j)=>j!==i))}><Trash2 size={16}/></button></div>))}
     <button type="button" className="btn" onClick={()=>set('exercises',[...v.exercises,{name:'',sets:'',reps:''}])}><Plus size={16}/>Add exercise</button></div>
   :<input id={f.n} type={f.t} step={f.step} list={f.dl?'courses':undefined} value={v[f.n]} onChange={e=>set(f.n,e.target.value)}/>}
   {err[f.n]&&<div className="err">{err[f.n]}</div>}</div>))}
  {mod.key==='runs'&&<div className="field"><label>Pace (auto)</label><div className="pace">{fmtPace(+v.duration,+v.distance)}</div></div>}
  {mod.key==='learning'&&<datalist id="courses">{[...new Set(data.learning.map(i=>i.course))].map(c=><option key={c} value={c}/>)}</datalist>}
  <div className="row end"><button type="button" className="btn" onClick={onCancel}>Cancel</button><button className="btn primary">Save</button></div></form>);}
export const Detail=({mod,rec,onEdit,onDel})=>(<div className="detail">{mod.fields.map(f=><div key={f.n}><b>{f.l}</b><div className="pre">{f.t==='exercises'?rec[f.n].map(r=>`${r.name} — ${r.sets} × ${r.reps}`).join('\n'):String(rec[f.n]||'–')}</div></div>)}
 <div className="row end"><button className="btn" onClick={onEdit}><Pencil size={16}/>Edit</button><button className="btn danger" onClick={onDel}><Trash2 size={16}/>Delete</button></div></div>);
export function Module({mod}){
 const {data,upsert,remove,toast}=useApp(),loc=useLocation(),list=data[mod.key];
 const [q,setQ]=useState(''),[st,setSt]=useState(''),[pre,setPre]=useState('all'),[cr,setCr]=useState(['','']);
 const [edit,setEdit]=useState(null),[del,setDel]=useState(null),[view,setView]=useState(null);
 useEffect(()=>{const s=loc.state;if(!s)return;if(s.new)setEdit(s.init||{});if(s.view)setView(list.find(i=>i.id===s.view)||null);window.history.replaceState({},'')},[loc.state]);
 const rows=list.filter(i=>(!q||Object.values(i).join(' ').toLowerCase().includes(q.toLowerCase()))&&(!st||i.status===st)&&inRange(i.date,presetRange(pre,cr))).sort((a,b)=>b.date.localeCompare(a.date));
 const onSave=rec=>{if(mod.unique&&!rec.id){const d=list.find(i=>i.date===rec.date);if(d){setEdit(d);toast('An entry already exists for this date — editing it instead','warn');return}}
  upsert(mod.key,rec);setEdit(null);toast(`${mod.title} ${rec.id?'updated':'saved'} successfully`)};
 const Item=i=>mod.key==='journal'?(<article className="entry" key={i.id}><div className="row between"><h3>{parse(i.date).toDateString()}</h3><span><button className="icon" aria-label="Edit" onClick={()=>setEdit(i)}><Pencil size={16}/></button><button className="icon" aria-label="Delete" onClick={()=>setDel(i)}><Trash2 size={16}/></button></span></div>
  {mod.fields.slice(1).map(f=><div key={f.n}><b>{f.l}</b><p className="pre">{i[f.n]}</p></div>)}</article>):null;
 return(<div>
  <div className="row between"><div className="stats">{mod.stats(list).map(([l,v])=><Stat key={l} l={l} v={v}/>)}</div></div>
  {mod.key==='learning'&&<Courses list={list} onResume={(c,t)=>setEdit({course:c,topic:t})}/>}
  <div className="toolbar"><input aria-label="Search" placeholder={`Search ${mod.title.toLowerCase()}…`} value={q} onChange={e=>setQ(e.target.value)}/>
   {mod.sts&&<select aria-label="Status" value={st} onChange={e=>setSt(e.target.value)}><option value="">All statuses</option>{mod.sts.map(s=><option key={s}>{s}</option>)}</select>}
   <select aria-label="Date range" value={pre} onChange={e=>setPre(e.target.value)}>{[['all','All time'],['today','Today'],['yesterday','Yesterday'],['week','This week'],['lastweek','Last week'],['month','This month'],['lastmonth','Last month'],['custom','Custom range']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
   {pre==='custom'&&<><input type="date" aria-label="From" value={cr[0]} onChange={e=>setCr([e.target.value,cr[1]])}/><input type="date" aria-label="To" value={cr[1]} onChange={e=>setCr([cr[0],e.target.value])}/></>}
   <button className="btn primary" onClick={()=>setEdit({})}><Plus size={16}/>Add {mod.item}</button></div>
  {!list.length?<Empty text={`No ${mod.title.toLowerCase()} records yet.`} action={`Add ${mod.item}`} onAction={()=>setEdit({})}/>
  :!rows.length?<Empty text="Nothing matches the current filters."/>
  :mod.key==='journal'?rows.map(Item)
  :<div className="tablewrap"><table><thead><tr>{mod.cols.map(c=><th key={c[0]}>{c[0]}</th>)}<th>Actions</th></tr></thead><tbody>{rows.map(i=><tr key={i.id}>
    {mod.cols.map(c=><td key={c[0]}>{c[2]?<span className={'chip s-'+String(c[1](i)).replace(/\s/g,'')}>{c[1](i)}</span>:c[1](i)}</td>)}
    <td className="act"><button className="icon" aria-label="View" onClick={()=>setView(i)}><Eye size={16}/></button><button className="icon" aria-label="Edit" onClick={()=>setEdit(i)}><Pencil size={16}/></button><button className="icon" aria-label="Delete" onClick={()=>setDel(i)}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div>}
  {edit&&<Modal title={`${edit.id?'Edit':'Add'} ${mod.item}`} onClose={()=>setEdit(null)}><Form key={edit.id||'new'} mod={mod} init={edit} onSave={onSave} onCancel={()=>setEdit(null)}/></Modal>}
  {view&&<Modal title={mod.label(view)} onClose={()=>setView(null)}><Detail mod={mod} rec={view} onEdit={()=>{setEdit(view);setView(null)}} onDel={()=>{setDel(view);setView(null)}}/></Modal>}
  {del&&<Confirm text={`Delete this ${mod.item}? This cannot be undone.`} onNo={()=>setDel(null)} onYes={()=>{remove(mod.key,del.id);setDel(null);toast(`${mod.title} record deleted`)}}/>}
 </div>);}
function Courses({list,onResume}){const c=courses(list);if(!c.length)return null;
 return(<div className="panel"><h3>Course progress</h3>{c.map(x=>(<div key={x.name} className="course"><div className="row between"><b>{x.name}</b><span>{x.dn}/{x.total} topics · {x.pct}%</span></div>
  <div className="bar"><i style={{width:x.pct+'%'}}/></div>{x.next?<button className="btn sm" onClick={()=>onResume(x.name,x.next.name)}>Resume: {x.next.name}</button>:<span className="ok">Course complete</span>}</div>))}</div>);}
