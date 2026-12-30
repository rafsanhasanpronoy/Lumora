import { useEffect, useState } from 'react'
import './home.css'
import { MIDNIGHT, type T } from './extras'

export default function Home({ onRelease, t }: { onRelease: () => void; t: T }) {
  const [now, setNow] = useState(Date.now())
  const [privacy, setPrivacy] = useState(false)
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  const left = Math.floor((MIDNIGHT - now) / 1000)
  const two = (n: number) => String(n).padStart(2, '0')

  return <section className="home">
    <header>
      <img className="logo" src="/logo.png" alt="LUMORA" />
      <nav>
        <button onClick={onRelease}>{t('Release', 'ওড়ান')}</button>
        <button onClick={() => setPrivacy(!privacy)} aria-expanded={privacy}>{t('Privacy', 'গোপনীয়তা')}</button>
      </nav>
    </header>
    <div className="intro">
      <h1>{t('Happy New', 'শুভ')}<br />{t('Year 2027', 'নববর্ষ ২০২৭')}</h1>
      <p>{t('Be grateful for what stayed, gentle with what left, and hopeful for what comes next. Write it down and let it rise.', 'যা রয়ে গেছে তার জন্য কৃতজ্ঞতা, যা হারিয়েছে তার জন্য মমতা, আর আগামীর জন্য আশা। মনের কথা লিখে আকাশে উড়িয়ে দিন।')}</p>
      <button className="cta" onClick={onRelease}>{t('Release your Fanush', 'আপনার ফানুস ওড়ান')}<span aria-hidden>›</span></button>
    </div>
    <footer>
      <span>{privacy ? t('Only the administrator can read your message.', 'শুধু অ্যাডমিন আপনার বার্তা পড়তে পারবেন।') : t('Some words are meant to fly.', 'কিছু কথা উড়ে যাওয়ার জন্যই।')}</span>
      <span className="count">{left > 0 ? `${two(Math.floor(left / 3600))}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)} ${t('until midnight', 'পর মধ্যরাত')}` : t('2027 is here', '২০২৭ এসে গেছে')}</span>
    </footer>
  </section>
}