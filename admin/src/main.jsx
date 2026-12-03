import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './fresh.css';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const permissionLabels = {
  'songs:delete': 'Desactivar canciones',
  'songs:review': 'Revisar solicitudes',
  'genres:manage': 'Administrar géneros',
  'employees:manage': 'Administrar empleados',
  'users:manage': 'Bloquear usuarios',
  'stats:view': 'Consultar dashboard',
};
const menu = [
  { id: 'resumen', icon: '▦', title: 'Dashboard' },
  { id: 'canciones', icon: '♫', title: 'Canciones' },
  { id: 'generos', icon: '◈', title: 'Géneros' },
  { id: 'usuarios', icon: '♙', title: 'Usuarios' },
  { id: 'empleados', icon: '▤', title: 'Empleados' },
  { id: 'solicitudes', icon: '✉', title: 'Solicitudes' },
  { id: 'configuracion', icon: '⚙', title: 'Configuración' },
];
const pageTitle = {
  resumen: 'Resumen general', canciones: 'Catálogo de canciones',
  generos: 'Géneros musicales', usuarios: 'Gestión de usuarios',
  empleados: 'Personal de MusicAlg', solicitudes: 'Solicitudes pendientes',
  configuracion: 'Configuración',
};
const Card = ({ children, className = '' }) => <section className={`glass-card ${className}`}>{children}</section>;
const Pill = ({ active = true, children }) => <span className={`status-pill ${active ? 'ok' : 'off'}`}>{children}</span>;
const Empty = ({ icon = '♫', children }) => <div className="empty-state"><span aria-hidden="true">{icon}</span><p>{children}</p></div>;
const formatDuration = n => `${Math.floor((Number(n) || 0) / 60)}:${String((Number(n) || 0) % 60).padStart(2,'0')}`;
const formatDate = d => d ? new Date(d).toLocaleDateString('es-MX', {day:'2-digit',month:'short',year:'numeric'}) : '—';
const matches = (text, q) => String(text || '').toLocaleLowerCase('es').includes(q.toLocaleLowerCase('es'));
// Gráficas sin datos ficticios: si no existen registros, muestran un estado vacío.
const compactNumber = value => Number(value ?? 0).toLocaleString('es-MX');
const monthLabel = mes => {
  if (!/^\d{4}-\d{2}$/.test(mes || '')) return mes;
  const [year,month] = mes.split('-').map(Number);
  return new Date(Date.UTC(year,month-1,1)).toLocaleDateString('es-MX',{month:'short',timeZone:'UTC'}).replace('.','');
};
function ActivityChart({values=[],kind='reproducciones'}) {
  const max=Math.max(1,...values.map(v=>Number(v[kind])||0));
  const hasData=values.some(v=>Number(v[kind])>0);
  if(!hasData)return <Empty icon="▥">Aún no hay {kind==='reproducciones'?'reproducciones registradas':'canciones registradas'} en este periodo.</Empty>;
  return <div className="chart-frame" role="img" aria-label={`Actividad mensual: ${values.map(v=>`${monthLabel(v.mes)} ${v[kind]||0}`).join(', ')}`}>
    <div className="chart-gridlines" aria-hidden="true"><span/><span/><span/><span/></div>
    <div className="chart-bars">{values.map(v=><div className="chart-bar-column" key={v.mes} title={`${monthLabel(v.mes)}: ${compactNumber(v[kind])}`}>
      <div className="chart-bar-track"><div className="chart-bar" style={{height:`${Number(v[kind])>0?Math.max(3,Number(v[kind])/max*100):0}%`}}/></div>
      <small>{monthLabel(v.mes)}</small>
    </div>)}</div>
  </div>;
}
const genreColors=['#19e7c0','#0cb99e','#0d897f','#49f4e2','#a4ffe1','#2d7979','#6cc1b2','#114c4a','#b2d2ca','#1f7169'];
function GenreDonut({items=[]}){
  const active=items.filter(g=>g.canciones>0);
  const total=active.reduce((sum,g)=>sum+g.canciones,0);
  if(total===0)return <Empty icon="◉">La distribución aparecerá cuando se publiquen canciones.</Empty>;
  let used=0;
  const stops=active.map((g,i)=>{const start=used; used+=g.canciones/total*100;return `${genreColors[i%genreColors.length]} ${start}% ${used}%`;});
  return <div className="genre-breakdown">
    <div className="donut" style={{background:`conic-gradient(${stops.join(',')})`}} role="img" aria-label={`Distribución de ${total} canciones publicadas`}><div className="donut-hole"><strong>{compactNumber(total)}</strong><small>publicadas</small></div></div>
    <div className="genre-legend">{active.slice(0,9).map((g,i)=><div className="legend-row" key={g.id}><i style={{background:genreColors[i%genreColors.length]}}/><span>{g.nombre}</span><strong>{g.canciones}</strong><small>{Math.round(g.canciones/total*100)}%</small></div>)}</div>
  </div>;
}
const initialStaff = {nombre:'', correo:'',password:'',puesto:'Moderación',rol:'empleado',permisos:[]};

