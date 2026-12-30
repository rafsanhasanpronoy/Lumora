import { useEffect, useRef, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import Home from './Home'
import { Celebration, crackle, saveCard, setSound, useHold, type T } from './extras'
import Sky, { COLORS, SHAPES, Fanush, Release } from './Scene'

type Lantern = { id: string; style: number }
const errors: Record<string, string> = {
  rate_limited: 'Too many lanterns just now. Wait a few minutes and try again.',
  duplicate: 'You already released these words.',
}

export default function App() {
  const [color, setColor] = useState(0)
  const [shape, setShape] = useState(0)
  const [msg, setMsg] = useState('')
  const [named, setNamed] = useState(false)
  const [stage, setStage] = useState<'home' | 'releasing' | 'sky'>('home')
  const [list, setList] = useState<Lantern[]>([])
  const [total, setTotal] = useState(0)
  const [online, setOnline] = useState(0)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const style = shape * 4 + color
  const [sent, setSent] = useState(0)
  const [bn, setBn] = useState(false)
  const [audio, setAudio] = useState(false)
  const t: T = (en, b) => (bn ? b : en)
  const form = useRef<HTMLFormElement>(null)
  const hold = useHold(() => form.current?.requestSubmit())

  async function load() {
    if (!supabase) return
    const { data, count } = await supabase.from('lanterns').select('id,style', { count: 'exact' }).order('created_at', { ascending: false }).limit(50)
    if (data) { setList(data); setTotal(count ?? data.length) }
  }
  // Public Presence channel: only a short-lived session key and online flag are shared.
  useEffect(() => {
    if (!supabase) return
    let sessionKey = ''
    try {
      const storageKey = 'lumora_presence_session'
      sessionKey = sessionStorage.getItem(storageKey) || ''
      if (!sessionKey) {
        sessionKey = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `session-${Date.now()}-${Math.random().toString(36).slice(2)}`
        sessionStorage.setItem(storageKey, sessionKey)
      }
    } catch {
      sessionKey = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `session-${Date.now()}-${Math.random().toString(36).slice(2)}`
    }
    const visitors = supabase.channel('lumora:visitors', { config: { presence: { key: sessionKey } } })
    const updateCount = () => setOnline(Object.keys(visitors.presenceState()).length)
    visitors
      .on('presence', { event: 'sync' }, updateCount)
      .on('presence', { event: 'join' }, updateCount)
      .on('presence', { event: 'leave' }, updateCount)
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') {
          await visitors.track({ online: true })
          updateCount()
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setOnline(0)
        }
      })
    return () => {
      void visitors.untrack()
      void supabase!.removeChannel(visitors)
    }
  }, [])
  useEffect(() => {
    if (!supabase) return
    const sky = supabase.channel('sky', { config: { private: true } })
      .on('broadcast', { event: 'release' }, () => load())
      .subscribe(s => { if (s === 'SUBSCRIBED') load() })
    return () => { supabase!.removeChannel(sky) }
  }, [])
  useEffect(() => {
    if (stage !== 'releasing') return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches\n    const t = setTimeout(() => setStage('sky'), reduced ? 900 : 5500)
    return () => clearTimeout(t)
  }, [stage])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!msg.trim()) return setNote('Write a message first.')
    if (!supabase) return setNote('Add your Supabase settings to .env first.')
    const f = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true); setNote('')
    const { error } = await supabase.functions.invoke('submit-message', {
      body: { message: msg, anonymous: !named, name: named ? f.name ?? '' : '', category: f.category, location: '', website: f.website, style },
    })
    setBusy(false)
    if (error) {
      const body = await (error as any).context?.json?.().catch(() => null)
      return setNote(body?.error === 'rate_limited' ? t(errors.rate_limited, 'অনেক বেশি ফানুস পাঠানো হয়েছে। কিছুক্ষণ পরে চেষ্টা করুন।')
        : body?.error === 'duplicate' ? t(errors.duplicate, 'এই কথাগুলো আপনি আগেই উড়িয়েছেন।')
        : t('Your Fanush could not be sent. Please try again.', 'ফানুসটি পাঠানো যায়নি। আবার চেষ্টা করুন।'))
    }
    await load(); setMsg(''); dialog.current?.close(); setSent(style); setStage('releasing'); crackle()
  }

  return <main lang={bn ? 'bn' : 'en'}>
    <Celebration />
    <div className="tools">
      <button onClick={() => setBn(!bn)}>{bn ? 'English' : 'বাংলা'}</button>
      <button aria-pressed={audio} onClick={() => { setSound(!audio); setAudio(!audio) }}>{audio ? t('Sound on', 'শব্দ চালু') : t('Sound off', 'শব্দ বন্ধ')}</button>
    </div>
    {stage === 'sky' && <Sky styles={list.map(l => l.style)} />}
    {stage === 'releasing' ? <Release style={sent} /> : stage === 'home' ? <Home t={t} online={online} onRelease={() => { setNote(''); dialog.current?.showModal() }} /> : <section className="hero">
      
      <p className="count-big">{total.toLocaleString(bn ? 'bn-BD' : 'en')} {t(total === 1 ? 'Fanush released' : 'Fanushes released', 'টি ফানুস উড়েছে')}</p>
      <p>{t('Your words are now part of the sky.', 'আপনার কথা এখন আকাশের অংশ।')}</p>
      <p className="online-count"><span />{online.toLocaleString(bn ? 'bn-BD' : 'en')} {t('here now', 'জন এখন অনলাইনে')}</p>
      <div className="actions">
      <button onClick={() => { setNote(''); dialog.current?.showModal() }}>{t('Release another', 'আরেকটি ওড়ান')}</button>
      <button className="ghost" onClick={() => saveCard(sent, t)}>{t('Save keepsake card', 'স্মৃতি কার্ড সেভ করুন')}</button>
      </div>
    </section>}
    <dialog ref={dialog}>
      <form ref={form} onSubmit={submit}>
        <h2>{t('Make your Fanush', 'আপনার ফানুস বানান')}</h2>
        <div style={{ filter: `brightness(${1 + hold.heat * .6}) drop-shadow(0 0 ${hold.heat * 30}px #ffb45b)` }}><Fanush style={style} className="preview" /></div>
        <div className="picks" role="group" aria-label="Colour">
          {COLORS.map((c, i) => <button type="button" key={c} className="dot" style={{ background: c }} aria-label={['Amber', 'Rose', 'Jade', 'Violet'][i]} aria-pressed={color === i} onClick={() => setColor(i)} />)}
        </div>
        <div className="picks" role="group" aria-label="Shape">
          {SHAPES.map((s, i) => <button type="button" key={s.name} className="chip" aria-pressed={shape === i} onClick={() => setShape(i)}>{t(s.name, ['ক্লাসিক', 'গোল', 'লম্বা'][i])}</button>)}
        </div>
        <label>{t('Your message', 'আপনার বার্তা')}<textarea rows={4} maxLength={500} required value={msg} onChange={e => setMsg(e.target.value)} /></label>
        <small>{msg.length}/500</small>
        <label>{t('Category', 'ধরন')}<select name="category">{['Wish', 'Dream', 'Gratitude', 'Regret', 'Confession', 'Hope', 'Other'].map(c => <option key={c} value={c}>{t(c, ({ Wish: 'ইচ্ছে', Dream: 'স্বপ্ন', Gratitude: 'কৃতজ্ঞতা', Regret: 'আক্ষেপ', Confession: 'স্বীকারোক্তি', Hope: 'আশা', Other: 'অন্যান্য' } as Record<string, string>)[c])}</option>)}</select></label>
        <label className="row"><input type="checkbox" checked={named} onChange={e => setNamed(e.target.checked)} />{t('Share my name with the administrator', 'অ্যাডমিনকে আমার নাম জানান')}</label>
        {named && <label>{t('Name', 'নাম')}<input name="name" maxLength={60} /></label>}
        <input name="website" className="trap" tabIndex={-1} autoComplete="off" aria-hidden />
        <p className="soft">{t('Only the administrator can read your message.', 'শুধু অ্যাডমিন আপনার বার্তা পড়তে পারবেন।')}</p>
        {note && <p role="alert">{note}</p>}
        <button type="button" className="hold" disabled={busy} {...hold.events}>{busy ? t('Releasing…', 'উড়ছে…') : hold.heat === 1 ? t('Let go!', 'ছেড়ে দিন!') : t('Press and hold, then let go', 'চেপে ধরে রাখুন, তারপর ছাড়ুন')}</button>
        <button type="button" className="chip" onClick={() => dialog.current?.close()}>{t('Close', 'বন্ধ করুন')}</button>
      </form>
    </dialog>
  </main>
}