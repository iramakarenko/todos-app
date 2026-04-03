import React, { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase.js'

// ── Palette ────────────────────────────────────────────────────────────────
const YELLOW      = '#F8EC7A'
const YELLOW_DARK = '#c8bc50'
const BLUE        = '#4975C3'
const BLUE_SOFT   = '#EBF0FA'
const GREEN       = '#489C7D'
const GREEN_SOFT  = '#E8F5F0'
const PINK        = '#FAA0D1'
const PINK_SOFT   = '#FEF0F8'
const BLACK       = '#1E1C18'
const GRAY        = '#9B9585'
const BORDER      = '#E8E4D8'
const BG          = '#FDFAF0'

// Projects rotate through these four colors
const PROJ_COLORS = [BLUE, GREEN, PINK, YELLOW, '#8B6FD4', '#F4896B']
const PRIO_OPTS   = ['Hoch', 'Mittel', 'Niedrig']
const PRIO_STYLE  = {
  Hoch:     { color: '#a0305a', bg: PINK_SOFT },
  Mittel:   { color: '#7a6800', bg: '#FFF8CC' },
  Niedrig:  { color: '#2d6e58', bg: GREEN_SOFT },
}

const css = {
  input:  { width:'100%', height:42, padding:'0 12px', border:`2px solid ${BORDER}`, borderRadius:10, fontSize:14, color:BLACK, background:'#fff', outline:'none', transition:'border-color .15s', fontFamily:'inherit' },
  select: { height:38, padding:'0 10px', border:`2px solid ${BORDER}`, borderRadius:10, fontSize:13, color:BLACK, background:'#fff', outline:'none', fontFamily:'inherit' },
  card:   { background:'#fff', border:`2px solid ${BLACK}`, borderRadius:14, boxShadow:`3px 3px 0 ${BLACK}`, padding:'13px 15px', transition:'transform .12s, box-shadow .12s' },
}

function Badge({ prio }) {
  const st = PRIO_STYLE[prio] || {}
  return (
    <span style={{ display:'inline-flex', alignItems:'center', padding:'2px 9px', borderRadius:99, fontSize:10, fontWeight:700, border:'1.5px solid rgba(0,0,0,0.1)', color:st.color, background:st.bg }}>
      {prio}
    </span>
  )
}

function Spinner({ small }) {
  const s = small ? 16 : 32
  return <div style={{ width:s, height:s, border:`${small?2:3}px solid ${BORDER}`, borderTopColor:BLUE, borderRadius:'50%', animation:'spin .7s linear infinite', flexShrink:0 }} />
}

export default function TodoApp({ user }) {
  const [tasks,       setTasks]       = useState([])
  const [projects,    setProjects]    = useState([])
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState('')
  const [filter,      setFilter]      = useState('all')
  const [filterProj,  setFilterProj]  = useState('')
  const [search,      setSearch]      = useState('')
  const [showAdd,     setShowAdd]     = useState(false)
  const [saving,      setSaving]      = useState(false)
  const [showProjMgr, setShowProjMgr] = useState(false)
  const [newProjName, setNewProjName] = useState('')
  const [f, setF] = useState({ title:'', project:'', priority:'', deadline:'' })
  const upd = k => e => setF(p => ({...p, [k]: e.target.value}))

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: todos }, { data: projs }] = await Promise.all([
      supabase.from('todos').select('*').eq('user_id', user.id).order('created_at', { ascending:false }),
      supabase.from('projects').select('*').eq('user_id', user.id).order('created_at'),
    ])
    setTasks(todos || [])
    setProjects(projs || [])
    setLoading(false)
  }, [user.id])

  useEffect(() => { load() }, [load])

  async function addTask(e) {
    e.preventDefault()
    if (!f.title.trim() || saving) return
    setSaving(true)
    const { data, error } = await supabase.from('todos').insert({
      user_id: user.id, title: f.title.trim(),
      project: f.project || null, priority: f.priority || null,
      deadline: f.deadline || null, done: false,
    }).select().single()
    if (!error) { setTasks(p => [data, ...p]); setF({ title:'', project:'', priority:'', deadline:'' }); setShowAdd(false) }
    else setError(error.message)
    setSaving(false)
  }

  async function toggleDone(id, done) {
    setTasks(p => p.map(t => t.id===id ? {...t, done:!done} : t))
    await supabase.from('todos').update({ done: !done }).eq('id', id)
  }

  async function deleteTask(id) {
    setTasks(p => p.filter(t => t.id!==id))
    await supabase.from('todos').delete().eq('id', id)
  }

  async function addProject() {
    const name = newProjName.trim()
    if (!name || projects.find(p=>p.name===name)) return
    const color = PROJ_COLORS[projects.length % PROJ_COLORS.length]
    const { data, error } = await supabase.from('projects').insert({ user_id:user.id, name, color }).select().single()
    if (!error) { setProjects(p => [...p, data]); setNewProjName('') }
  }

  async function deleteProject(id) {
    setProjects(p => p.filter(x=>x.id!==id))
    await supabase.from('projects').delete().eq('id', id)
  }

  async function logout() { await supabase.auth.signOut() }

  const projColor = name => projects.find(p=>p.name===name)?.color || BORDER
  const isOverdue = t => !t.done && t.deadline && t.deadline < new Date().toISOString().split('T')[0]

  const filtered = tasks.filter(t => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false
    if (filterProj && t.project !== filterProj) return false
    if (filter==='done')    return t.done
    if (filter==='open')    return !t.done
    if (filter==='high')    return t.priority==='Hoch'
    if (filter==='today')   return t.deadline===new Date().toISOString().split('T')[0]
    if (filter==='overdue') return isOverdue(t)
    return true
  })

  const grouped = {}
  filtered.forEach(t => {
    const g = t.project || '—'
    if (!grouped[g]) grouped[g] = []
    grouped[g].push(t)
  })

  const openCount = tasks.filter(t=>!t.done).length
  const doneCount = tasks.filter(t=>t.done).length
  const pct = tasks.length ? Math.round(doneCount/tasks.length*100) : 0

  const FILTERS = [['all','Alle'],['open','Offen'],['done','Erledigt'],['high','🔥 Hoch'],['today','Heute'],['overdue','Überfällig']]

  return (
    <div style={{ minHeight:'100vh', background:BG }}>
      <div style={{ maxWidth:560, margin:'0 auto', padding:'2rem 1.25rem 4rem' }}>

        {/* Header */}
        <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:6 }}>
          <div style={{ fontFamily:'"Titan One", cursive', fontSize:48, lineHeight:1, color:BLACK }}>Todos ⚡️</div>
          <div style={{ display:'flex', gap:6, paddingTop:10 }}>
            <button onClick={()=>setShowProjMgr(true)} style={{
              background:BLUE_SOFT, border:`1.5px solid ${BLUE}`, borderRadius:99,
              padding:'4px 14px', fontSize:12, fontWeight:700, color:BLUE,
            }}>Projekte</button>
            <button onClick={logout} style={{
              background:'none', border:`1.5px solid ${BORDER}`, borderRadius:99,
              padding:'4px 12px', fontSize:12, color:GRAY,
            }}>↩</button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
          <span style={{ fontSize:13, color:GRAY }}>{openCount} offen · {doneCount} erledigt</span>
          <div style={{ flex:1, height:4, background:BORDER, borderRadius:99, overflow:'hidden', maxWidth:100 }}>
            <div style={{ height:'100%', width:pct+'%', background:GREEN, borderRadius:99, transition:'width .4s' }} />
          </div>
          <span style={{ fontSize:11, color:GREEN, fontWeight:700 }}>{pct}%</span>
        </div>

        {/* Search + project filter */}
        <div style={{ display:'flex', gap:8, marginBottom:10 }}>
          <div style={{ position:'relative', flex:1 }}>
            <span style={{ position:'absolute', left:11, top:'50%', transform:'translateY(-50%)', color:GRAY, fontSize:14 }}>⌕</span>
            <input style={{...css.input, paddingLeft:30, height:38}} placeholder="Suchen..."
              value={search} onChange={e=>setSearch(e.target.value)}
              onFocus={e=>e.target.style.borderColor=BLUE}
              onBlur={e=>e.target.style.borderColor=BORDER} />
          </div>
          {projects.length > 0 && (
            <select style={css.select} value={filterProj} onChange={e=>setFilterProj(e.target.value)}>
              <option value="">Alle Projekte</option>
              {projects.map(p=><option key={p.id}>{p.name}</option>)}
            </select>
          )}
        </div>

        {/* Status filters */}
        <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:16 }}>
          {FILTERS.map(([v,l]) => (
            <button key={v} onClick={()=>setFilter(v)} style={{
              padding:'4px 12px', borderRadius:99, fontSize:12, fontWeight:700,
              border:`2px solid ${filter===v ? BLACK : BORDER}`,
              background: filter===v ? YELLOW : 'transparent',
              color: filter===v ? BLACK : GRAY,
              boxShadow: filter===v ? `2px 2px 0 ${BLACK}` : 'none',
            }}>{l}</button>
          ))}
        </div>

        {/* Add button */}
        <button onClick={()=>setShowAdd(s=>!s)} style={{
          width:'100%', height:46, background:YELLOW, border:`2px solid ${BLACK}`,
          borderRadius:12, fontSize:14, fontWeight:700, boxShadow:`3px 3px 0 ${BLACK}`,
          marginBottom: showAdd ? 12 : 20, transition:'transform .1s, box-shadow .1s', color:BLACK,
        }}
          onMouseEnter={e=>{e.currentTarget.style.transform='translate(-1px,-1px)';e.currentTarget.style.boxShadow=`4px 4px 0 ${BLACK}`}}
          onMouseLeave={e=>{e.currentTarget.style.transform='';e.currentTarget.style.boxShadow=`3px 3px 0 ${BLACK}`}}>
          {showAdd ? '✕ Abbrechen' : '+ Neue Aufgabe'}
        </button>

        {/* Add form */}
        {showAdd && (
          <form onSubmit={addTask} style={{...css.card, marginBottom:20, animation:'fadeIn .15s ease'}}>
            <input style={{...css.input, marginBottom:10}} autoFocus
              placeholder="Aufgabe beschreiben..." value={f.title} onChange={upd('title')}
              onFocus={e=>e.target.style.borderColor=BLUE}
              onBlur={e=>e.target.style.borderColor=BORDER} />
            <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:10 }}>
              <select style={css.select} value={f.project} onChange={upd('project')}>
                <option value="">Projekt...</option>
                {projects.map(p=><option key={p.id}>{p.name}</option>)}
              </select>
              <select style={css.select} value={f.priority} onChange={upd('priority')}>
                <option value="">Priorität...</option>
                {PRIO_OPTS.map(p=><option key={p}>{p}</option>)}
              </select>
              <input type="date" style={{...css.select, padding:'0 8px'}} value={f.deadline} onChange={upd('deadline')} />
            </div>
            <button type="submit" disabled={saving} style={{
              width:'100%', height:40, background:BLACK, color:'#fff',
              border:'none', borderRadius:10, fontSize:14, fontWeight:700, opacity:saving?.6:1,
            }}>{saving ? 'Speichern...' : 'Hinzufügen'}</button>
          </form>
        )}

        {error && <div style={{ fontSize:13, color:'#b94040', background:'#fdf0ef', padding:'10px 14px', borderRadius:10, marginBottom:12 }}>{error}</div>}

        {/* Task list */}
        {loading
          ? <div style={{ display:'flex', justifyContent:'center', padding:'3rem' }}><Spinner /></div>
          : Object.keys(grouped).length === 0
            ? <div style={{ color:GRAY, fontSize:14, textAlign:'center', padding:'3rem 0' }}>Nichts gefunden.</div>
            : Object.entries(grouped).map(([proj, items]) => (
              <div key={proj} style={{ marginBottom:22 }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                  {proj !== '—' && (
                    <div style={{ width:10, height:10, borderRadius:'50%', background:projColor(proj), border:`1.5px solid ${BLACK}`, flexShrink:0 }} />
                  )}
                  <span style={{ fontSize:11, fontWeight:800, letterSpacing:'0.08em', textTransform:'uppercase', color:GRAY }}>{proj}</span>
                  <span style={{ fontSize:11, color:BORDER, fontWeight:600 }}>({items.length})</span>
                </div>

                {items.map(t => (
                  <div key={t.id} style={{
                    ...css.card, marginBottom:6, display:'flex', alignItems:'flex-start', gap:11,
                    opacity: t.done ? 0.42 : 1,
                    borderLeft: t.project ? `4px solid ${projColor(t.project)}` : `2px solid ${BLACK}`,
                    animation:'fadeIn .15s ease',
                  }}
                    onMouseEnter={e=>{ if(!t.done){e.currentTarget.style.transform='translate(-1px,-1px)';e.currentTarget.style.boxShadow=`4px 4px 0 ${BLACK}`}}}
                    onMouseLeave={e=>{e.currentTarget.style.transform='';e.currentTarget.style.boxShadow=`3px 3px 0 ${BLACK}`}}>

                    <div onClick={()=>toggleDone(t.id, t.done)} style={{
                      width:22, height:22, borderRadius:'50%', flexShrink:0, marginTop:1,
                      border: t.done ? `2px solid ${YELLOW_DARK}` : `2px solid ${BORDER}`,
                      background: t.done ? YELLOW : '#fff',
                      cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
                      transition:'all .15s',
                    }}>
                      {t.done && <span style={{ fontSize:10, fontWeight:900 }}>✓</span>}
                    </div>

                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{
                        fontSize:14, fontWeight:600, lineHeight:1.4, marginBottom:5,
                        textDecoration: t.done ? 'line-through' : 'none',
                        color: t.done ? GRAY : BLACK,
                      }}>{t.title}</div>
                      <div style={{ display:'flex', gap:5, flexWrap:'wrap', alignItems:'center' }}>
                        {t.priority && <Badge prio={t.priority} />}
                        {t.deadline && (
                          <span style={{ fontSize:11, fontWeight:600, color: isOverdue(t) ? '#b94040' : GRAY }}>
                            {isOverdue(t) ? '⚠ ' : '📅 '}
                            {t.deadline.split('-').reverse().join('.')}
                          </span>
                        )}
                      </div>
                    </div>

                    <button onClick={()=>deleteTask(t.id)} style={{ background:'none', border:'none', color:BORDER, fontSize:16, padding:'0 2px', cursor:'pointer', transition:'color .15s' }}
                      onMouseEnter={e=>e.target.style.color=GRAY}
                      onMouseLeave={e=>e.target.style.color=BORDER}>✕</button>
                  </div>
                ))}
              </div>
            ))
        }
      </div>

      {/* Project manager modal */}
      {showProjMgr && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:100, padding:'1rem' }}
          onClick={e=>{ if(e.target===e.currentTarget) setShowProjMgr(false) }}>
          <div style={{ background:BG, border:`2px solid ${BLACK}`, borderRadius:20, boxShadow:`5px 5px 0 ${BLACK}`, padding:'1.75rem', width:'100%', maxWidth:360 }}>
            <div style={{ fontFamily:'"Titan One", cursive', fontSize:34, color:BLACK, marginBottom:16 }}>Projekte</div>
            <div style={{ marginBottom:14 }}>
              {projects.length === 0
                ? <div style={{ color:GRAY, fontSize:13, marginBottom:12 }}>Noch keine Projekte.</div>
                : projects.map(p => (
                  <div key={p.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 0', borderBottom:`1px solid ${BORDER}` }}>
                    <div style={{ width:12, height:12, borderRadius:'50%', background:p.color, border:`1.5px solid ${BLACK}`, flexShrink:0 }} />
                    <span style={{ flex:1, fontSize:14, fontWeight:600, color:BLACK }}>{p.name}</span>
                    <button onClick={()=>deleteProject(p.id)} style={{ background:'none', border:'none', color:GRAY, fontSize:15, cursor:'pointer' }}>✕</button>
                  </div>
                ))
              }
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <input style={{...css.input, flex:1, height:40}}
                placeholder="Neues Projekt..." value={newProjName}
                onChange={e=>setNewProjName(e.target.value)}
                onKeyDown={e=>{ if(e.key==='Enter') addProject() }}
                onFocus={e=>e.target.style.borderColor=BLUE}
                onBlur={e=>e.target.style.borderColor=BORDER} />
              <button onClick={addProject} style={{ width:40, height:40, background:YELLOW, border:`2px solid ${BLACK}`, borderRadius:10, fontSize:20, fontWeight:700, flexShrink:0, boxShadow:`2px 2px 0 ${BLACK}`, color:BLACK }}>+</button>
            </div>
            <button onClick={()=>setShowProjMgr(false)} style={{ marginTop:12, width:'100%', height:42, background:BLACK, color:'#fff', border:'none', borderRadius:10, fontSize:14, fontWeight:700, cursor:'pointer' }}>Fertig</button>
          </div>
        </div>
      )}
    </div>
  )
}
