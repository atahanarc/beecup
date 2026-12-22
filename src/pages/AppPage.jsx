import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, MapPin,
  QrCode, Recycle, Salad, ShoppingBag, Smartphone, UserPlus, Wallet, Wifi,
} from 'lucide-react';
import { imageError } from '../services/productImage';
import { venues } from '../services/venuePlans';
import styles from './AppPage.module.css';

const screens = [
  { name: 'Menü', icon: Salad },
  { name: 'BeeBul', icon: MapPin },
  { name: 'Cüzdan', icon: Wallet },
];

const meals = [
  ['Salata', 'Çıtır Nohutlu Salata', 'Çıtır Nohutlu Tabak.jpg'],
  ['Bowl', 'Falafel & Humus Bowl', 'Falafel & Humus Bowl Tabak.jpg'],
  ['Wrap', 'Hindi Füme & Labne', 'Hindi Labne Wrap Tabak.jpg'],
];

const stops = ['kanyon', 'ozdilek', 'bau']
  .map(key => venues.find(([id]) => id === key)).filter(Boolean);

const steps = [
  [Salad, 'Seç', 'BeeBul ile otomatını bul, menüden öğününü seç.'],
  [QrCode, 'QR ile öde', 'Otomattaki QR kodu telefonuna okut ve ödemeni onayla.'],
  [ShoppingBag, 'Al', 'Öğününü otomattan al. Afiyet olsun!'],
];

// A small, scalable version of the bee from the BeeCup wordmark.
function Bee({ className }) {
  return (
    <svg viewBox="0 0 72 70" className={className} aria-hidden="true" fill="#ffda42" stroke="#183521" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M47 23Q41 8 27 8" fill="none"/>
      <path d="M43 30C66 29 68 10 55 10Q44 10 43 30Z" fill="#fffef5"/>
      <rect x="16" y="28" width="32" height="36" rx="16" transform="rotate(35 32 46)"/>
      <path d="m18 40 24 12M17 51l16 10" strokeWidth="6"/>
      <path d="M47 40C40 22 17 12 10 21S18 44 47 40Z"/>
      <circle cx="52" cy="32" r="12"/>
    </svg>
  );
}

function Downloads({ target }) {
  return (
    <div className={styles.downloads} ref={target} tabIndex={-1} role="group" aria-label="İndirme seçenekleri">
      <button type="button" aria-disabled="true">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <path d="M17.4 1c.15 1.4-.53 2.85-1.39 3.8-.91 1-2.34 1.74-3.75 1.63-.16-1.35.51-2.76 1.38-3.71C14.51 1.76 16.07 1.03 17.4 1ZM21 17.05c-.47 1.1-.73 1.59-1.36 2.56-.91 1.39-2.19 3.14-3.78 3.15-1.41.02-1.79-.91-3.71-.9-1.91.01-2.35.92-3.76.89-1.59-.02-2.81-1.59-3.72-2.98-2.54-3.88-2.81-8.45-1.24-10.89 1.12-1.73 2.88-2.74 4.54-2.74 1.69 0 2.76.93 4.16.93 1.37 0 2.2-.93 4.13-.93 1.48 0 3.06.8 4.18 2.18-3.65 2.03-3.06 7.31.56 8.73Z"/>
        </svg>
        App Store
      </button>
      <button type="button" aria-disabled="true">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#55bfff" d="M3.1 1.7 13.6 12 3.1 22.3Q2.5 22 2.5 21V3q0-1 .6-1.3"/>
          <path fill="#57d886" d="M3.1 1.7Q4 .9 5.3 1.7L17 8.4 13.6 12Z"/>
          <path fill="#ffce40" d="M17 8.4 21.2 11q1.7 1 0 2L17 15.6 13.6 12Z"/>
          <path fill="#ff6464" d="m17 15.6-11.7 6.7q-1.3.8-2.2 0L13.6 12Z"/>
        </svg>
        Google Play
      </button>
    </div>
  );
}

