// Keep the document ID and stock ledger out of general product/location edits.
export function panelRecord(tab, form) {
  const {id, inventory, reservedStock, lastStockUpdate, ...data} = form;
  data.name = String(data.name ?? '').trim();
  if (!data.name) throw Error('İsim gerekli.');
  if (tab === 'products') {
    const price = Number(String(data.price).trim().replace(',','.'));
    if (!Number.isFinite(price) || price <= 0 || !Number.isSafeInteger(Math.round(price*100)) ||
        Math.round(price*100)/100 !== price) throw Error('Geçerli bir fiyat girin. En fazla iki ondalık basamak kullanın.');
    data.price = price;
    if (data.cat === 'Wrapaaa') data.cat = 'Wrap';
    if (!data.cat) throw Error('Kategori seçin.');
    if(typeof data.tags==='string') data.tags=data.tags.split(',').map(x=>x.trim()).filter(Boolean);
    for(const key of ['grams','kcal','protein','carbs','fat']){
      const target=['grams','kcal'].includes(key)?data:data.macros;
      if(target?.[key]==null) continue;
      const number=String(target[key]).trim().replace(',','.');
      if(number && (!/^\d+(?:[.]\d{1,2})?$/.test(number)||!Number.isFinite(Number(number)))) throw Error('Besin değerlerini kontrol edin.');
    }
    for(const d of [data.starts,data.ends]) if(d && (!/^\d{4}-\d{2}-\d{2}$/.test(d)||isNaN(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)) throw Error('Tarihi kontrol edin.');
    if(data.starts && data.ends && data.ends<data.starts) throw Error('Bitiş başlangıçtan önce olamaz.');
    for (const key of ['imgPackaged','imgPlated','categoryPhoto','cover']) {
      if((key==='categoryPhoto'||key==='cover') && !(key in data)) continue;
      const value = String(data[key] ?? '').trim();
      if (value && !/^\/yemekler\/[^/]+$/.test(value)) {
        let url;
        try { url = new URL(value); } catch {}
        if (url?.protocol !== 'https:' || url.username || url.password)
          throw Error('Galeriden fotoğraf seçin veya HTTPS görsel adresi girin.');
      }
      data[key] = value;
    }
  } else if (tab === 'locations') {
    if (!['active','closed','maintenance'].includes(data.status)) throw Error('Lokasyon durumunu seçin.');
    for(let i=0;i<7;i++){
      const day=data['day'+i];
      if(day && day!=='Kapalı' && (!/^(?:[01]\d|2[0-3]):[0-5]\d-(?:[01]\d|2[0-3]):[0-5]\d$/.test(day)||day.slice(0,5)>=day.slice(6))) throw Error('Aynı gün için 08:30-20:00 veya Kapalı yazın.');
    }
    for (const [key,limit] of [['latitude',90],['longitude',180]]) {
      const value = String(data[key] ?? '').trim().replace(',','.');
      if (!value || !Number.isFinite(Number(value)) || Math.abs(Number(value))>limit)
        throw Error('Enlem ve boylamı kontrol edin.');
      data[key] = Number(value);
    }
  } else throw Error('Geçersiz kayıt türü.');
  return data;
}

export function inventoryForSale(row) {
  const inventory = row?.inventory;
  if (row?.status !== 'active' || !inventory || Array.isArray(inventory) || typeof inventory !== 'object') return {};
  return Object.fromEntries(Object.entries(inventory).filter(([,v]) =>
    (typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v.trim()))) &&
    Number.isSafeInteger(Number(v)) && Number(v)>0).map(([k,v])=>[k,Number(v)]));
}

// Compare the entire stock map before replacing it, including newly stocked products.
export function sameInventory(previous={}, current={}) {
  return Object.keys(previous).length===Object.keys(current).length &&
    Object.entries(previous).every(([id,n])=>Object.hasOwn(current,id) && current[id]===n);
}
