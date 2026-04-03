import React, { useState, useEffect } from 'react'
import { supabase } from './supabase.js'
import Auth from './components/Auth.jsx'
import TodoApp from './components/TodoApp.jsx'

export default function App() {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)' }}>
      <div style={{ width:36, height:36, border:'3px solid #EDE8D5', borderTopColor:'#F9D94E', borderRadius:'50%', animation:'spin .7s linear infinite' }} />
    </div>
  )

  if (!user) return <Auth />
  return <TodoApp user={user} />
}
