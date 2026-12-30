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

  return <>
    <section className="home">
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

  <section className="ritual-section" aria-labelledby="ritual-title">
    <div className="ritual-inner">
      <div className="ritual-intro">
        <span className="ritual-kicker">{t('A MOMENT TO YOURSELF', 'নিজের জন্য একটুখানি সময়')}</span>
        <h2 id="ritual-title">{t('Four quiet moments. One shared sky.', 'চারটি নীরব মুহূর্ত। একটি সবার আকাশ।')}</h2>
        <p>{t('No profiles, no public messages. Just a thought, a little light, and a place for it to go.', 'কোনো প্রোফাইল নেই, কোনো প্রকাশ্য বার্তা নেই। শুধু একটি ভাবনা, একটুখানি আলো, আর তাকে ছেড়ে দেওয়ার একটি জায়গা।')}</p>
      </div>
      <ol className="ritual-steps">
        <li><span className="ritual-number">01</span><span className="ritual-symbol" aria-hidden="true">◌</span><h3>{t('Arrive', 'এসে থামুন')}</h3><p>{t('Take a breath beneath a quiet midnight sky.', 'নীরব মধ্যরাতের আকাশের নিচে একটু থামুন।')}</p></li>
        <li><span className="ritual-number">02</span><span className="ritual-symbol" aria-hidden="true">✎</span><h3>{t('Reflect', 'ভেবে লিখুন')}</h3><p>{t('Write what you are ready to leave behind, or what you hope to carry forward.', 'যা পেছনে ফেলতে চান, কিংবা যা সঙ্গে নিতে চান—তা লিখুন।')}</p></li>
        <li><span className="ritual-number">03</span><span className="ritual-symbol" aria-hidden="true">✧</span><h3>{t('Release', 'উড়িয়ে দিন')}</h3><p>{t('Watch your traditional Bengali fanush rise and join the shared sky.', 'আপনার ঐতিহ্যবাহী ফানুসকে উড়ে সবার আকাশে মিশে যেতে দেখুন।')}</p></li>
        <li><span className="ritual-number">04</span><span className="ritual-symbol" aria-hidden="true">↗</span><h3>{t('Remember', 'মনে রাখুন')}</h3><p>{t('Save a keepsake of the moment. Your message stays private.', 'মুহূর্তটির একটি স্মারক রেখে দিন। আপনার বার্তা থাকবে ব্যক্তিগত।')}</p></li>
      </ol>
      <button className="ritual-cta" onClick={onRelease}>{t('Begin your moment', 'আপনার মুহূর্তটি শুরু করুন')} <span aria-hidden="true">↗</span></button>
    </div>
  </section>
  </>
}
