import { productImage, imageError } from '../services/productImage';
import React, { useState, useEffect } from 'react';
import { Loader2, Check, ArrowUpRight } from 'lucide-react';
import { collection, getDocs, query } from 'firebase/firestore';
import { db } from '../firebase';
import { useStoreLocation } from '../context/LocationContext';

import { setMenu } from '../services/aiService';

const MenuSection = ({ onProductSelect }) => {
  const { inventory, activeLocation } = useStoreLocation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCat, setActiveCat] = useState("Çok Sevilenler");

  useEffect(() => {
    let active = true;
    const fetchProducts = async () => {
      if (!db) {
        setMenu([]);
        setError("Veritabanı bağlantısı yok.");
        setLoading(false);
        return;
      }
      try {
        const q = query(collection(db, "products"));
        const querySnapshot = await getDocs(q);
        if (!active) return;
        const productsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Legacy category spelling. Leave the stored record unchanged.
        setProducts(productsData.map(p => p.cat === "Wrapaaa" ? {...p, cat:"Wrap"} : p));
        setMenu(productsData);
      } catch (err) {
        if (!active) return;
        setMenu([]);
        console.error(err);
        setError("Ürünler yüklenemedi.");
      } finally {
        setLoading(false);
      }
    };
    setMenu(null);
    fetchProducts();
    return () => { active = false; };
  }, []);

  const categories = [
    ['Çok Sevilenler','Popüler','#ffe2bc','Chicken & Rice'],
    ['Bowl','Bowl','#ffedac','Köfte'],
    ['Salata','Salata','#dbedbb','Sezar'],
    ['Wrap','Wrap','#f4dfca','Hindi Füme'],
    ['Atıştırmalık','Atıştırmalık','#f5d7db','Kuru Cacık'],
    ['İçecek','İçecek','#d6ebef','Sıkma Portakal']
  ];
  const matches = (p, id) => id === 'Çok Sevilenler' ? p.isPopular : p.cat === id;
  const filtered = products.filter(p => matches(p, activeCat));
  return (
    <section className="bg-[#F7F9F4] py-8 md:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="font-serif font-bold text-3xl md:text-4xl tracking-tight mb-5">Menüyü Keşfet</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4" role="group" aria-label="Menü kategorileri">
          {categories.map(([id,label,color,prefix]) => {
            const items = products.filter(p => matches(p,id));
            const hero = items.find(p => p.name?.startsWith(prefix)) || items[0];
            const active = activeCat === id;
            return (
              <button key={id} aria-pressed={active} disabled={!items.length} onClick={() => setActiveCat(id)}
                style={{backgroundColor:color}} className="bc-category group">
                <span className="relative z-10 flex flex-col items-start">
                  <strong className="text-[15px] sm:text-lg lg:text-xl tracking-tight">{label}</strong>
                  <span className="text-xs mt-0.5 opacity-75">{loading ? '…' : items.length + ' ürün'}</span>
                </span>
                {hero && <img alt="" src={productImage(hero.imgPlated || hero.imgPackaged)} onError={imageError}/>}
                <span className="bc-pick">{active ? <Check size={15}/> : <ArrowUpRight size={15}/>}</span>
              </button>
            );
          })}
        </div>
        {error && <p role="alert" className="text-red-700 py-6">{error}</p>}
        {loading ? <Loader2 className="animate-spin mx-auto my-10" /> : !error && <>
          <h3 aria-live="polite" className="text-xl font-bold mt-8 mb-4">{activeCat}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {filtered.map(item => {
              const sold = activeLocation && inventory?.[item.id] != null && inventory[item.id] <= 0;
              return <button key={item.id} onClick={() => onProductSelect?.(item)}
                className="group bg-white p-2 md:p-3 rounded-2xl shadow-sm text-left flex flex-col border border-[#e5eadf] hover:border-[#90A955] transition-colors">
                <span className="relative w-full aspect-square rounded-xl overflow-hidden bg-stone-50">
                  <img src={productImage(item.imgPackaged)} onError={imageError} alt=""
                    className="absolute inset-0 w-full h-full object-cover"/>
                  <img src={productImage(item.imgPlated)} onError={imageError} alt=""
                    className="bc-plated absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-300"/>
                  {sold && <span className="absolute bottom-2 left-2 rounded-full bg-white px-2 py-1 text-xs font-bold">Tükendi</span>}
                </span>
                <strong className="px-1 pt-3 text-[15px] md:text-lg leading-tight">{item.name}</strong>
                <span className="px-1 my-2 text-xs md:text-sm text-stone-600 line-clamp-2">{item.desc}</span>
                <span className="mt-auto flex w-full justify-between items-center px-1 pt-2 pb-1 text-[#416525] font-bold">
                  ₺{item.price}<ArrowUpRight size={18}/>
                </span>
              </button>
            })}
          </div>
        </>}
      </div>
    </section>
  );
};
export default MenuSection;