function App(){
  const [token,setToken] = useState(()=>sessionStorage.getItem('ma_token') || '');
  const [user,setUser] = useState(null);
  const [correo,setCorreo] = useState('');
  const [password,setPassword] = useState('');
  const [view,setView] = useState('resumen');
  const [navOpen,setNavOpen] = useState(false);
  const [query,setQuery] = useState('');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [stats,setStats] = useState({});
  const [genres,setGenres] = useState([]);
  const [songs,setSongs] = useState([]);
  const [users,setUsers] = useState([]);
  const [employees,setEmployees] = useState([]);
  const [submissions,setSubmissions] = useState([]);
  const [newGenre,setNewGenre] = useState('');
  const [genreFilter,setGenreFilter] = useState('');
  const [chartKind,setChartKind] = useState('reproducciones');
  const [chartRange,setChartRange] = useState('6');
  const [staff,setStaff] = useState(initialStaff);
  const [editingGenre,setEditingGenre] = useState(null);
  const [editingEmployee,setEditingEmployee] = useState(null);
  const searchRef = useRef(null);

  const api = useCallback(async(path, options = {}, t = token) => {
    const headers = { ...(options.headers || {}) };
    if(t) headers.Authorization = `Bearer ${t}`;
    if(options.body && !(options.body instanceof FormData)) headers['Content-Type']='application/json';
    const r = await fetch(`${BASE}${path}`, {...options,headers});
    const result = await r.json().catch(()=>({}));
    if(!r.ok) throw new Error(result.error || `Error HTTP ${r.status}`);
    return result;
  },[token]);
  const logout = useCallback(()=>{sessionStorage.removeItem('ma_token');setToken('');setUser(null);setMessage('');},[]);
  const refresh = useCallback(async(t=token)=>{
    if(!t)return;
    const who = await api('/auth/me',{},t);
    if(!['superadmin','administrador','empleado'].includes(who.user.rol)){logout();return;}
    setUser(who.user);
    const calls = [
      ['/admin/stats', setStats], ['/admin/genres', setGenres], ['/admin/songs', setSongs],
      ['/admin/users', setUsers], ['/admin/employees', setEmployees], ['/admin/submissions', setSubmissions]
    ];
    const responses = await Promise.allSettled(calls.map(([p])=>api(p,{},t)));
    responses.forEach((r,i)=>{if(r.status==='fulfilled')calls[i][1](r.value);});
  },[api,token,logout]);
  useEffect(()=>{refresh().catch(e=>{setMessage(e.message);logout();});},[refresh,logout]);
  useEffect(()=>{
    function keydown(e){if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){e.preventDefault();searchRef.current?.focus();}}
    window.addEventListener('keydown',keydown);
    return ()=>window.removeEventListener('keydown',keydown);
  },[]);
  async function action(fn,success){
    setBusy(true);setMessage('');
    try{await fn();setMessage(success);await refresh();return true;}
    catch(e){setMessage(e.message);return false;}
    finally{setBusy(false);}
  }
  async function login(e){
    e.preventDefault();setBusy(true);setMessage('');
    try{
      const result=await api('/auth/login',{method:'POST',body:JSON.stringify({correo,password})},'');
      if(!['administrador','superadmin','empleado'].includes(result.user.rol))throw new Error('Esta cuenta no tiene acceso administrativo.');
      sessionStorage.setItem('ma_token',result.token);setToken(result.token);setPassword('');
    }catch(e){setMessage(e.message);}finally{setBusy(false);}
  }
  const json=(method,body)=>({method,body:JSON.stringify(body)});
  function navigate(next){setView(next);setQuery('');setMessage('');setNavOpen(false);}
  const isOwner=user?.rol==='superadmin';
  const q=query.trim();
  const filteredSongs=useMemo(()=>songs.filter(s=>(!genreFilter||String(s.generoId?._id||s.generoId)===genreFilter) && (!q || [s.nombre,s.artistaNombre,s.generoId?.nombre,s.estado].some(t=>matches(t,q)))),[songs,genreFilter,q]);
  const filteredGenres=useMemo(()=>genres.filter(g=>matches(g.nombre,q)),[genres,q]);
  const filteredUsers=useMemo(()=>users.filter(u=>[u.nombre,u.correo,u.estado].some(t=>matches(t,q))),[users,q]);
  const filteredEmployees=useMemo(()=>employees.filter(e=>[e.usuarioId?.nombre,e.usuarioId?.correo,e.puesto,e.estado].some(t=>matches(t,q))),[employees,q]);
  const filteredSubmissions=useMemo(()=>submissions.filter(s=>[s.cancionId?.nombre,s.cancionId?.artistaNombre].some(t=>matches(t,q))),[submissions,q]);
  async function deactivateSong(s){
    if(!window.confirm(`¿Desactivar «${s.nombre}»? Dejará de estar disponible, pero su historial se conservará.`))return;
    await action(()=>api(`/admin/songs/${s._id}`,{method:'DELETE'}),'Canción desactivada correctamente.');
  }
  async function toggleUser(u){
    const estado=u.estado==='activo'?'suspendido':'activo';
    if(!window.confirm(`¿${estado==='activo'?'Desbloquear':'Bloquear'} la cuenta de ${u.nombre}?`))return;
    await action(()=>api(`/admin/users/${u._id}/status`,json('PATCH',{estado})),'Estado del usuario actualizado.');
  }
  async function submitGenre(e){
    e.preventDefault();
    const name=newGenre.trim();if(!name)return;
    if(await action(()=>api('/admin/genres',json('POST',{nombre:name})),'Género creado.'))setNewGenre('');
  }
  async function saveGenre(e){
    e.preventDefault();if(!editingGenre)return;
    const data={nombre:editingGenre.nombre.trim(),descripcion:editingGenre.descripcion||''};
    if(await action(()=>api(`/admin/genres/${editingGenre._id}`,json('PATCH',data)),'Género actualizado.'))setEditingGenre(null);
  }
  async function toggleGenre(g){
    if(g.activo && !window.confirm(`¿Desactivar el género «${g.nombre}»?`))return;
    await action(()=>api(g.activo?`/admin/genres/${g._id}`:`/admin/genres/${g._id}/restore`,{method:g.activo?'DELETE':'PATCH'}),g.activo?'Género desactivado.':'Género reactivado.');
  }
  async function createStaff(e){
    e.preventDefault();
    if(await action(()=>api('/admin/employees',json('POST',staff)),'Empleado registrado.'))setStaff(initialStaff);
  }
  async function saveEmployee(e){
    e.preventDefault();if(!editingEmployee)return;
    const {puesto,permisos}=editingEmployee;
    if(await action(()=>api(`/admin/employees/${editingEmployee._id}`,json('PATCH',{puesto,permisos})),'Empleado actualizado.'))setEditingEmployee(null);
  }
  async function toggleEmployee(e){
    const estado=e.estado==='activo'?'suspendido':'activo';
    if(!window.confirm(`¿${estado==='activo'?'Reactivar':'Desactivar'} a ${e.usuarioId?.nombre||'este empleado'}?`))return;
    await action(()=>api(`/admin/employees/${e._id}`,json('PATCH',{estado})),'Estado del empleado actualizado.');
  }
  async function approveSubmission(s){
    if(!window.confirm(`¿Aprobar «${s.cancionId?.nombre||'esta canción'}» para publicarla?`))return;
    await action(()=>api(`/admin/submissions/${s._id}/approve`,{method:'POST'}),'Canción aprobada y publicada.');
  }
  if(!token)return <div className="login-bg"><form className="login-card" onSubmit={login}>
    <div className="brand"><span className="brand-note">♫</span> Music<span>Alg</span></div>
    <div className="login-emblem" aria-hidden="true">♫</div>
    <small className="eyebrow">ACCESO DE PERSONAL</small>
    <h1>Bienvenido a MusicAlg</h1>
    <p>Inicia sesión para administrar la plataforma de forma segura.</p>
    <label>Correo electrónico<input type="email" autoComplete="username" placeholder="correo@ejemplo.com" value={correo} onChange={e=>setCorreo(e.target.value)} required/></label>
    <label>Contraseña<input type="password" autoComplete="current-password" placeholder="Tu contraseña" value={password} onChange={e=>setPassword(e.target.value)} required/></label>
    <button disabled={busy} type="submit" className="primary full-width">{busy?'Entrando…':'Iniciar sesión  →'}</button>
    {message&&<div className="alert" role="alert">{message}</div>}
    <p className="login-note">Solo administradores y empleados autorizados.</p>
  </form></div>;

  const metricCards=[
    {label:'Canciones publicadas',value:stats.canciones,icon:'♫',detail:`Meta inicial: 225`,tone:'aqua'},
    {label:'Usuarios musicales',value:stats.usuarios,icon:'♙',detail:`${compactNumber(stats.bloqueados)} bloqueados`,tone:'soft'},
    {label:'Géneros activos',value:stats.generos,icon:'◈',detail:'25 canciones por género',tone:'aqua'},
    {label:'Solicitudes pendientes',value:stats.pendientes,icon:'✉',detail:'En espera de revisión',tone:'soft'}
  ];
  const series=(stats.timeline||[]).slice(chartRange==='6'?-6:-12);
  const genreItems=stats.porGenero||[];
  const target=genreItems.length*25;
  const progress=target>0?Math.round(Math.min(100,(Number(stats.canciones)||0)/target*100)):0;
  const songTable=(list,compact=false)=><div className="table-wrap"><table>
    <thead><tr><th>Título</th><th>Artista</th><th>Género</th>{!compact&&<th>Duración</th>}<th>Estado</th><th>Acciones</th></tr></thead>
    <tbody>{list.map(s=><tr key={s._id}>
      <td><span className="song-cell"><span className="song-icon" aria-hidden="true">♫</span><strong>{s.nombre}</strong></span></td>
      <td>{s.artistaNombre||'—'}</td><td><span className="genre-pill">{s.generoId?.nombre||'—'}</span></td>
      {!compact&&<td>{formatDuration(s.duracion)}</td>}
      <td><Pill active={s.estado==='publicada'}>{s.estado}</Pill></td>
      <td>{s.estado!=='desactivada'?<button disabled={busy} onClick={()=>deactivateSong(s)} className="danger subtle-btn" title="Desactivar canción">Desactivar</button>:<span className="muted">Sin acciones</span>}</td>
    </tr>)}</tbody>
  </table>{!list.length&&<Empty>No hay canciones que coincidan con esta consulta.</Empty>}</div>;

  return <div className="shell">
    {navOpen&&<button type="button" className="mobile-nav-backdrop" aria-label="Cerrar menú de navegación" onClick={()=>setNavOpen(false)}/>}
    <aside id="musicalg-navigation" className={`sidebar ${navOpen?'is-open':''}`}>
      <div className="sidebar-brand-row"><div className="brand"><span className="brand-note">♫</span> Music<span>Alg</span></div><button type="button" className="mobile-close" aria-label="Cerrar menú" onClick={()=>setNavOpen(false)}>×</button></div>
      <small className="eyebrow nav-caption">ADMINISTRACIÓN</small>
      <nav aria-label="Panel principal">{menu.map(item=><button key={item.id} className={`nav-item ${view===item.id?'active':''}`} aria-current={view===item.id?'page':undefined} onClick={()=>navigate(item.id)}><span className="nav-icon" aria-hidden="true">{item.icon}</span><span>{item.title}</span>{item.id==='solicitudes'&&Number(stats.pendientes)>0&&<span className="nav-count">{stats.pendientes}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="profile-row"><div className="avatar" aria-hidden="true">{user?.nombre?.[0]?.toUpperCase()||'A'}</div><div><strong>{user?.nombre||'Administrador'}</strong><small>{user?.rol}</small></div></div><button className="logout" onClick={logout}>↪  Cerrar sesión</button></div>
    </aside>
    <main className="main-content">
      <div className="topbar"><button type="button" className="mobile-menu-button" aria-label="Abrir menú de navegación" aria-expanded={navOpen} aria-controls="musicalg-navigation" onClick={()=>setNavOpen(true)}>☰<span>Menú</span></button><label className="global-search"><span aria-hidden="true">⌕</span><input ref={searchRef} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar en esta sección..." aria-label="Buscar en esta sección"/><kbd>Ctrl + K</kbd></label><div className="top-actions"><button className="square-btn" title="Ver solicitudes" onClick={()=>navigate('solicitudes')}>✉{Number(stats.pendientes)>0&&<i/>}</button><button className="avatar-mini" title="Ver configuración" onClick={()=>navigate('configuracion')}>{user?.nombre?.[0]?.toUpperCase()||'A'}</button></div></div>
      <header className="page-header"><div><div className="accent-bar"/><h1>{pageTitle[view]}</h1><p>{view==='resumen'?'Control administrativo de MusicAlg':'Gestiona esta sección con claridad y seguridad'}</p></div><button className="outline" disabled={busy} onClick={()=>action(()=>refresh(),'Datos actualizados.')}>↻  Actualizar</button></header>
      {message&&<div className="alert" role="status"><span>{message}</span><button aria-label="Cerrar mensaje" onClick={()=>setMessage('')}>×</button></div>}
      {view==='resumen'&&<>
        <div className="stats-grid">{metricCards.map(m=><Card key={m.label} className={`metric-card ${m.tone}`}><div className="metric-copy"><p>{m.label}</p><strong>{m.value===undefined?'—':compactNumber(m.value)}</strong><small>{m.detail}</small></div><div className="metric-icon" aria-hidden="true">{m.icon}</div><div className="metric-deco" aria-hidden="true"/></Card>)}</div>
        <div className="dashboard-charts">
          <Card className="activity-card"><div className="card-head"><div><small className="eyebrow">ANÁLISIS DE ACTIVIDAD</small><h2>Actividad musical</h2><p>Datos registrados en los últimos meses</p></div><div className="chart-controls"><label className="sr-only" htmlFor="chart-kind">Tipo de actividad</label><select id="chart-kind" value={chartKind} onChange={e=>setChartKind(e.target.value)}><option value="reproducciones">Reproducciones</option><option value="registradas">Canciones registradas</option></select><label className="sr-only" htmlFor="chart-range">Periodo</label><select id="chart-range" value={chartRange} onChange={e=>setChartRange(e.target.value)}><option value="6">6 meses</option><option value="12">12 meses</option></select></div></div><div className="chart-total"><strong>{compactNumber(series.reduce((n,m)=>n+(Number(m[chartKind])||0),0))}</strong><span>{chartKind==='reproducciones'?'reproducciones registradas':'canciones registradas'} en el periodo</span></div><ActivityChart kind={chartKind} values={series}/></Card>
          <Card className="genre-chart-card"><div className="card-head"><div><small className="eyebrow">CATÁLOGO MUSICAL</small><h2>Distribución por género</h2><p>Canciones publicadas por categoría</p></div><button className="outline small" onClick={()=>navigate('generos')}>Ver géneros ↗</button></div><GenreDonut items={genreItems}/></Card>
        </div>
        <div className="dashboard-lower">
          <Card className="recent-card"><div className="card-head"><div><small className="eyebrow">CONTENIDO</small><h2>Canciones recientes</h2><p>Últimos registros recibidos por MusicAlg</p></div><button className="outline small" onClick={()=>navigate('canciones')}>Ver todas ↗</button></div><div className="table-wrap"><table className="recent-table"><thead><tr><th>Canción</th><th>Género</th><th>Fecha</th><th>Estado</th></tr></thead><tbody>{(stats.recientes||[]).map(s=><tr key={s.id}><td><span className="song-cell"><span className="song-icon" aria-hidden="true">♫</span><span><strong>{s.nombre}</strong><small className="table-subline">{s.artista||'—'}</small></span></span></td><td><span className="genre-pill">{s.genero}</span></td><td>{formatDate(s.fecha)}</td><td><Pill active={s.estado==='publicada'}>{s.estado}</Pill></td></tr>)}</tbody></table>{!stats.recientes?.length&&<Empty icon="♫">Las canciones creadas por usuarios aparecerán aquí.</Empty>}</div></Card>
          <Card className="goals-card"><div className="card-head"><div><small className="eyebrow">OBJETIVOS</small><h2>Avance del catálogo</h2><p>Meta inicial: 25 canciones por género</p></div><span className="count-pill">{progress}%</span></div><div className="goal-overview"><strong>{compactNumber(stats.canciones)}<span> / {compactNumber(target)}</span></strong><span>canciones publicadas</span></div><div className="goal-list">{genreItems.map(g=><div className="goal-item" key={g.id}><div className="goal-meta"><span>{g.nombre}</span><strong>{g.canciones} / 25</strong></div><div className="goal-track"><div style={{width:`${Math.min(100,g.canciones/25*100)}%`}}/></div></div>)}</div></Card>
        </div>
        <div className="dashboard-bottom">
          <Card className="system-card"><div className="card-head"><div><small className="eyebrow">PLATAFORMA</small><h2>Estado de la comunidad</h2><p>Totales actuales de MusicAlg</p></div></div><div className="system-metrics"><div><span className="system-icon">▤</span><strong>{compactNumber(stats.empleados)}</strong><small>Empleados activos</small></div><div><span className="system-icon">◉</span><strong>{compactNumber(stats.reproducciones)}</strong><small>Reproducciones</small></div><div><span className="system-icon">☰</span><strong>{compactNumber(stats.playlists)}</strong><small>Playlists creadas</small></div><div><span className="system-icon">♥</span><strong>{compactNumber(stats.favoritos)}</strong><small>Favoritos guardados</small></div></div></Card>
          <Card className="audit-card"><div className="card-head"><div><small className="eyebrow">AUDITORÍA</small><h2>Actividad administrativa</h2><p>Últimas acciones guardadas en la bitácora</p></div></div><div className="audit-list">{(stats.actividad||[]).map(a=><div className="audit-item" key={a.id}><span className="audit-symbol" aria-hidden="true">↗</span><div><strong>{a.accion} · {a.modulo}</strong><small>{a.usuario} · {formatDate(a.fecha)}</small></div></div>)}{!stats.actividad?.length&&<Empty icon="◎">Todavía no hay acciones registradas.</Empty>}</div></Card>
        </div>
        <Card className="quick-actions new-quick"><div className="quick-label"><span className="flash-icon" aria-hidden="true">ϟ</span><div><h2>Gestión rápida</h2><p>Administra la plataforma sin subir música desde este panel.</p></div></div><div className="quick-buttons"><button className="primary" onClick={()=>navigate('canciones')}>♫  Canciones ↗</button><button className="outline" onClick={()=>navigate('generos')}>◈  Géneros ↗</button><button className="outline" onClick={()=>navigate('usuarios')}>♙  Usuarios ↗</button><button className="outline" onClick={()=>navigate('empleados')}>▤  Empleados ↗</button></div></Card>
      </>}
      {view==='canciones'&&<Card><div className="card-head"><div><h2>♫  Música publicada y en revisión</h2><p>Los usuarios suben canciones; desde aquí puedes consultar y desactivar.</p></div><span className="count-pill">{filteredSongs.length} registros</span></div><div className="filters"><label>Género <select value={genreFilter} onChange={e=>setGenreFilter(e.target.value)}><option value="">Todos los géneros</option>{genres.filter(g=>g.activo).map(g=><option key={g._id} value={g._id}>{g.nombre}</option>)}</select></label><span className="muted">La eliminación conserva el historial.</span></div>{songTable(filteredSongs)}</Card>}
      {view==='generos'&&<div className="content-grid"><Card><div className="card-head"><div><h2>◈  Géneros registrados</h2><p>Crea, edita, desactiva y reactiva géneros.</p></div><span className="count-pill">{filteredGenres.length}</span></div><div className="table-wrap"><table><thead><tr><th>Género</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{filteredGenres.map(g=><tr key={g._id}><td><strong>{g.nombre}</strong></td><td><Pill active={g.activo}>{g.activo?'Activo':'Desactivado'}</Pill></td><td className="actions-cell"><button disabled={busy} className="outline small" onClick={()=>setEditingGenre({...g,descripcion:g.descripcion||''})}>Editar</button><button disabled={busy} className={g.activo?'danger subtle-btn':'outline small'} onClick={()=>toggleGenre(g)}>{g.activo?'Desactivar':'Reactivar'}</button></td></tr>)}</tbody></table>{!filteredGenres.length&&<Empty>Sin géneros coincidentes.</Empty>}</div></Card><Card className="sticky-side"><h2>＋  Crear género</h2><p>Un nuevo género aparecerá en el buscador de música cuando esté activo.</p><form onSubmit={submitGenre} className="vertical-form"><label>Nombre del género<input value={newGenre} onChange={e=>setNewGenre(e.target.value)} placeholder="Ej. Soul" required minLength={2}/></label><button className="primary" disabled={busy} type="submit">Crear género</button></form><p className="helper">No podrás desactivar un género si todavía tiene canciones activas o pendientes.</p></Card></div>}
      {view==='usuarios'&&<Card><div className="card-head"><div><h2>♙  Usuarios registrados</h2><p>Consulta el estado de las cuentas y controla su acceso.</p></div><span className="count-pill">{filteredUsers.length} usuarios</span></div><div className="table-wrap"><table><thead><tr><th>Usuario</th><th>Correo</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{filteredUsers.map(u=><tr key={u._id}><td><span className="person-cell"><span className="initial">{u.nombre?.[0]?.toUpperCase()||'U'}</span><strong>{u.nombre}</strong></span></td><td>{u.correo}</td><td><Pill active={u.estado==='activo'}>{u.estado==='activo'?'Activo':'Bloqueado'}</Pill></td><td><button disabled={busy} className={u.estado==='activo'?'danger subtle-btn':'outline small'} onClick={()=>toggleUser(u)}>{u.estado==='activo'?'Bloquear':'Desbloquear'}</button></td></tr>)}</tbody></table>{!filteredUsers.length&&<Empty>No hay usuarios disponibles o no tienes permiso para consultarlos.</Empty>}</div></Card>}
      {view==='empleados'&&<div className="content-grid"><Card><div className="card-head"><div><h2>▤  Personal registrado</h2><p>Consulta puestos, estados y permisos.</p></div><span className="count-pill">{filteredEmployees.length}</span></div><div className="table-wrap"><table><thead><tr><th>Empleado</th><th>Puesto</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{filteredEmployees.map(e=><tr key={e._id}><td><strong>{e.usuarioId?.nombre||'—'}</strong><br/><small>{e.usuarioId?.correo||''}</small></td><td>{e.puesto}</td><td><Pill active={e.estado==='activo'}>{e.estado}</Pill></td><td className="actions-cell">{isOwner?<><button className="outline small" disabled={busy} onClick={()=>setEditingEmployee({...e,permisos:[...(e.permisos||[])]})}>Editar</button><button className={e.estado==='activo'?'danger subtle-btn':'outline small'} disabled={busy} onClick={()=>toggleEmployee(e)}>{e.estado==='activo'?'Desactivar':'Reactivar'}</button></>:<span className="muted">Solo lectura</span>}</td></tr>)}</tbody></table>{!filteredEmployees.length&&<Empty>No hay personal disponible o no tienes permiso para consultarlo.</Empty>}</div></Card>{isOwner&&<Card className="sticky-side"><h2>＋  Registrar empleado</h2><p>Solo el superadministrador puede crear cuentas de personal.</p><form className="vertical-form" onSubmit={createStaff}>{[['nombre','Nombre completo','text'],['correo','Correo electrónico','email'],['password','Contraseña (mín. 12 caracteres)','password'],['puesto','Puesto','text']].map(([k,label,type])=><label key={k}>{label}<input required type={type} minLength={k==='password'?12:undefined} autoComplete={k==='password'?'new-password':'off'} value={staff[k]} onChange={e=>setStaff(prev=>({...prev,[k]:e.target.value}))}/></label>)}<label>Rol<select value={staff.rol} onChange={e=>setStaff(prev=>({...prev,rol:e.target.value}))}><option value="empleado">Empleado</option><option value="administrador">Administrador</option></select></label><strong className="field-title">Permisos</strong><div className="checkboxes">{Object.entries(permissionLabels).map(([code,label])=><label key={code} className="checkbox-row"><input type="checkbox" checked={staff.permisos.includes(code)} onChange={e=>setStaff(p=>({...p,permisos:e.target.checked?[...p.permisos,code]:p.permisos.filter(x=>x!==code)}))}/>{label}</label>)}</div><button disabled={busy} type="submit" className="primary">Crear empleado</button></form></Card>}</div>}
      {view==='solicitudes'&&<Card><div className="card-head"><div><h2>✉  Solicitudes de publicación</h2><p>Revisa canciones enviadas por usuarios antes de publicarlas.</p></div><span className="count-pill">{filteredSubmissions.length} pendientes</span></div>{filteredSubmissions.map(s=><div className="submission-row" key={s._id}><div className="song-icon">♫</div><div className="submission-meta"><strong>{s.cancionId?.nombre||'Canción'}</strong><small>{s.cancionId?.artistaNombre||'Artista no especificado'} · Esperando revisión</small></div><button disabled={busy} className="primary small" onClick={()=>approveSubmission(s)}>Aprobar canción</button></div>)}{!filteredSubmissions.length&&<Empty icon="✉">No hay solicitudes pendientes o no tienes permisos para revisarlas.</Empty>}<p className="helper">Aprobar es publicar el audio enviado por el usuario. Comprueba antes la autorización y licencia correspondiente.</p></Card>}
      {view==='configuracion'&&<div className="content-grid"><Card><h2>⚙  Información de la plataforma</h2><div className="setting-line"><span>Proyecto</span><strong>MusicAlg</strong></div><div className="setting-line"><span>API configurada</span><code>{BASE}</code></div><div className="setting-line"><span>Sesión</span><Pill>Activa</Pill></div><div className="setting-line"><span>Rol actual</span><strong>{user?.rol}</strong></div><p className="helper">Las credenciales de MongoDB y Backblaze se configuran únicamente en el servidor, nunca en este panel.</p></Card><Card className="sticky-side"><h2>♢  Cuenta administrativa</h2><div className="profile-row"><div className="avatar">{user?.nombre?.[0]?.toUpperCase()||'A'}</div><div><strong>{user?.nombre}</strong><small>{user?.correo}</small></div></div><button className="outline full-width" onClick={logout}>Cerrar sesión</button></Card></div>}
    </main>
    {editingGenre&&<div className="modal-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setEditingGenre(null);}}><form className="modal-card" onSubmit={saveGenre} role="dialog" aria-modal="true" aria-label="Editar género"><h2>Editar género</h2><p>Actualiza los datos del género seleccionado.</p><label>Nombre<input value={editingGenre.nombre} onChange={e=>setEditingGenre(g=>({...g,nombre:e.target.value}))} required minLength={2}/></label><label>Descripción<textarea rows={3} value={editingGenre.descripcion} onChange={e=>setEditingGenre(g=>({...g,descripcion:e.target.value}))}/></label><div className="modal-actions"><button type="button" className="outline" onClick={()=>setEditingGenre(null)}>Cancelar</button><button disabled={busy} type="submit" className="primary">Guardar cambios</button></div></form></div>}
    {editingEmployee&&<div className="modal-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setEditingEmployee(null);}}><form className="modal-card" onSubmit={saveEmployee} role="dialog" aria-modal="true" aria-label="Editar empleado"><h2>Editar empleado</h2><p>{editingEmployee.usuarioId?.nombre||'Cuenta de personal'}</p><label>Puesto<input required value={editingEmployee.puesto} onChange={e=>setEditingEmployee(x=>({...x,puesto:e.target.value}))}/></label><strong className="field-title">Permisos</strong><div className="checkboxes">{Object.entries(permissionLabels).map(([code,label])=><label className="checkbox-row" key={code}><input type="checkbox" checked={editingEmployee.permisos.includes(code)} onChange={e=>setEditingEmployee(x=>({...x,permisos:e.target.checked?[...x.permisos,code]:x.permisos.filter(p=>p!==code)}))}/>{label}</label>)}</div><div className="modal-actions"><button type="button" className="outline" onClick={()=>setEditingEmployee(null)}>Cancelar</button><button disabled={busy} type="submit" className="primary">Guardar cambios</button></div></form></div>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);

