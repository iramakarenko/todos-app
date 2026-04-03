import React, { useState } from 'react'
import { supabase } from '../supabase.js'

const S = {
  wrap:  { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem', background:'var(--bg)' },
  card:  { background:'var(--surface)', border:'2px solid var(--black)', borderRadius:20, boxShadow:'5px 5px 0 var(--black)', padding:'2.5rem', maxWidth:420, width:'100%' },
  title: { fontFamily:'"Titan One", cursive', fontSize:44, lineHeight:1, marginBottom:8, color:'var(--black)' },
  sub:   { fontSize:14, color:'var(--gray)', marginBottom:28, lineHeight:1.6 },
  label: { fontSize:13, fontWeight:700, marginBottom:6, display:'block', color:'var(--black)' },
  input: { width:'100%', height:46, padding:'0 14px', border:'2px solid var(--border)', borderRadius:12, fontSize:14, color:'var(--black)', background:'#fff', outline:'none', marginBottom:14, transition:'border-color .15s', fontFamily:'inherit' },
  btnY:  { width:'100%', height:48, background:'var(--yellow)', border:'2px solid var(--black)', borderRadius:12, fontSize:15, fontWeight:700, boxShadow:'3px 3px 0 var(--black)', cursor:'pointer', marginBottom:10, transition:'transform .1s, box-shadow .1s' },
  btnP:  { width:'100%', height:48, background:'var(--pink-soft)', border:'2px solid var(--pink)', borderRadius:12, fontSize:15, fontWeight:700, color:'#b04880', cursor:'pointer' },
  err:   { fontSize:13, color:'#b94040', background:'#fdf0ef', padding:'10px 14px', borderRadius:10, marginBottom:14 },
  ok:    { fontSize:13, color:'#2d7a4f', background:'#edf8f3', padding:'10px 14px', borderRadius:10, marginBottom:14 },
  link:  { fontSize:13, color:'var(--gray)', textAlign:'center', marginTop:16, cursor:'pointer', textDecoration:'underline', display:'block' },
}

export default function Auth() {
  const [mode,     setMode]     = useState('login')
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')
  const [success,  setSuccess]  = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true); setError(''); setSuccess('')
    try {
      if (mode === 'register') {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        setSuccess('Bestätigungs-Email wurde gesendet!')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch(e) { setError(e.message) }
    setLoading(false)
  }

  return (
    <div style={S.wrap}>
      <div style={S.card}>
        <div style={S.title}>Todos ⚡️</div>
        <div style={S.sub}>{mode === 'login' ? 'Willkommen zurück!' : 'Erstelle deinen Account.'}</div>
        {error   && <div style={S.err}>{error}</div>}
        {success && <div style={S.ok}>{success}</div>}
        <form onSubmit={handleSubmit}>
          <label style={S.label}>Email</label>
          <input style={S.input} type="email" value={email} onChange={e=>setEmail(e.target.value)}
            placeholder="deine@email.com" required
            onFocus={e=>e.target.style.borderColor='var(--blue)'}
            onBlur={e=>e.target.style.borderColor='var(--border)'} />
          <label style={S.label}>Passwort</label>
          <input style={S.input} type="password" value={password} onChange={e=>setPassword(e.target.value)}
            placeholder="••••••••" required
            onFocus={e=>e.target.style.borderColor='var(--blue)'}
            onBlur={e=>e.target.style.borderColor='var(--border)'} />
          <button style={S.btnY} type="submit" disabled={loading}
            onMouseEnter={e=>{e.currentTarget.style.transform='translate(-1px,-1px)';e.currentTarget.style.boxShadow='4px 4px 0 var(--black)'}}
            onMouseLeave={e=>{e.currentTarget.style.transform='';e.currentTarget.style.boxShadow='3px 3px 0 var(--black)'}}>
            {loading ? '...' : mode === 'login' ? 'Einloggen →' : 'Account erstellen →'}
          </button>
          {mode === 'register' && (
            <button type="button" style={S.btnP} onClick={()=>{setMode('login');setError('');setSuccess('')}}>
              Zurück zum Login
            </button>
          )}
        </form>
        {mode === 'login' && (
          <span style={S.link} onClick={()=>{setMode('register');setError('');setSuccess('')}}>
            Noch kein Account? Registrieren
          </span>
        )}
      </div>
    </div>
  )
}
