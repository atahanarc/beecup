import React from 'react';
import { ArrowUpRight, Building2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { imageError } from '../services/productImage';

export default function OfficeSection() {
  const { setIsOfficeModalOpen } = useAppContext();
  return (
    <section aria-labelledby="office-title" className="bc-workplace">
      <div className="bc-workplace-inner">
        <div className="bc-workplace-photo">
          <img src="/yemekler/Hindi%20Labne%20Wrap%20Tabak.jpg" alt="BeeCup hindi füme wrap" width="550" height="550" loading="lazy" onError={imageError} />
        </div>
        <div className="bc-workplace-copy">
          <p className="bc-eyebrow"><Building2 size={18} /> Kurumsal</p>
          <h2 id="office-title" className="font-serif">Ofisinize <em>BeeCup</em> gelsin.</h2>
          <p>Ekibiniz öğle yemeğine ya da hızlı bir atıştırmalığa ofisten çıkmadan ulaşsın. Çalışan sayınıza ve vardiya düzeninize göre menüyü ve otomatın dolum sıklığını birlikte planlayalım.</p>
          <button className="bc-primary" onClick={() => setIsOfficeModalOpen(true)} aria-haspopup="dialog">
            Ofisim için görüşelim <ArrowUpRight size={20}/>
          </button>
        </div>
      </div>
    </section>
  );
}