function MenuScreen({ meal, chooseMeal }) {
  const [, title, file] = meals[meal];
  return (
    <>
      <h2>Bugün ne yesek?</h2>
      <div className={styles.categories} role="group" aria-label="Yemek kategorisi">
        {meals.map(([name], i) => (
          <button key={name} type="button" aria-pressed={meal === i} onClick={() => chooseMeal(i)}>
            {name}
          </button>
        ))}
      </div>
      <figure className={styles.meal}>
        <img key={file} src={'/yemekler/' + encodeURIComponent(file)} alt=""
          onError={imageError} fetchpriority="high"/>
        <figcaption aria-live="polite">{title}</figcaption>
      </figure>
      <Link className={styles.more} to="/menu">Tüm menüyü gör <ArrowUpRight/></Link>
    </>
  );
}

function LocatorScreen() {
  return (
    <>
      <h2>BeeBul</h2>
      <div className={styles.map} aria-hidden="true">
        <svg viewBox="0 0 240 120" preserveAspectRatio="xMidYMid slice" fill="none">
          <path fill="#d1e6bd" d="M0 0h73L56 40 15 56 0 44ZM99 78l39-23 25 30-13 35H92ZM178 0h62v43l-46 9Z"/>
          <g stroke="white">
            <path strokeWidth="4" d="m30 0 17 120M68 0l22 140M0 42l138-31M0 68l169-35M0 97l102-24 86 35M118 0l-11 67 80 21M173-10l-22 80-16 57M211 0l24 93M157 59l96-34"/>
            <path strokeWidth="9" d="M-5 19 61 83l70-18 64-57M76 126l-9-70C64 31 109 47 97-4"/>
            <path stroke="#f5d994" strokeWidth="4" d="M-5 19 61 83l70-18 64-57"/>
          </g>
          <path stroke="#a8d8eb" strokeWidth="32" d="M220 -14C172 61 231 47 179 87Q156 102 169 140"/>
        </svg>
        <MapPin/><MapPin/><MapPin/>
      </div>
      <ul className={styles.stops}>
        {stops.map(([id, name, district]) => (
          <li key={id}><MapPin/><span>{name}<small>{district}</small></span></li>
        ))}
      </ul>
      <Link className={styles.more} to="/beebul">Tüm konumları gör <ArrowUpRight/></Link>
    </>
  );
}

function PointsCard() {
  return (
    <div className={styles.card} aria-hidden="true">
      <div><b className="font-serif">BeeCup</b><Bee/></div>
      <strong>Bal Puan</strong>
      <span>Her siparişte %5</span>
    </div>
  );
}

function WalletScreen({ openRewards }) {
  return (
    <>
      <h2>Cüzdanım</h2>
      <PointsCard/>
      <p className={styles.earn}>Bal Puan kazan</p>
      <ul className={styles.stops}>
        <li><Recycle/>Kavanozunu iade et</li>
        <li><UserPlus/>Arkadaşını davet et</li>
      </ul>
      <button type="button" className={styles.more} onClick={openRewards}>
        Bal Puan’ı keşfet <ArrowDown/>
      </button>
    </>
  );
}

