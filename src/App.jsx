import { useEffect, useRef, useState } from 'react';
import { reportPdf } from './pdf';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Briefcase, GraduationCap, Dumbbell, Footprints, BarChart3, BookOpen, Settings as Cog, Menu, PanelLeft, Search, Plus, Download } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { courses, KEYS, load, save, uid, today, parse, ymd, addDays, weekStart, monthRange, presetRange, inRange, daysIn, metric, isDone, sum } from './utils';
import { Ctx, useApp, MODS, Module, Modal, Confirm, Empty, Stat, Detail } from './Module';
const NAV = [['/', 'Overview', LayoutDashboard], ['/office', 'Office', Briefcase], ['/learning', 'Learning', GraduationCap], ['/gym', 'Gym', Dumbbell], ['/running', 'Running', Footprints], ['/reports', 'Reports', BarChart3], ['/journal', 'Journal', BookOpen], ['/settings', 'Settings', Cog]];
const MK = Object.values(MODS); const byPath = p => MK.find(m => m.path === p);
const UNIT = { workouts: 'min', runs: 'km', learning: 'min', office: 'h' }, NAME = { workouts: 'Gym', runs: 'Running', learning: 'Learning', office: 'Office' };
const CATS = ['workouts', 'runs', 'learning', 'office'];
function Provider({ children }) {
  const [data, setData] = useState(() => Object.fromEntries(KEYS.map(k => { const v = load(k, []); return [k, Array.isArray(v) ? v : []] })));
  const [settings, setSettings] = useState(() => ({ theme: 'light', defaultCat: 'workouts', ...load('settings', {}) }));
  const [msg, setMsg] = useState(null);
  useEffect(() => { KEYS.forEach(k => save(k, data[k])) }, [data]);
  useEffect(() => { save('settings', settings); document.documentElement.dataset.theme = settings.theme }, [settings]);
  const toast = (t, type = 'ok') => { setMsg({ t, type }); setTimeout(() => setMsg(null), 2800) };
  const upsert = (k, r) => setData(p => ({ ...p, [k]: r.id ? p[k].map(x => x.id === r.id ? r : x) : [...p[k], { ...r, id: uid() }] }));
  const remove = (k, id) => setData(p => ({ ...p, [k]: p[k].filter(x => x.id !== id) }));
  return <Ctx.Provider value={{ data, setData, settings, setSettings, upsert, remove, toast }}>{children}{msg && <div className={'toast ' + msg.type} role="status">{msg.t}</div>}</Ctx.Provider>;
}
function Topbar({ title, onMenu }) {
  const { data } = useApp(), nav = useNavigate(), [q, setQ] = useState('');
  const hits = q.trim() ? MK.flatMap(m => data[m.key].filter(i => Object.values(i).join(' ').toLowerCase().includes(q.toLowerCase())).map(i => ({ m, i }))).slice(0, 8) : [];
  return (<header className="top"><button className="icon mobile" aria-label="Menu" onClick={onMenu}><Menu size={20} /></button><h1>{title}</h1><span className="date">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
    <div className="search"><Search size={16} /><input aria-label="Search all" placeholder="Search activities, notes…" value={q} onChange={e => setQ(e.target.value)} />
      {q.trim() && <div className="results">{hits.length ? hits.map(({ m, i }) => <button key={i.id} onClick={() => { setQ(''); nav(m.path, { state: { view: i.id } }) }}><b>{m.label(i)}</b><small>{m.title} · {i.date}</small></button>) : <div className="none">No results</div>}</div>}</div>
    <NavLink to="/settings" className="avatar" aria-label="Profile and settings">L</NavLink></header>);
}
function Layout() {
  const [col, setCol] = useState(false), [open, setOpen] = useState(false), loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const title = NAV.find(n => n[0] === loc.pathname)?.[1] || 'LIFELOG';
  return (<div className={'app' + (col ? ' collapsed' : '') + (open ? ' open' : '')}>
    <aside className="side"><div className="logo"><b>LIFELOG</b><button className="icon desk" aria-label="Collapse sidebar" onClick={() => setCol(!col)}><PanelLeft size={18} /></button></div>
      <nav>{NAV.map(([p, l, I]) => <NavLink key={p} to={p} end={p === '/'} title={l}><I size={18} /><span>{l}</span></NavLink>)}</nav></aside>
    {open && <div className="scrim" onClick={() => setOpen(false)} />}
    <div className="main"><Topbar title={title} onMenu={() => setOpen(true)} /><main>
      <Routes><Route path="/" element={<Dashboard />} />{MK.map(m => <Route key={m.path} path={m.path} element={<Module mod={m} />} />)}<Route path="/reports" element={<Reports />} /><Route path="/settings" element={<Settings />} /><Route path="*" element={<Navigate to="/" />} /></Routes></main></div></div>);
}
const totals = (data, r) => Object.fromEntries(CATS.map(k => [k, sum(data[k].filter(i => inRange(i.date, r)), metric[k])]));
function Dashboard() {
  const { data, settings } = useApp(), nav = useNavigate(), [cat, setCat] = useState(settings.defaultCat), t = today(), h = new Date().getHours();
  const tot = totals(data, [t, t]), items = CATS.flatMap(k => data[k].filter(i => i.date === t).map(i => ({ k, i, m: MODS[k] })));
  const comp = items.filter(x => isDone[x.k](x.i)).length, pct = items.length ? Math.round(comp / items.length * 100) : 0;
  const ws = weekStart(t), chart = daysIn([ws, addDays(ws, 6)]).map(d => ({ day: parse(d).toLocaleDateString(undefined, { weekday: 'short' }), value: +sum(data[cat].filter(i => i.date === d), metric[cat]).toFixed(2) }));
  const QA = [['Log Workout', '/gym'], ['Log Run', '/running'], ['Add Learning Activity', '/learning'], ['Add Office Activity', '/office'], ['Write Journal Entry', '/journal']];
  return (<div><div className="welcome"><h2>Good {h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}</h2><p>Small steps every day add up to big progress.</p>
    <div className="row wrap">{QA.map(([l, p]) => <button key={p} className="btn" onClick={() => nav(p, { state: { new: true } })}><Plus size={16} />{l}</button>)}</div></div>
    <div className="stats"><Stat l="Gym today" v={tot.workouts + ' min'} /><Stat l="Running today" v={tot.runs.toFixed(1) + ' km'} /><Stat l="Learning today" v={tot.learning + ' min'} /><Stat l="Office today" v={tot.office.toFixed(1) + ' h'} />
      <Stat l="Completed / logged" v={`${comp} / ${items.length}`} /><Stat l="Completion" v={pct + '%'} /></div>
    <div className="grid2"><section className="panel"><h3>Today's activity</h3>{items.length ? <ul className="timeline">{items.map(({ k, i, m }) => { const I = m.icon; return <li key={i.id}><button onClick={() => nav(m.path, { state: { view: i.id } })}><I size={18} /><span><b>{m.label(i)}</b><small>{m.title} · {i.date} · {m.val(i)}</small></span><span className={'chip s-' + (isDone[k](i) ? 'Completed' : String(i.status).replace(/\s/g, ''))}>{i.status || 'Completed'}</span></button></li> })}</ul>
      : <Empty text="No activities logged today." action="Log a workout" onAction={() => nav('/gym', { state: { new: true } })} />}</section>
      <section className="panel"><div className="row between"><h3>Weekly overview</h3><select aria-label="Category" value={cat} onChange={e => setCat(e.target.value)}>{CATS.map(c => <option key={c} value={c}>{NAME[c]}</option>)}</select></div>
        <div className="chart" role="img" aria-label={`Weekly ${NAME[cat]} in ${UNIT[cat]}: ${chart.map(c => c.day + ' ' + c.value).join(', ')}`}><ResponsiveContainer><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis allowDecimals /><Tooltip formatter={v => v + ' ' + UNIT[cat]} /><Bar dataKey="value" fill="#1A73E8" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></section></div></div>);
}
function Reports() {
  const { data } = useApp(), [tab, setTab] = useState('daily'), [d, setD] = useState(today()), [cr, setCr] = useState([addDays(today(), -6), today()]);
  const r = tab === 'daily' ? [d, d] : tab === 'weekly' ? [weekStart(d), addDays(weekStart(d), 6)] : tab === 'monthly' ? monthRange(d) : cr;
  const days = daysIn(r), tot = totals(data, r), inr = k => data[k].filter(i => inRange(i.date, r));
  const all = CATS.flatMap(k => inr(k).map(i => isDone[k](i))), cp = all.length ? Math.round(all.filter(Boolean).length / all.length * 100) : 0;
  const rows = days.map(x => ({
    date: x, day: x.slice(5), gym: sum(data.workouts.filter(i => i.date === x), metric.workouts), learning: sum(data.learning.filter(i => i.date === x), metric.learning), office: +(sum(data.office.filter(i => i.date === x), metric.office) * 60).toFixed(0), km: +sum(data.runs.filter(i => i.date === x), metric.runs).toFixed(2), sessions: data.workouts.filter(i => i.date === x).length,
    comp: (() => { const a = CATS.flatMap(k => data[k].filter(i => i.date === x).map(i => isDone[k](i))); return a.length ? Math.round(a.filter(Boolean).length / a.length * 100) : 0 })()
  }));
  const cs = courses(data.learning), ref = useRef(null), [busy, setBusy] = useState(false), { toast } = useApp();
  const download = async () => {
    setBusy(true); try {
      const stats = [['Gym sessions', inr('workouts').length], ['Gym minutes', tot.workouts], ['Running km', tot.runs.toFixed(1)], ['Running minutes', sum(inr('runs'), i => +i.duration || 0)], ['Learning hours', (tot.learning / 60).toFixed(1)], ['Office hours', tot.office.toFixed(1)], ['Completion', `${cp}% (${all.filter(Boolean).length}/${all.length})`], ...cs.map(c => ['Course: ' + c.name, `${c.pct}% (${c.dn}/${c.total} topics)`])];
      await reportPdf({ title: tab[0].toUpperCase() + tab.slice(1) + ' Report', range: r, stats, rows, root: ref.current }); toast('PDF downloaded')
    } catch (e) { console.error(e); toast('Could not create the PDF', 'err') } setBusy(false)
  };
  return (<div ref={ref}><div className="tabs" role="tablist">{['daily', 'weekly', 'monthly', 'custom'].map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
    <div className="toolbar">{tab === 'custom' ? <><input type="date" aria-label="From" value={cr[0]} onChange={e => setCr([e.target.value, cr[1]])} /><input type="date" aria-label="To" value={cr[1]} onChange={e => setCr([cr[0], e.target.value])} /></> : <input type="date" aria-label="Pick date" value={d} onChange={e => e.target.value && setD(e.target.value)} />}<span className="muted">{r[0]} → {r[1]}</span><button className="btn primary" style={{ marginLeft: 'auto' }} onClick={download} disabled={busy}><Download size={16} />{busy ? 'Preparing…' : 'Download PDF'}</button></div>
    <div className="stats"><Stat l="Gym sessions" v={inr('workouts').length} /><Stat l="Gym minutes" v={tot.workouts} /><Stat l="Running km" v={tot.runs.toFixed(1)} /><Stat l="Running minutes" v={sum(inr('runs'), i => +i.duration || 0)} /><Stat l="Learning hours" v={(tot.learning / 60).toFixed(1)} /><Stat l="Office hours" v={tot.office.toFixed(1)} /><Stat l="Completion" v={`${cp}% (${all.filter(Boolean).length}/${all.length})`} /></div>
    <div className="grid2"><section className="panel"><h3>Activity duration (min)</h3><div className="chart" role="img" aria-label="Bar chart of gym, learning and office minutes per day"><ResponsiveContainer><BarChart data={rows}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis /><Tooltip /><Legend /><Bar dataKey="gym" name="Gym" fill="#1A73E8" /><Bar dataKey="learning" name="Learning" fill="#188038" /><Bar dataKey="office" name="Office" fill="#F9AB00" /></BarChart></ResponsiveContainer></div></section>
      <section className="panel"><h3>Running distance (km)</h3><div className="chart" role="img" aria-label="Line chart of running distance per day"><ResponsiveContainer><LineChart data={rows}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis /><Tooltip /><Line type="monotone" dataKey="km" name="km" stroke="#1A73E8" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></section>
      <section className="panel"><h3>Gym frequency (sessions)</h3><div className="chart" role="img" aria-label="Bar chart of gym sessions per day"><ResponsiveContainer><BarChart data={rows}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="sessions" fill="#188038" /></BarChart></ResponsiveContainer></div></section>
      <section className="panel"><h3>Completion trend (%)</h3><div className="chart" role="img" aria-label="Line chart of daily completion percentage"><ResponsiveContainer><LineChart data={rows}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis domain={[0, 100]} /><Tooltip /><Line dataKey="comp" name="%" stroke="#188038" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></section></div>
    <section className="panel"><h3>Learning completion</h3>{cs.length ? cs.map(c => <div key={c.name} className="course"><div className="row between"><b>{c.name}</b><span>{c.pct}%</span></div><div className="bar"><i style={{ width: c.pct + '%' }} /></div></div>) : <p className="muted">No courses yet.</p>}</section></div>);
}

function Settings() {
  const { data, setData, settings, setSettings, toast } = useApp(), [clr, setClr] = useState(false);
  const exp = () => { const b = new Blob([JSON.stringify({ app: 'lifelog', exported: new Date().toISOString(), ...data }, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `lifelog-backup-${today()}.json`; a.click(); URL.revokeObjectURL(a.href) };
  const imp = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; try {
      const j = JSON.parse(await f.text()); const out = {};
      for (const k of KEYS) { const a = j[k] ?? []; if (!Array.isArray(a) || !a.every(i => i && typeof i.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(i.date))) throw new Error(k); out[k] = a }
      setData(out); toast('Backup imported successfully')
    } catch { toast('Invalid backup file — nothing was imported', 'err') }
  };
  return (<div className="settings"><section className="panel"><h3>Preferences</h3><div className="field"><label htmlFor="th">Theme</label><select id="th" value={settings.theme} onChange={e => setSettings({ ...settings, theme: e.target.value })}><option value="light">Light</option><option value="dark">Dark</option></select></div>
    <div className="field"><label htmlFor="dc">Default dashboard chart</label><select id="dc" value={settings.defaultCat} onChange={e => setSettings({ ...settings, defaultCat: e.target.value })}>{CATS.map(c => <option key={c} value={c}>{NAME[c]}</option>)}</select></div></section>
    <section className="panel"><h3>Data</h3><div className="row wrap"><button className="btn" onClick={exp}>Export JSON</button><label className="btn">Import JSON<input type="file" accept="application/json" hidden onChange={imp} /></label><button className="btn danger" onClick={() => setClr(true)}>Clear all data</button></div></section>
    {clr && <Confirm text="Delete ALL LIFELOG data? Export a backup first — this cannot be undone." onNo={() => setClr(false)} onYes={() => { setData(Object.fromEntries(KEYS.map(k => [k, []]))); setClr(false); toast('All data cleared') }} />}</div>);
}
export default function App() { return <BrowserRouter><Provider><Layout /></Provider></BrowserRouter> }
