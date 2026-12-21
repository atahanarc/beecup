import { productImage, imageError } from '../services/productImage';
import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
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
        setProducts(productsData);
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
    { id: "Çok Sevilenler", icon: "⭐", label: "Popüler" },
    { id: "Bowl", icon: "🥗", label: "Bowl" },
    { id: "Salata", icon: "🥬", label: "Salata" },
    { id: "Wrap", icon: "🌯", label: "Wrap" },
    { id: "Atıştırmalık", icon: "🍎", label: "Atıştırmalık" },
    { id: "İçecek", icon: "🥤", label: "İçecek" },
  ];

  const filteredItems = products.filter(item => {
    if (activeCat === "Çok Sevilenler") return item.isPopular;
    return item.cat === activeCat;
  });

  return (
    <section className="pt-4 pb-10 bg-[#F7F9F4] min-h-[60vh]">
      <div className="max-w-7xl mx-auto px-6">
        {/* YENİ TASARIM: Koyu Yeşil Panel */}
        <div className="bg-[#4F772D] rounded-2xl p-6 md:p-8 mb-8 shadow-lg">
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-white mb-1">Menüyü Keşfet</h2>
            <p className="text-[#ECF39E] text-sm font-medium opacity-90">Sağlıklı, taze ve lezzetli seçeneklerimiz.</p>
          </div>

          {/* Kategoriler Panelin İçinde */}
          <div className="flex flex-wrap gap-3">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCat(cat.id)}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border ${activeCat === cat.id
                  ? 'bg-[#ECF39E] text-[#132A13] border-[#ECF39E] shadow-md scale-105'
                  : 'bg-white/10 text-white border-white/10 hover:bg-white/20'
                  }`}
              >
                <span>{cat.icon}</span><span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {error && <div className="text-red-500 mb-4">{error}</div>}

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#4F772D]" size={48} /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredItems.map(item => {
              const stock = activeLocation && inventory ? inventory[item.id] : 999;
              const isOutOfStock = activeLocation && stock !== undefined && stock <= 0;

              return (
                <div
                  key={item.id}
                  onClick={() => !isOutOfStock && onProductSelect && onProductSelect(item)}
                  className={`bg-white rounded-2xl p-4 shadow-sm border border-transparent transition-all group hover:shadow-xl relative ${isOutOfStock ? 'opacity-60 grayscale pointer-events-none' : 'hover:border-[#90A955] cursor-pointer'}`}
                >
                  <div className="relative aspect-square rounded-xl overflow-hidden mb-4 bg-gray-100">
                    <img src={productImage(item.imgPackaged)} onError={imageError} className="absolute inset-0 w-full h-full object-cover group-hover:opacity-0 transition-opacity duration-500" alt={item.name} />
                    <img src={productImage(item.imgPlated)} onError={imageError} className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500" alt={item.name} />

                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-black/40 z-10 flex items-center justify-center">
                        <span className="bg-red-600 text-white font-bold px-4 py-2 rounded-xl transform -rotate-12 border-2 border-white shadow-lg">TÜKENDİ</span>
                      </div>
                    )}
                  </div>
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="font-bold text-[#132A13] text-lg leading-tight">{item.name}</h3>
                    <span className="font-bold text-[#4F772D] text-lg bg-green-50 px-2 py-1 rounded-lg">₺{item.price}</span>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-2">{item.desc}</p>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default MenuSection;