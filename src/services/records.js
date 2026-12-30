// Keep the document ID and stock ledger out of general product/location edits.
export function panelRecord(tab, form) {
  const {id, inventory, lastStockUpdate, ...data} = form;
  data.name = String(data.name ?? '').trim();
  if (!data.name) throw Error('İsim gerekli.');
  if (tab === 'products') {
    const price = Number(String(data.price).trim().replace(',','.'));
    if (!Number.isFinite(price) || price <= 0 || !Number.isSafeInteger(Math.round(price*100)) ||
        Math.round(price*100)/100 !== price) throw Error('Geçerli bir fiyat girin. En fazla iki ondalık basamak kullanın.');
    data.price = price;
    if (data.cat === 'Wrapaaa') data.cat = 'Wrap';
    if (!data.cat) throw Error('Kategori seçin.');
    for (const key of ['imgPackaged','imgPlated']) {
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
