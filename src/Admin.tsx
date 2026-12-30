import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
const cats = ['Wish', 'Dream', 'Gratitude', 'Regret', 'Confession', 'Hope', 'Other']
const SIZE = 20

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null)
  const [rows, setRows] = useState<any[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(0)
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [who, setWho] = useState(''), [asc, setAsc] = useState(false)
  const [stats, setStats] = useState<[string, number][]>([])
  const [note, setNote] = useState('')
  const [tick, setTick] = useState(0)
  const admin = session?.user.app_metadata.role === 'admin'

  useEffect(() => {
    supabase?.auth.getSession().then(r => setSession(r.data.session))
    const s = supabase?.auth.onAuthStateChange((_, v) => setSession(v))
    return () => s?.data.subscription.unsubscribe()
  }, [])

  const query = () => {
    let r = supabase!.from('messages').select('*', { count: 'exact' }).order('created_at', { ascending: asc }).order('id')
    if (q) r = r.ilike('message', `%${q.replace(/[\\%_]/g, '\\$&')}%`)
    if (cat) r = r.eq('category', cat)
    if (who) r = r.eq('is_anonymous', who === 'anon')
    return r
  }
  useEffect(() => {
    if (!admin) return
    let stale = false
    query().range(page * SIZE, page * SIZE + SIZE - 1).then(r => { if (!stale) { setRows(r.data ?? []); setCount(r.count ?? 0); setNote(r.error?.message ?? '') } })
    return () => { stale = true }
  }, [admin, page, q, cat, who, asc, tick])
  useEffect(() => {
    if (!admin) return
    const head = () => supabase!.from('messages').select('*', { count: 'exact', head: true })
    Promise.all([head(), head().eq('is_anonymous', true), head().eq('is_anonymous', false), ...cats.map(c => head().eq('category', c))])
      .then(r => setStats(['Total', 'Anonymous', 'Named', ...cats].map((k, i) => [k, r[i].count ?? 0])))
  }, [admin, tick])

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const { error } = await supabase!.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
    setNote(error?.message ?? '')
  }
  async function remove(id: string) {
    if (!confirm('Delete this message permanently?')) return
    const { error } = await supabase!.from('messages').delete().eq('id', id)
    if (error) setNote(error.message); else setTick(t => t + 1)
  }
  async function exportCsv() {
    const all: any[] = []
    for (let i = 0; ; i += 1000) {
      const { data, error } = await query().range(i, i + 999)
      if (error) return setNote(error.message)
      all.push(...data); if (data.length < 1000) break
    }
    const keys = ['created_at', 'category', 'display_name', 'location', 'message']
    const cell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"` }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + [keys.join(','), ...all.map(r => keys.map(k => cell(r[k])).join(','))].join('\n')], { type: 'text/csv' }))
    a.download = 'fanush.csv'; a.click(); URL.revokeObjectURL(a.href)
  }
  const filter = (set: (v: string) => void) => (e: { target: { value: string } }) => { set(e.target.value); setPage(0) }

  if (!supabase) return <div className="admin">Add the Supabase settings first.</div>
  if (!session) return <form className="admin" onSubmit={login}><h2>Administrator sign in</h2><input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required /><button>Sign in</button><p>{note}</p></form>
  if (!admin) return <div className="admin"><p>This account is not an administrator.</p><button onClick={() => supabase!.auth.signOut()}>Sign out</button></div>
  return <div className="admin">
    <h2>Messages</h2>
    <p>{stats.map(([k, v]) => `${k}: ${v}`).join(', ')}</p>
    <input placeholder="Search messages" value={q} onChange={filter(setQ)} />
    <select aria-label="Category" value={cat} onChange={filter(setCat)}><option value="">All categories</option>{cats.map(c => <option key={c}>{c}</option>)}</select>
    <select aria-label="Identity" value={who} onChange={filter(setWho)}><option value="">Everyone</option><option value="anon">Anonymous</option><option value="named">Named</option></select>
    <button onClick={() => { setAsc(!asc); setPage(0) }}>{asc ? 'Oldest first' : 'Newest first'}</button>
    <button onClick={exportCsv}>Export CSV</button>
    <button onClick={() => supabase!.auth.signOut()}>Sign out</button>
    <p role="alert">{note}</p>
    {rows.map(r => <article key={r.id}>
      <p>{r.message}</p>
      <small>{r.category}, {r.is_anonymous ? 'Anonymous' : r.display_name || 'Name not given'}{r.location && `, ${r.location}`}, {new Date(r.created_at).toLocaleString()}</small>
      <button onClick={() => remove(r.id)}>Delete</button>
    </article>)}
    <button disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
    <button disabled={(page + 1) * SIZE >= count} onClick={() => setPage(page + 1)}>Next</button>
  </div>
}
