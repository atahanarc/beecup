import React, { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronDown } from 'lucide-react';
import { productImage, imageError } from '../services/productImage';

function Panel({ title, children, open }) {
  return <details className="bc-info border-t border-stone-200" open={open}>
    <summary className="flex cursor-pointer justify-between items-center py-4 font-bold">{title}<ChevronDown size={18}/></summary>
    <div className="pb-4 text-sm text-stone-700 leading-relaxed">{children}</div>
  </details>;
}

export default function ProductDetailModal({product, onClose}) {
  const ref = useRef(null);
  const [plated,setPlated] = useState(true);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => { dialog.close(); document.body.style.overflow = old; };
  }, []);
  if (!product) return null;
  const pack = productImage(product.imgPackaged || product.imgPlated);
  const plate = productImage(product.imgPlated || product.imgPackaged);
  const ingredients = Array.isArray(product.ingredients) ? product.ingredients.join(', ') : product.ingredients;
  const nutrition = [
    ['Enerji', product.kcal, 'kcal'], ['Protein', product.macros?.protein, 'g'],
    ['Karbonhidrat', product.macros?.carbs, 'g'], ['Yağ', product.macros?.fat, 'g']
  ].filter(([,v]) => v != null && String(v).trim() !== '');
  return createPortal(
    <dialog ref={ref} aria-labelledby="bc-product" className="bc-dialog"
      onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===ref.current)onClose();}}>
      <div className="relative grid md:grid-cols-2 bg-white">
        <button className="absolute top-3 right-3 p-3 z-10 rounded-full bg-white shadow-sm" aria-label="Kapat" onClick={onClose}><X size={20}/></button>
        <div className="flex flex-col items-center justify-center bg-[#f7f9f4] py-4 md:py-8">
          <img src={plated ? plate : pack} alt={product.name} onError={imageError}
            className="w-full h-[27dvh] md:h-[340px] object-contain mix-blend-multiply"/>
          {plate !== pack && <div className="inline-flex rounded-full bg-white p-1 shadow-sm mt-3">
            {['Paket','Tabak'].map((item,i)=><button key={item} aria-pressed={plated===Boolean(i)}
              onClick={()=>setPlated(Boolean(i))} className="py-2 px-5 rounded-full text-sm font-bold aria-pressed:bg-[#183521] aria-pressed:text-white">{item}</button>)}
          </div>}
        </div>
        <div className="px-5 py-6 md:px-8 md:py-12 min-w-0">
          <p className="text-[#4F772D] text-sm font-bold">{product.cat}</p>
          <h2 id="bc-product" className="font-serif font-bold text-2xl md:text-3xl leading-tight my-2">{product.name}</h2>
          <p className="text-xl font-bold mb-5">₺{product.price}</p>
          <Panel title="İçindekiler" open>{typeof ingredients === 'string' && ingredients.includes('•') ? <ul className="list-disc pl-5 space-y-1">{ingredients.split('•').map(s=>s.trim()).filter(Boolean).map((line,index)=><li key={index}>{line}</li>)}</ul> : ingredients || product.desc || 'İçerik bilgisi henüz eklenmedi.'}</Panel>
          <Panel title="Besin değerleri">
            {nutrition.length ? <dl>{nutrition.map(([label,value,unit])=>
              <div key={label} className="flex justify-between py-1"><dt>{label}</dt><dd className="font-bold">{value}{/\d$/.test(String(value).trim()) ? ' '+unit : ''}</dd></div>)}</dl>
              : 'Bu ürünün besin değerleri henüz eklenmedi.'}
          </Panel>
          <a className="mt-3 block text-center bg-[#183521] text-white rounded-full py-3 font-bold" href="/uygulama">Uygulamayı incele</a>
        </div>
      </div>
    </dialog>, document.body);
}