function Phone({ screen, select, target, walletButton, openRewards }) {
  const [meal, chooseMeal] = useState(0);
  const touch = useRef(null);
  const move = delta => select((screen + delta + screens.length) % screens.length);

  function endSwipe(event) {
    const start = touch.current;
    touch.current = null;
    if (!start || event.touches.length) return;
    const { clientX, clientY } = event.changedTouches[0];
    const dx = clientX - start.clientX;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(clientY - start.clientY) * 1.5) {
      move(dx < 0 ? 1 : -1);
    }
  }

  return (
    <div className={styles.stage} ref={target} role="group" aria-label="BeeCup uygulama ekranları">
      <div className={styles.orbit} aria-hidden="true">
        <svg className={styles.path} viewBox="0 0 152 97" fill="none">
          <path d="M5 93C26 94 71 76 67 51S28 49 48 67 114 55 130 8"
            stroke="currentColor" strokeWidth="2" strokeDasharray="5 7" strokeLinecap="round"/>
        </svg>
        <Bee className={styles.flying}/>
        <svg className={styles.rays} viewBox="0 0 56 60" fill="none">
          <path d="m5 26 19 8M18 5l14 20M4 50l16-4" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/>
        </svg>
      </div>
      <button type="button" className={styles.prev} aria-label="Önceki uygulama ekranı" onClick={() => move(-1)}><ChevronLeft/></button>
      <div className={styles.phone}
        onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] : null; }}
        onTouchEnd={endSwipe} onTouchCancel={() => { touch.current = null; }}>
        <div className={styles.glass}>
          <div className={styles.status} aria-hidden="true">
            <span>9:41</span><i/>
            <svg viewBox="0 0 17 12" fill="currentColor">
              <path d="M1 8h3v4H1zm4-3h3v7H5zm4-2h3v9H9zm4-3h3v12h-3z"/>
            </svg>
            <Wifi strokeWidth={3}/>
            <svg viewBox="0 0 25 12" fill="currentColor">
              <rect x="1" y="1" width="21" height="10" rx="3" fill="none" stroke="currentColor"/>
              <rect x="3" y="3" width="17" height="6" rx="1"/><path d="M24 4v4q2-2 0-4"/>
            </svg>
          </div>
          <div className={styles.brand}>
            <strong className="font-serif">BeeCup</strong>
            <button type="button" onClick={() => select(1)} aria-label="İstanbul konumlarını göster"><MapPin/>İstanbul</button>
          </div>
          <div className={styles.panel} key={screen}>
            {screen === 0 && <MenuScreen meal={meal} chooseMeal={chooseMeal}/>}
            {screen === 1 && <LocatorScreen/>}
            {screen === 2 && <WalletScreen openRewards={openRewards}/>}
          </div>
          <div className={styles.switcher} role="group" aria-label="Uygulama ekranı seç">
            {screens.map(({ name, icon: Icon }, i) => (
              <button key={name} type="button" ref={i === 2 ? walletButton : null}
                aria-pressed={i === screen} onClick={() => select(i)}>
                <Icon/>{name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <button type="button" className={styles.next} aria-label="Sonraki uygulama ekranı" onClick={() => move(1)}><ChevronRight/></button>
      <span className="sr-only" role="status">{screens[screen].name} ekranı</span>
    </div>
  );
}

function reveal(target, focus = target) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  focus.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'center' });
}

export default function AppPage() {
  const [screen, select] = useState(0);
  const preview = useRef(null);
  const walletButton = useRef(null);
  const downloads = useRef(null);
  const rewards = useRef(null);

  function openWallet() {
    select(2);
    reveal(preview.current, walletButton.current);
  }

  return (
    <div className={styles.app}>
      <section className={styles.hero} aria-labelledby="app-headline">
        <div className={styles.intro}>
          <p className="bc-eyebrow"><Smartphone size={17}/> BEECUP MOBİL</p>
          <h1 id="app-headline" className="font-serif">Tazelik <em>cebinde.</em></h1>
          <p>En yakın BeeCup’ı bul, menüden öğününü seç ve QR kodla öde.</p>
          <Downloads target={downloads}/>
        </div>
        <Phone screen={screen} select={select} target={preview} walletButton={walletButton}
          openRewards={() => reveal(rewards.current)}/>
      </section>
      <section className={styles.steps} aria-labelledby="app-steps">
        <div className={styles.inner}>
          <h2 id="app-steps" className="font-serif">Nasıl çalışır?</h2>
          <ol>
            {steps.map(([Icon, title, text], i) => (
              <li key={title}>
                <div><Icon/><span>0{i + 1}</span></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className={styles.rewards} aria-labelledby="app-rewards">
        <div className={styles.loyalty}><PointsCard/></div>
        <div>
          <h2 ref={rewards} tabIndex={-1} id="app-rewards" className="font-serif">Her siparişte <em>%5 Bal Puan.</em></h2>
          <p>Kavanozunu iade ettiğinde veya bir arkadaşını davet ettiğinde de puan kazanırsın. Biriken puanlarını bowl ve içeceklerde kullan.</p>
          <div className={styles.actions}>
            <button type="button" onClick={openWallet}>Cüzdanını keşfet <ArrowUpRight size={18}/></button>
            <button type="button" onClick={() => reveal(downloads.current)}>Hemen İndir <ArrowRight size={17}/></button>
          </div>
        </div>
      </section>
    </div>
  );
}
