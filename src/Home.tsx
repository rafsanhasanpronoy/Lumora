import { useEffect, useState } from 'react'
import './home.css'
import { MIDNIGHT, type T } from './extras'
import { Fanush } from './Scene'

export default function Home({ onRelease, t, online }: { onRelease: () => void; t: T; online: number }) {
  const [now, setNow] = useState(Date.now())
  const [privacy, setPrivacy] = useState(false)
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  const left = Math.floor((MIDNIGHT - now) / 1000)
  const two = (n: number) => String(n).padStart(2, '0')

  return <section className="home">
    <div className="home-sky" aria-hidden="true">
      <div className="moon" />
      <div className="distant-ridge" />
      <div className="middle-ridge" />
      <div className="foreground-ridge" />
      <div className="waterline" />
      <div className="home-lantern lantern-one"><Fanush style={0} /></div>
      <div className="home-lantern lantern-two"><Fanush style={5} /></div>
      <div className="home-lantern lantern-three"><Fanush style={2} /></div>
      <div className="home-lantern lantern-four"><Fanush style={8} /></div>
    </div>

    <header className="home-header">
      <a className="brand" href="/" aria-label="LUMORA home"><img className="logo" src="/logo.png" alt="LUMORA" /></a>
      <nav aria-label="Main navigation">
        <button className="nav-link" onClick={() => setPrivacy(!privacy)} aria-expanded={privacy}>{t('Our promise', 'আমাদের অঙ্গীকার')}</button>
        <button className="nav-cta" onClick={onRelease}>{t('Release a Fanush', 'ফানুস ওড়ান')} <span aria-hidden>↗</span></button>
      </nav>
    </header>

    <main className="home-content">
      <div className="eyebrow"><span /> {t('A NEW YEAR. A NEW SKY.', 'নতুন বছর। নতুন আকাশ।')}</div>
      <h1>{t('Leave it', 'ফেলে আসুন')}<br />{t('behind.', 'পেছনে।')}<br /><em>{t('Let it fly.', 'উড়তে দিন।')}</em></h1>
      <p className="home-copy">{t('A wish you never said. A memory you still carry. A hope for what comes next. Give your words a little light, and send them into the night.', 'না বলা কোনো ইচ্ছে, বয়ে চলা কোনো স্মৃতি, কিংবা আগামীর জন্য একটুখানি আশা। আপনার কথায় আলো জ্বালিয়ে রাতের আকাশে ছেড়ে দিন।')}</p>
      <button className="cta" onClick={onRelease}><span className="cta-icon" aria-hidden>✦</span>{t('Send your words into the sky', 'আপনার কথাগুলো আকাশে পাঠান')}<span className="cta-arrow" aria-hidden>↗</span></button>
      <div className="privacy-note"><span className="lock" aria-hidden>⌑</span>{privacy ? t('Your message stays private. Only the LUMORA administrator can read it.', 'আপনার বার্তা ব্যক্তিগত থাকবে। শুধু LUMORA অ্যাডমিন এটি পড়তে পারবেন।') : t('Your words are private. The light is shared.', 'আপনার কথা ব্যক্তিগত। আলো সবার জন্য।')}</div>
    </main>

    <div className="sky-caption" aria-hidden="true"><span>01 / 01</span><i /> <span>{t('A SKY FULL OF UNSAID THINGS', 'না বলা কথায় ভরা এক আকাশ')}</span></div>
    <footer className="home-footer">
      <span className="footer-manifesto">{t('Some words are meant to fly.', 'কিছু কথা উড়ে যাওয়ার জন্যই।')}</span>
      <span className="countdown"><span className="countdown-dot" />{left > 0 ? `${two(Math.floor(left / 3600))}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)} ${t('UNTIL THE NEW YEAR', 'নতুন বছর আসতে বাকি')}` : t('WELCOME TO 2027', 'স্বাগতম ২০২৭')}</span>
      <span className="online-count"><span />{online.toLocaleString()} {t('HERE NOW', 'জন অনলাইনে')}</span>
    </footer>
  </section>
}
