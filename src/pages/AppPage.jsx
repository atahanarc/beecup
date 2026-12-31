import React, { useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, QrCode, Salad, ShoppingBag, Smartphone } from 'lucide-react';
import AppPhone, { PointsCard } from '../components/AppPhone';
import styles from './AppPage.module.css';

const steps = [
  [Salad, 'Seç', 'BeeBul ile otomatını bul, menüden öğününü seç.'],
  [QrCode, 'QR ile öde', 'Otomattaki QR kodu telefonuna okut ve ödemeni onayla.'],
  [ShoppingBag, 'Al', 'Öğününü otomattan al. Afiyet olsun!'],
];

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
        <AppPhone screen={screen} select={select} target={preview} walletButton={walletButton}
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
          <h2 ref={rewards} tabIndex={-1} id="app-rewards" className="font-serif">15 yıldıza <em>dilediğin 1 ürün.</em></h2>
          <p>İlk SMS doğrulamasına 5 yıldız, ilk bakiye yüklemene 10 yıldız. Minimum yükleme tutarı 400 TL. Seçtiğin otomatta stokta olan her ürün dahil. Bakiye yükleme ve ödül teslimi yakında açılacak.</p>
          <div className={styles.actions}>
            <button type="button" onClick={openWallet}>Cüzdanını keşfet <ArrowUpRight size={18}/></button>
            <button type="button" onClick={() => reveal(downloads.current)}>Hemen İndir <ArrowRight size={17}/></button>
          </div>
        </div>
      </section>
    </div>
  );
}
