import { guideReply } from './guide.js';
// Chat questions are handled locally against the public menu.
let menu = null;
const listeners = new Set();
export function subscribeMenu(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const getMenu = () => menu;
export function setMenu(items) {
  menu = items === null ? null : items
    .filter(p => typeof p?.name === 'string' && p.name.trim())
    .map(({ id, name, price, desc, cat, kcal, macros }) => ({
      ...(typeof id === "string" && {id}), name, price, desc, cat: cat === 'Wrapaaa' ? 'Wrap' : cat,
      ...(['number','string'].includes(typeof kcal) && {kcal}),
      ...(['number','string'].includes(typeof macros?.protein) && {macros:{protein: macros.protein}})
    }));
  for (const listener of listeners) listener();
}

const normalize = text => String(text ?? '').toLocaleLowerCase('tr-TR')
  .replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

const help = 'Bir ürün adı yazarsan menüdeki fiyatını ve açıklamasını gösterebilirim. Örneğin “Chicken & Rice” veya “Sezar Tavuk”.';
function label(p) {
  const value = String(p.price ?? '').trim();
  return p.name + (/^\d+([.,]\d+)?$/.test(value) ? ' · ' + value + ' TL' : ' · Fiyat belirtilmemiş');
}

export function answer(question, items) {
  const guided = guideReply(question, items);
  if (guided) return guided;
  const q = normalize(question);
  if (/alerj|allerj|gluten|laktoz|intolerans|guvenli mi|yiyebilir|capraz bulas/.test(q))
    return 'Menü açıklaması alerjenleri veya çapraz bulaşma riskini doğrulamaz. Ürün etiketini kontrol et ve gerekirse info@beecupco.com adresinden bilgi al.';
  if (/kalori|protein|makro|besin deger|karbonhidrat|kcal/.test(q))
    return 'Menüde doğrulanmış besin değerleri yok. Lütfen ürün etiketine bak.';
  if (/stok|lokasyon|sube|nerede|otomat|konum|en yakin/.test(q))
    return 'Konum ve stok bilgisi için BeeBul bölümüne bakabilirsin.';
  if (/iletisim|e posta|mail|ulasabil/.test(q)) return 'Bize info@beecupco.com adresinden ulaşabilirsin.';
  if (!q || /^(selam|merhaba|hey|naber)$/.test(q)) return help;
  if (items?.length === 0) return 'Menü şu anda kullanılamıyor. Lütfen daha sonra tekrar dene.';
  if (!items?.length) return 'Menü verisi henüz gelmedi. Menü açıldığında sorunu tekrar değerlendiririm.';
  const words = new Set(q.split(' '));
  const matches = items.map(p => {
    const name = normalize(p.name);
    const tokens = name.split(' ').filter(t => t.length > 1 && t !== 've');
    const hits = tokens.filter(t => words.has(t)).length;
    const specific = tokens.some(t => words.has(t) && !['bowl', 'salata', 'wrap', 'sandvic'].includes(t));
    const exact = name && (' ' + q + ' ').includes(' ' + name + ' ');
    const category = normalize(p.cat);
    const byCategory = category && (words.has(category) || words.has(category + 'lar') || words.has(category + 'ler'));
    return { p, score: exact ? 100 + tokens.length : specific ? hits + 1 : byCategory ? 1 : 0 };
  });
  const best = Math.max(0, ...matches.map(m => m.score));
  if (!best) return help;
  const results = matches.filter(m => m.score === best).map(m => m.p);
  if (results.length > 1) return 'Eşleşen ürünler\n' + results.slice(0, 5).map(label).join('\n') +
    (results.length > 5 ? '\nDiğer seçenekler için menüye bakabilirsin.' : '');
  const p = results[0];
  return label(p) + '\n' + (p.desc || 'Menüde açıklama bulunmuyor.');
}
