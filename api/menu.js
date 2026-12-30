// Vercel Node function. Accept only bounded, non-identifying menu vocabulary.
const words=new Set('spor antrenman salon gym sonra once yeni ciktim protein yuksek agirlikli bol dusuk kalori hafif az ac cok doymak doyurucu tok tutsun enerji cep uygun ucuz hesapli ekonomik butce pahali olsun oglen ogle aksam sabah kahvalti yemek ogun ara atistirmalik hizli pratik yolda tasinabilir elde yemeklik ferah sicak soguk susadim icecek bowl wrap durum sandvic salata oner ne yesem yiyebilirim istiyorum farkli alternatif tavuk hindi kofte falafel nohut'.split(' '));
const goals=['protein','light','budget','meal','portable','drink','other'];
const buckets=new Map();
function allowed(id) {
  const now=Date.now();
  const recent=(buckets.get(id)||[]).filter(time=>now-time<60000);
  if(recent.length>=6) return false;
  buckets.set(id,[...recent,now]);
  return true;
}

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const fail=status=>res.status(status).json({local:true});
  if(req.method!=='POST') return fail(405);
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) return fail(415);
  const {GEMINI_API_KEY:key,VITE_FIREBASE_API_KEY:firebase,BEE_ASSISTANT_UIDS:uids}=process.env;
  if(!key || !firebase || !uids || req.headers['x-vercel-ip-country']!=='TR') return fail(403);
  const token=/^Bearer ([\w.-]{20,4096})$/.exec(req.headers.authorization||'')?.[1];
  if(!token) return fail(401);
  const terms=req.body?.terms;
  if(!Array.isArray(terms) || !terms.length || terms.length>24 ||
     Object.keys(req.body).length!==1 || !terms.every(word=>words.has(word))) return fail(400);
  try {
    const signal=AbortSignal.timeout(5500);
    const post=(url,body,headers={})=>fetch(url,{method:'POST',redirect:'error',signal,
      headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
    const auth=await post('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(firebase),{idToken:token});
    if(!auth.ok) return fail(401);
    const user=(await auth.json()).users?.[0];
    if(!user?.localId || user.disabled || !uids.split(',').map(v=>v.trim()).includes(user.localId)) return fail(403);
    if(!allowed(user.localId)) return fail(429);
    const instruction='Choose the main preference in a Turkish food request. Consider implied needs and prioritize explicit wishes. protein = protein-rich or post workout, light = low calories, budget = low price, meal = filling main dish, portable = handheld, drink = beverage, other = unclear. Return one enum only.';
    const response=await post('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',{
      systemInstruction:{parts:[{text:instruction}]},
      contents:[{role:'user',parts:[{text:terms.join(' ')}]}],
      generationConfig:{responseMimeType:'text/x.enum',responseSchema:{type:'STRING',enum:goals},maxOutputTokens:256}
    },{'x-goog-api-key':key});
    if(!response.ok) return fail(response.status===429?429:503);
    const candidate=(await response.json()).candidates?.[0];
    const goal=candidate?.content?.parts?.find(p=>!p.thought && p.text)?.text.trim();
    if(candidate?.finishReason!=='STOP'||!goals.includes(goal)) return fail(502);
    return res.status(200).json({goal});
  } catch { return fail(503); }
}
