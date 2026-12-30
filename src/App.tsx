import { useEffect, useRef, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import Home from './Home'
import { Celebration, crackle, saveCard, setSound, type T } from './extras'
import Sky, { COLORS, SHAPES, Fanush, Release } from './Scene'

type Lantern = { id: string; style: number; seed: number; created_at: string }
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
  const [starter, setStarter] = useState(-1)
  const prompts = [
    ['Something I am ready to leave behind…', 'যা পেছনে ফেলে যেতে চাই…'],
    ['A hope I am carrying into 2027…', '২০২৭-এ যে আশাটি সঙ্গে নিতে চাই…'],
    ['Someone I am grateful for…', 'যার প্রতি আমি কৃতজ্ঞ…'],
    ['A promise I want to make to myself…', 'নিজেকে যে প্রতিশ্রুতি দিতে চাই…'],
  ] as const

  async function load() {
    if (!supabase) return
    const { data, count } = await supabase.from('lanterns').select('id,style,seed,created_at', { count: 'exact' }).order('created_at', { ascending: false }).limit(50)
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
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = setTimeout(() => setStage('sky'), reduced ? 900 : 12500)
    return () => clearTimeout(t)
  }, [stage])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!msg.trim()) return setNote(t('Write a message first.', 'আগে কিছু লিখুন.'))
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if (named && !String(f.name ?? '').trim()) return setNote(t('Add your name or turn off the name option.', 'নাম লিখুন অথবা নাম যুক্ত করার অপশনটি বন্ধ করুন।'))
    if (!supabase) return setNote(t('The message service is not configured yet.', 'বার্তা পাঠানোর ব্যবস্থা এখনো প্রস্তুত নয়।'))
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
    await load(); setMsg(''); setStarter(-1); dialog.current?.close(); setSent(style); setStage('releasing'); crackle()
  }

  return <main lang={bn ? 'bn' : 'en'}>
    <Celebration />
    <div className="tools">
      <button onClick={() => setBn(!bn)}>{bn ? 'English' : 'বাংলা'}</button>
      <button type="button" className="ambience-toggle" aria-pressed={audio} aria-label={audio ? t('Turn ambient audio off', 'আবহের শব্দ বন্ধ করুন') : t('Turn ambient audio on', 'আবহের শব্দ চালু করুন')} title={t('Optional ambient night sounds', 'ঐচ্ছিক রাতের আবহের শব্দ')} onClick={async () => { const next = !audio; const started = await setSound(next); setAudio(next && started); if (next && !started) setNote(t('Your browser could not start audio. Check media volume and try again.', 'ব্রাউজারে শব্দ চালু করা যায়নি। মিডিয়া ভলিউম পরীক্ষা করে আবার চেষ্টা করুন।')) }}><span aria-hidden>{audio ? '♫' : '♪'}</span> {audio ? t('Ambience on', 'আবহ চালু') : t('Ambience off', 'আবহ বন্ধ')}</button>
    </div>
    {stage === 'sky' && <Sky lanterns={list} />}
    {stage === 'releasing' ? <><Release style={sent} /><button className="release-skip" onClick={() => setStage('sky')}>{t('Skip animation', 'অ্যানিমেশন এড়িয়ে যান')}</button></> : stage === 'home' ? <Home t={t} online={online} onRelease={() => { setNote(''); dialog.current?.showModal() }} /> : <section className="hero">
      
      <p className="count-big">{total.toLocaleString(bn ? 'bn-BD' : 'en')} {t(total === 1 ? 'Fanush released' : 'Fanushes released', 'টি ফানুস উড়েছে')}</p>
      <p>{t('Your words are now part of the sky.', 'আপনার কথা এখন আকাশের অংশ।')}</p>
      <p className="online-count"><span />{online.toLocaleString(bn ? 'bn-BD' : 'en')} {t('here now', 'জন এখন অনলাইনে')}</p>
      <div className="actions post-release-actions">
        <button onClick={() => { setNote(''); dialog.current?.showModal() }}>{t('Release another', 'আরেকটি ওড়ান')}</button>
        <button className="ghost" onClick={() => saveCard(sent, t)}>{t('Save keepsake card', 'স্মৃতি কার্ড সেভ করুন')}</button>
        <button className="back-home" onClick={() => setStage('home')}>{t('Back to home', 'হোমে ফিরে যান')}</button>
      </div>
    </section>}
    <dialog ref={dialog}>
      <form ref={form} className="composer" onSubmit={submit}>
        <div className="composer-heading">
          <span className="composer-kicker">{t('A PRIVATE MOMENT', 'একান্ত কিছু মুহূর্ত')}</span>
          <h2>{t('Give your words a little light.', 'আপনার কথায় জ্বালান একটুখানি আলো।')}</h2>
          <p>{t('Write what you want to leave in the night. There is no perfect way to say it.', 'রাতের আকাশে যা রেখে যেতে চান, লিখে ফেলুন। বলার কোনো নির্দিষ্ট ধরন নেই।')}</p>
        </div>
        <div className="composer-preview"><Fanush style={style} className="preview" /><span>{t('Choose a lantern', 'আপনার ফানুস বেছে নিন')}</span></div>
        <div className="picks" role="group" aria-label="Colour">
          {COLORS.map((c, i) => <button type="button" key={c} className="dot" style={{ background: c }} aria-label={['Amber', 'Rose', 'Jade', 'Violet'][i]} aria-pressed={color === i} onClick={() => setColor(i)} />)}
        </div>
        <div className="picks" role="group" aria-label="Shape">
          {SHAPES.map((s, i) => <button type="button" key={s.name} className="chip" aria-pressed={shape === i} onClick={() => setShape(i)}>{t(s.name, ['ক্লাসিক', 'গোল', 'লম্বা'][i])}</button>)}
        </div>
                <div className="prompt-section">
          <span className="field-caption">{t('NEED A STARTING POINT?', 'কীভাবে শুরু করবেন ভাবছেন?')}</span>
          <div className="prompt-list">
            {prompts.map(([en, bn], i) => <button type="button" className="prompt-chip" key={en} aria-pressed={starter === i} onClick={() => setStarter(i)}>{t(en, bn)}</button>)}
          </div>
        </div>
        <label className="message-field">{t('Your message', 'আপনার বার্তা')}
          <textarea rows={5} maxLength={500} required value={msg} placeholder={starter < 0 ? t('Take your time. This message is only for you and the LUMORA administrator.', 'সময় নিয়ে লিখুন। এই বার্তাটি শুধু আপনি এবং LUMORA অ্যাডমিন দেখতে পারবেন।') : t(prompts[starter][0], prompts[starter][1])} onChange={e => setMsg(e.target.value)} />
        </label>
        <div className="message-meta"><span>{t('UP TO 500 CHARACTERS', 'সর্বোচ্চ ৫০০ অক্ষর')}</span><span className={msg.length > 450 ? 'near-limit' : ''}>{msg.length} / 500</span></div>
        <label>{t('Category', 'ধরন')}<select name="category">{['Wish', 'Dream', 'Gratitude', 'Regret', 'Confession', 'Hope', 'Other'].map(c => <option key={c} value={c}>{t(c, ({ Wish: 'ইচ্ছে', Dream: 'স্বপ্ন', Gratitude: 'কৃতজ্ঞতা', Regret: 'আক্ষেপ', Confession: 'স্বীকারোক্তি', Hope: 'আশা', Other: 'অন্যান্য' } as Record<string, string>)[c])}</option>)}</select></label>
                <label className="name-toggle"><input type="checkbox" checked={named} onChange={e => setNamed(e.target.checked)} /><span><strong>{t('Attach my name', 'আমার নাম যুক্ত করুন')}</strong><small>{t('Your name is visible only to the LUMORA administrator.', 'আপনার নাম শুধু LUMORA অ্যাডমিন দেখতে পারবেন।')}</small></span></label>
        {named && <label className="name-field">{t('Your name', 'আপনার নাম')}<input name="name" maxLength={60} required placeholder={t('How should the administrator identify you?', 'অ্যাডমিন আপনাকে কী নামে চিনবেন?')} /></label>}
        <input name="website" className="trap" tabIndex={-1} autoComplete="off" aria-hidden />
                <div className="privacy-assurance"><span aria-hidden>✦</span><p><strong>{t('Private by design.', 'গোপনীয়তাই অগ্রাধিকার।')}</strong> {t('Your message is never shown in the public sky. Only its lantern is shared.', 'আপনার বার্তা কখনো সবার আকাশে দেখানো হবে না। শুধু ফানুসটি সবার সঙ্গে ভাগ হবে।')}</p></div>
        {note && <p className="form-note" role="alert">{note}</p>}
        <div className="composer-actions">
          <button type="button" className="composer-cancel" onClick={() => dialog.current?.close()}>{t('Not now', 'এখন নয়')}</button>
          <button type="submit" className="composer-submit" disabled={busy || !msg.trim()}>{busy ? t('Preparing your lantern…', 'ফানুস প্রস্তুত হচ্ছে…') : t('Release into the sky', 'আকাশে ছেড়ে দিন')} <span aria-hidden>↗</span></button>
        </div>
      </form>
    </dialog>
  </main>
}