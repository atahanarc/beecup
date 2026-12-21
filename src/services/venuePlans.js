// Proposed venues only. Coordinates refer to buildings, never machine positions.
export const venues = [
  ['gsu', 'Galatasaray Üniversitesi', 'Beşiktaş', 'Ortaköy, Çırağan Cd. No: 36', 41.045990, 29.019899],
  ['bau', 'Bahçeşehir Üniversitesi', 'Beşiktaş', 'Beşiktaş Güney Kampüsü, Çırağan Cd.', 41.042377, 29.008623],
  ['kanyon', 'Kanyon AVM', 'Şişli', 'Levent, Büyükdere Cd. No: 185', 41.078659, 29.012209],
  ['ozdilek', 'ÖzdilekPark İstanbul', 'Şişli', 'Esentepe, Büyükdere Cd. No: 181', 41.077296, 29.011009],
  ['trump', 'Trump AVM', 'Şişli', 'Kuştepe, Mecidiyeköy Yolu Cd. No: 12', 41.068481, 28.992662],
  ['torun', 'Torun Center', 'Şişli', 'Mecidiyeköy, Büyükdere Cd. No: 74', 41.06689, 28.99873],
  ['ifm', 'İstanbul Finans Merkezi', 'Ümraniye', 'Finanskent, Finans Cd. No: 46/3', 41.001228, 29.109736],
  ['palladium', 'Palladium Tower', 'Ataşehir', 'Barbaros, Kardelen Sk. No: 2', 40.984135, 29.100368]
];

export const searchKey = value => String(value ?? '').toLocaleLowerCase('tr-TR')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').trim();

// Keep allocations separate from Firestore inventory. A full plan has 96 units.
export function buildPlans(products) {
  return venues.map(([id, name, district, description, latitude, longitude], index) => {
    const weight = p => {
      const cat = searchKey(p.category);
      if (cat === 'icecek') return 4;
      if (cat === 'bowl') return index < 2 ? 4 : 5;
      if (cat === 'wrap' || cat === 'atistirmalik') return index < 2 ? 5 : 3;
      return 3;
    };
    const selection = products.slice(0, 96);
    const inventory = selection.map(p => ({ ...p, count: 1 }));
    const slots = selection.flatMap((p, i) => Array(weight(p)).fill(i));
    for (let i = 0; slots.length && i < 96 - selection.length; i++) {
      inventory[slots[(i + index * 11) % slots.length]].count++;
    }
    return { id, name, district, description, latitude, longitude, city: 'İstanbul',
      status: 'active', inventory, stockStatus: inventory.length ? 'Dolu' : 'Boş' };
  });
}
