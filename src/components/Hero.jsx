import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Leaf, Smartphone } from 'lucide-react';
import { imageError } from '../services/productImage';

const dishes = [
  ['Çıtır Nohutlu Salata', 'Çıtır Nohutlu Tabak.jpg'],
  ['Falafel & Humus Bowl', 'Falafel & Humus Bowl Tabak.jpg'],
  ['Sezar Tavuk', 'Sezar Tavuk Tabak.jpg'],
];

export default function Hero() {
  const [index, setIndex] = useState(0);
  const [name, file] = dishes[index];
  const move = step => setIndex(i => (i + step + dishes.length) % dishes.length);

  return (
    <section className="bc-hero" aria-labelledby="bc-headline">
      <div className="bc-hero-inner">
        <div className="bc-hero-copy">
          <p className="bc-eyebrow"><Leaf size={18} /> Şehrin en taze molası</p>
          <h1 id="bc-headline" className="font-serif">Doğal Lezzet,<br/><em>Anında Seninle.</em></h1>
          <p className="bc-intro">Toplantı arasında, ders çıkışında, yoldayken. BeeCup akıllı otomatından bowl, salata ya da wrap seç, molanın tadını çıkar.</p>
          <div className="bc-hero-actions">
            <button className="bg-[#4F772D] hover:bg-[#3E6024] text-white px-8 py-4 rounded-full font-bold inline-flex items-center gap-3 transition-all hover:scale-105 shadow-xl border border-white/20">
                <Smartphone size={20} /> Uygulamayı İndir
            </button>
            <a href="/menu" className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white px-8 py-4 rounded-full font-bold transition-all border border-white/30 flex items-center">
                Menüyü İncele
            </a>
          </div>
        </div>
        <figure className="bc-showcase" aria-label="BeeCup menüsünden">
          <img key={file} src={'/yemekler/' + encodeURIComponent(file)} alt={name + ', tabakta ve BeeCup kavanozunda'}
            width="640" height="640" fetchpriority="high" onError={imageError} />
          <figcaption>
            <button type="button" aria-label="Önceki ürün" onClick={() => move(-1)}><ArrowLeft size={19}/></button>
            <strong aria-live="polite" aria-atomic="true">{name}</strong>
            <button type="button" aria-label="Sonraki ürün" onClick={() => move(1)}><ArrowRight size={19}/></button>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
