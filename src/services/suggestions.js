import { mealType } from './guide.js';
// Only an index is accepted from the model. It never writes product copy,
// stock levels, prices, health claims or customer-facing free text.
export async function recommend(items, rank) {
  const menu = items.filter(p => typeof p.name==='string' && p.name.trim()
    && /^\d+(?:[.,]\d{1,2})?$/.test(String(p.price)) && ['bowl','salata','wrap','sandvic'].includes(mealType(p)))
    .slice(0,32);
  if (!menu.length) return 'Menüde fiyatı kayıtlı ana öğün bulamadım.';
  const format = p => p.name+' · '+p.price+' TL';
  const local = ()=>{
    const amount = p => Number(String(p.price).replace(',','.'));
    const sorted = [...menu].sort((a,b)=>amount(a)-amount(b));
    const picks = ['bowl','salata','wrap'].map(kind=>sorted.find(p=>mealType(p)===kind)).filter(Boolean);
    return 'Menüden önerim\n'+(picks.length ? picks : sorted.slice(0,1)).map(format).join('\n');
  };
  if (!rank) return local();
  try {
    const fields=menu.map(({name,cat,price},index)=>[index,name.slice(0,80),String(cat||'').slice(0,30),price]);
    const response = await rank(fields);
    if (!Array.isArray(response) || !response.length || response.length>3 ||
      !response.every(index=>Number.isInteger(index) && index>=0 && index<menu.length)) return local();
    return 'Öğle molası için\n'+[...new Set(response)].map(index=>format(menu[index])).join('\n');
  } catch { return local(); }
}
