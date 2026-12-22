import React, {useState} from 'react';
import { ChevronRight } from 'lucide-react';
import { productImage, imageError } from '../services/productImage';

export default function StockList({inventory=[], locationName, menuOnly=false, onProductClick}) {
  const [category, setCategory] = useState('Tümü');
  const items = inventory.filter(i=>menuOnly || i.count > 0);
  const group = i => (i.category || i.cat) === "Wrapaaa" ? "Wrap" : (i.category || i.cat);
  const categories = ['Tümü', ...new Set(items.map(group).filter(Boolean))];
  const selected = categories.includes(category) ? category : 'Tümü';
  const visible = items.filter(i=>selected === 'Tümü' || group(i) === selected);
  return <section onClick={e=>e.stopPropagation()} aria-label={locationName + ' menüsü'} className="mt-4 border-t pt-3 cursor-default">
    {items.length > 1 && <div className="flex flex-wrap gap-2 mb-3">
      {categories.map(c=><button key={c} aria-pressed={c===selected} onClick={()=>setCategory(c)}
        className="px-3 py-2 rounded-full border bg-white text-sm font-bold aria-pressed:bg-[#4F772D] aria-pressed:text-white">{c}</button>)}
    </div>}
    {!visible.length && <p className="py-3 text-sm">Bu konumda ürün bulunamadı.</p>}
    <div className="grid gap-2">
      {visible.map(item=><button key={item.id} onClick={()=>onProductClick?.(item)}
        className="flex w-full gap-3 items-center text-left rounded-2xl p-2 sm:p-3 border border-stone-200 hover:border-[#90A955] bg-white">
        <img className="w-20 h-20 sm:h-24 sm:w-24 rounded-xl object-cover shrink-0" alt="" loading="lazy" src={productImage(item.imgPackaged || item.imgPlated)} onError={imageError}/>
        <span className="flex-1 min-w-0">
          <strong className="block leading-tight">{item.name}</strong>
          <span className="line-clamp-2 text-sm leading-snug my-1 text-stone-600">{item.desc}</span>
          <span className="flex items-center gap-3 flex-wrap text-[#416525]"><strong>₺{item.price}</strong>
            {!menuOnly && <span className="text-xs">{item.count} adet</span>}
          </span>
        </span>
        <ChevronRight className="hidden sm:block" size={18}/>
      </button>)}
    </div>
  </section>;
}

