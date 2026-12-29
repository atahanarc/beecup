import {inventoryForSale} from '../services/records';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapPin, Loader2, Info, Search, Smartphone, MessageSquare, X, ArrowUpRight } from 'lucide-react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { productImage, imageError } from '../services/productImage';
import { loadProducts, loadVenues } from '../services/catalogue';
import { directions } from '../services/geo';
import { trackPlace } from '../services/metrics';
import StoreMap from './StoreMap';
import StockList from './StockList';
import { buildPlans, searchKey } from '../services/venuePlans';
import { CONFIG, useAppContext } from '../context/AppContext';
import { AnimatePresence } from 'framer-motion';
import ProductDetailModal from './ProductDetailModal';

function VenueLink({ location }) {
    const { name } = location;
    return (
        <a href={directions(location)} target="_blank" rel="noopener noreferrer"
            onClick={event => { event.stopPropagation(); trackPlace('directions', location); }}
            aria-label={name + ' için Google Haritalar’da yol tarifi'}
            className="ml-auto inline-flex items-center gap-1.5 py-3 px-1 text-sm font-bold text-[#36551F] hover:underline">
            Yol tarifi <ArrowUpRight size={16} />
        </a>
    );
}

const Locations = ({ showFooterPromos = false }) => {
    const { setIsFeedbackModalOpen, user } = useAppContext();
    const owner = Boolean(user?.emailVerified && user.email === CONFIG.adminEmail);
    const live = import.meta.env.VITE_BEEBUL_LIVE === 'true';
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedLocation, setSelectedLocation] = useState(null); // Haritada odaklanılan
    const [viewProduct, setViewProduct] = useState(null);

    const [products, setProducts] = useState([]);
    const [loadError, setLoadError] = useState(false);
    const [params, setParams] = useSearchParams();
    const inBeeBul = useLocation().pathname === '/beebul';
    const productId = inBeeBul ? params.get('urun') : null;
    // Older product records use numeric IDs, while URL parameters are strings.
    const matchesProduct = item => String(item.id) === productId;
    const product = products.find(matchesProduct);
    function clearProduct() {
        const next = new URLSearchParams(params);
        next.delete('urun');
        setParams(next, { replace: true });
    }
    useEffect(() => { setSelectedLocation(null); setViewProduct(null); }, [productId]);

    const [filterDistrict, setFilterDistrict] = useState("Tümü");
    const [searchTerm, setSearchTerm] = useState("");

    const itemRefs = useRef({});
    const fromMap = useRef(false);
    function choose(loc, map = false) {
        fromMap.current = map;
        if (loc && selectedLocation?.id !== loc.id) trackPlace('select',loc);
        setSelectedLocation(loc);
    }

    // Seçilen kartı ortala
    useEffect(() => {
        if (fromMap.current && !window.matchMedia("(min-width: 1024px)").matches) return;
        if (selectedLocation && itemRefs.current[selectedLocation.id]) {
            itemRefs.current[selectedLocation.id].scrollIntoView({
                behavior: 'smooth',
                block: 'start',
                inline: 'nearest'
            });
        }
    }, [selectedLocation]);

    useEffect(() => {
        let mounted = true;
        const fetchLocations = async () => {
            try {
                const [rows, venues] = await Promise.all([loadProducts(), live ? loadVenues() : []]);
                if (!mounted) return;
                const productsList = rows.map(row => ({...row, category: row.cat || 'Diğer'}));
                setProducts(productsList);
                if (!live) {
                    setLocations(buildPlans(productsList));
                    return;
                }

                const data = venues.map(locData => {
                    const stockMap = inventoryForSale(locData);

                    // Ürün listesini stok bilgisiyle birleştir
                    const realInventory = productsList.map(p => ({
                        ...p,
                        count: Math.max(0, Number(stockMap[p.id]) || 0),
                    }));

                    // Toplam stok durumu
                    const totalStock = realInventory.reduce((acc, item) => acc + item.count, 0);
                    const stockStatus = totalStock > 10 ? 'Dolu' : (totalStock > 0 ? 'Azaldı' : 'Boş');

                    return {
                        ...locData,
                        inventory: realInventory,
                        stockStatus
                    };
                });

                setLocations(data);
            } catch (error) {
                if (!mounted) return;
                setLoadError(true);
                console.error("Lokasyon hatası:", error);
            } finally {
                if (mounted) setLoading(false);
            }
        };

        fetchLocations();
        return () => { mounted = false; };
    }, [live]);

    const uniqueDistricts = ["Tümü", ...new Set(locations.map(l => l.district).filter(Boolean))];

    // Listeyi Filtrele
    const filteredLocations = useMemo(() => locations.filter(loc => {
        const districtMatch = filterDistrict === "Tümü" || loc.district === filterDistrict;
        const searchMatch = [loc.name, loc.city, loc.district, loc.description]
            .some(field => searchKey(field).includes(searchKey(searchTerm)));
        const productMatch = !productId || ((!live || loc.status === 'active') &&
            loc.inventory.some(item => matchesProduct(item) && (!live || item.count > 0)));
        return districtMatch && searchMatch && productMatch;
    }), [locations, filterDistrict, searchTerm, productId, live]);

    if (loading) {
        return (
            <section id="beebul" className="py-20 bg-white border-b border-gray-100 flex justify-center">
                <Loader2 className="animate-spin text-[#4F772D]" size={32} />
            </section>
        );
    }

    return (
        <section id="beebul" className="pt-2 pb-8 bg-white border-b border-gray-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">

                {/* BAŞLIK VE FİLTRELER (RENKLİ PANEL) */}
                <div className="bg-[#4F772D] rounded-2xl p-4 md:p-8 mb-8 shadow-lg">
                    <div className="mb-6">
                        <h2 className="text-3xl font-bold text-white mb-1">{live || owner ? 'BeeBul Noktaları' : 'BeeBul · İstanbul'}</h2>
                        {productId && !loadError && (
                            <div className="mt-4 inline-flex items-center gap-3 bg-white rounded-2xl p-2 max-w-full">
                                {product && <img alt="" src={productImage(product.imgPackaged || product.imgPlated)}
                                    onError={imageError} className="w-12 h-12 rounded-xl object-cover" />}
                                <div className="min-w-0">
                                    <p className="text-xs text-[#4F772D]">Seçili ürün</p>
                                    <p className="leading-tight font-bold break-words">{product?.name || 'Ürün bulunamadı'}</p>
                                </div>
                                <button onClick={clearProduct} aria-label="Ürün filtresini kaldır"
                                    className="p-3 rounded-full bg-[#F7F9F4] hover:bg-[#ecf39e]"><X size={18}/></button>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col md:flex-row gap-4 w-full">
                        {/* ARAMA ÇUBUĞU */}
                        <div className="relative flex-grow md:max-w-md">
                            <input
                                type="text"
                                placeholder="Konum veya ilçe ara..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setSelectedLocation(null); }}
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border-0 text-gray-700 font-bold focus:ring-2 focus:ring-[#ECF39E] bg-white text-sm outline-none shadow-sm placeholder:font-medium"
                            />
                            <Search className="absolute left-3 top-2.5 text-gray-400" size={20} />
                        </div>

                        {/* FİLTRELER */}
                        <div className="flex gap-3 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 hide-scrollbar">

                            <select
                                value={filterDistrict}
                                onChange={(e) => { setFilterDistrict(e.target.value); setSelectedLocation(null); }}
                                className="px-5 py-2.5 rounded-xl border-0 text-sm font-bold text-[#4F772D] focus:ring-2 focus:ring-[#ECF39E] bg-white cursor-pointer shadow-sm min-w-[120px] outline-none"
                            >
                                {uniqueDistricts.map(d => <option key={d} value={d}>{d === "Tümü" ? "Tüm İlçeler" : d}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                <div className="grid lg:grid-cols-12 gap-8 items-start">
                    {/* SOL TARAF: LİSTE */}
                    <div className={productId ? 'lg:col-span-12 min-w-0' : 'lg:col-span-7 min-w-0'}>

                        {filteredLocations.length === 0 ? (
                            <div className="text-center py-12 bg-gray-50 rounded-2xl border border-gray-200">
                                <Info size={40} className="mx-auto text-gray-400 mb-4" />
                                <p className="text-gray-600 font-medium" role="status">
                                    {loadError ? 'Konumlar yüklenemedi. Lütfen tekrar deneyin.' :
                                        productId ? 'Bu ürün için eşleşen konum bulunamadı.' : 'Bu kriterlere uygun nokta bulunamadı.'}
                                </p>
                                {productId && !loadError && <button className="mt-3 underline font-bold" onClick={clearProduct}>Tüm ürünleri göster</button>}
                            </div>
                        ) : (
                            // SCROLLABLE LIST CONTAINER
                            <div className={productId ? 'pb-4' : 'lg:h-[600px] lg:overflow-y-auto lg:pr-2 pb-4'}>
                                <div className={'grid grid-cols-1 sm:grid-cols-2 gap-4 items-start ' + (productId ? 'lg:grid-cols-3' : '')}>
                                    {filteredLocations.map((loc) => (
                                        <div
                                            key={loc.id}
                                            ref={(el) => (itemRefs.current[loc.id] = el)}
                                            onClick={() => choose(selectedLocation?.id === loc.id ? null : loc)}
                                            className={`scroll-mt-20 lg:scroll-mt-1 min-w-0 border rounded-2xl p-3 sm:p-5 transition-all group bg-white shadow-sm hover:shadow-md cursor-pointer ${selectedLocation?.id === loc.id ? 'sm:col-span-2 border-[#4F772D] ring-1 ring-[#4F772D] bg-green-50' : 'border-gray-200 hover:border-[#4F772D]'}`}
                                        >
                                            <div className="flex flex-wrap gap-1 justify-between items-center mb-3">
                                                <div className="bg-[#F7F9F4] p-2.5 rounded-full text-[#132A13] group-hover:bg-[#4F772D] group-hover:text-white transition-colors">
                                                    <MapPin size={20} />
                                                </div>
                                                <VenueLink location={loc} />
                                                {(live || owner) && (<div className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${loc.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                    {loc.status === 'active' ? 'Aktif' : 'Bakımda'}
                                                </div>)}
                                            </div>
                                            <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                                                <h3 className="font-bold text-lg text-[#132A13]"><button className="text-left" aria-expanded={selectedLocation?.id === loc.id}>{loc.name}</button></h3>
                                                {(loc.city || loc.district) && <span className="text-xs text-gray-400 font-medium">{loc.city}{loc.district ? ` / ${loc.district}` : ''}</span>}
                                            </div>
                                            <p className="text-xs text-gray-500 mb-2 line-clamp-2">{loc.description}</p>

                                            {selectedLocation?.id === loc.id ? (
                                                <StockList menuOnly={!live && !owner}
                                                    inventory={productId ? loc.inventory.filter(matchesProduct) : loc.inventory}
                                                    locationName={loc.name} onProductClick={setViewProduct} />
                                            ) : !live && !owner ? (
                                                <p className="pt-3 border-t text-sm font-bold text-[#4F772D]">{productId ? 'Ürünü incele' : 'Menüyü incele'}</p>
                                            ) : loc.stockStatus && (
                                                <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                                                    <div className={`w-2 h-2 rounded-full ${loc.stockStatus === 'Dolu' ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                                                    <p className="text-xs font-bold text-gray-700">Stok: {loc.stockStatus}</p>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Product results use direct map links. Keep the regular BeeBul map for browsing. */}
                    {!productId && <div className="lg:col-span-5 relative min-w-0 order-first lg:order-last">
                        <div className="sticky top-24 h-[340px] sm:h-[400px] lg:h-[600px] rounded-2xl overflow-hidden shadow-lg border border-gray-200">
                            <StoreMap
                                locations={filteredLocations}
                                focusedLocation={selectedLocation}
                                menuOnly={!live && !owner}
                                onMarkerClick={loc => choose(loc, true)}
                            />
                        </div>
                    </div>}
                </div>

                {/* ALT PROMO ALANI */}
                {showFooterPromos && (
                    <div className="grid md:grid-cols-2 gap-6 mt-12">
                        {/* MOBİL UYGULAMA */}
                        <div className="bg-[#132A13] rounded-2xl p-8 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden group shadow-lg">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-[#4F772D] rounded-full blur-3xl opacity-20 -mr-10 -mt-10 pointer-events-none"></div>
                            <div className="bg-white/10 p-4 rounded-full text-[#ECF39E]">
                                <Smartphone size={32} />
                            </div>
                            <div className="flex-1 text-center md:text-left z-10">
                                <h3 className="text-xl font-bold text-white mb-2">BeeCup Cebinde!</h3>
                                <p className="text-gray-300 text-sm mb-4">Sipariş ver, puan topla, sürprizleri kaçırma. Hemen indir!</p>
                                <a href="/uygulama" className="inline-flex items-center gap-2 bg-[#4F772D] hover:bg-[#3E6024] text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-colors shadow-md">
                                    İncele ve İndir
                                </a>
                            </div>
                        </div>

                        {/* GÖRÜŞ / ÖNERİ */}
                        <div className="bg-[#132A13] rounded-2xl p-8 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden group shadow-lg">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-[#4F772D] rounded-full blur-3xl opacity-20 -mr-10 -mt-10 pointer-events-none"></div>
                            <div className="bg-white/10 p-4 rounded-full text-[#ECF39E]">
                                <MessageSquare size={32} />
                            </div>
                            <div className="flex-1 text-center md:text-left z-10">
                                <h3 className="text-xl font-bold text-white mb-2">Görüşlerin Değerli</h3>
                                <p className="text-gray-300 text-sm mb-4">Daha iyi hizmet için önerilerini bizimle paylaş, gelişimimize katkıda bulun.</p>
                                <button
                                    onClick={() => setIsFeedbackModalOpen(true)}
                                    className="inline-flex items-center gap-2 bg-[#4F772D] hover:bg-[#3E6024] text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-colors shadow-md"
                                >
                                    Bize Yazın
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <AnimatePresence>
                {viewProduct && <ProductDetailModal inBeeBul={inBeeBul} product={viewProduct} onClose={() => setViewProduct(null)} />}
            </AnimatePresence>
        </section>
    );
};

export default Locations;
