import React, { useState } from 'react';
import { GoogleAuthProvider, reauthenticateWithPopup } from 'firebase/auth';
import { auth } from '../firebase';
import { readReport } from '../services/reports';
import { BarChart3, ExternalLink } from 'lucide-react';

function Ranking({title,rows}) {
  return <section className="min-w-0 bg-white border border-stone-200 p-5 rounded-2xl">
    <h3 className="font-bold mb-4">{title}</h3>
    {!rows.length ? <p className="text-sm text-stone-500">Bu dönem için kayıt yok.</p> :
    <ol className="space-y-3">{rows.map(({label,count})=><li key={label}>
      <div className="flex justify-between gap-3 text-sm"><span className="truncate" title={label}>{label}</span><strong>{count.toLocaleString('tr-TR')}</strong></div>
      <div className="mt-1.5 h-2 rounded-full bg-[#eff3e8]"><div className="h-full bg-[#4f772d] rounded-full" style={{width:count/Math.max(1,rows[0].count)*100+'%'}}/></div>
    </li>)}</ol>}
  </section>;
}

export default function Insights({products, locations}) {
  const [days,setDays]=useState(7);
  const [property,setProperty]=useState(import.meta.env.VITE_GA_PROPERTY_ID || '');
  const [report,setReport]=useState(null);
  const [state,setState]=useState('idle');
  const [error,setError]=useState('');
  const waiting=state==='pending';
  const categories = new Map();
  products.forEach(p=>{const cat=p.cat==='Wrapaaa'?'Wrap':p.cat||'Diğer';categories.set(cat,(categories.get(cat)||0)+1);});
  const inventory = locations.filter(l=>l.inventory && Object.keys(l.inventory).length);
  const counts = inventory.map(l=>({label:l.name,count:Object.values(l.inventory).reduce((sum,n)=>sum+(Number(n)>0?Number(n):0),0)}));
  const sort = list => list.sort((a,b)=>b.count-a.count);
  async function connect(e) {
    e.preventDefault();
    if (!auth.currentUser || waiting) return;
    setState('pending');setError('');setReport(null);
    try {
      const provider=new GoogleAuthProvider();
      provider.addScope('https://www.googleapis.com/auth/analytics.readonly');
      provider.setCustomParameters({prompt:'select_account'});
      const result=await reauthenticateWithPopup(auth.currentUser,provider);
      const credential=GoogleAuthProvider.credentialFromResult(result);
      setReport(await readReport(property,days,credential?.accessToken));
    } catch (err) {
      setError(err.message==='report'
        ? 'Rapor alınamadı. Mülk numarasını, bu hesabın okuma iznini ve Analytics Data API ayarını kontrol et.'
        : 'Google bağlantısı tamamlanmadı. Yönetici hesabınla tekrar deneyebilirsin.');
    } finally {setState('idle');}
  }
  return <div className="space-y-5 text-[#132A13]">
    <section className="bg-[#132a13] rounded-2xl text-white p-5 sm:p-7">
      <div className="flex gap-3 items-center mb-3"><BarChart3 size={24} className="text-[#ECF39E]"/><h2 className="font-bold text-xl">Ziyaretçi ve ürün ilgisi</h2></div>
      <p className="text-sm text-white/80">Google Analytics 4 mülkünün sayısal kimliğini gir. Raporu okumak için yönetici hesabını doğrula.</p>
      <form onSubmit={connect} className="flex flex-wrap mt-5 gap-3">
        <input value={property} disabled={waiting} onChange={e=>{setProperty(e.target.value.trim());setReport(null);setError('');}}
          className="bg-white text-[#132A13] px-4 py-3 rounded-xl min-w-0 w-full sm:w-56" inputMode="numeric" required pattern="[0-9]{4,15}" placeholder="GA4 mülk numarası" aria-label="GA4 mülk numarası"/>
        <select aria-label="Tarih aralığı" className="bg-white text-[#132A13] p-3 rounded-xl" value={days} disabled={waiting} onChange={e=>{setDays(Number(e.target.value));setReport(null);}}>
          <option value={7}>Son 7 gün</option><option value={28}>Son 28 gün</option>
        </select>
        <button disabled={waiting} className="bg-[#ecf39e] text-[#132A13] rounded-xl px-5 py-3 font-bold">{waiting?'Bağlanıyor…':'Raporu getir'}</button>
      </form>
      <p role="status" className="mt-3 text-sm text-[#ecf39e]">{error || (report ? 'Son '+days+' gün · '+report.visitors.toLocaleString('tr-TR')+' ziyaretçi · '+report.views.toLocaleString('tr-TR')+' görüntüleme' : 'Google Analytics raporu henüz alınmadı.')}</p>
      <a className="inline-flex items-center gap-2 mt-3 text-sm underline" href="https://analytics.google.com/" target="_blank" rel="noopener noreferrer">Analytics’i aç <ExternalLink size={14}/></a>
    </section>
    {report && <div className="grid md:grid-cols-2 gap-4">
      <Ranking title="Ürün görüntülemeleri" rows={report.products}/>
      <Ranking title="Konum seçimleri" rows={report.venues}/>
      <Ranking title="Yol tarifi tıklamaları" rows={report.routes}/>
      <Ranking title="Yoğun saatler" rows={report.hours}/>
    </div>}
    <h2 className="font-bold text-xl pt-2">Menü ve kayıtlı stoklar</h2>
    <div className="grid md:grid-cols-2 gap-4">
      <Ranking title={'Kategori başına ürün · '+products.length+' ürün'} rows={sort([...categories].map(([label,count])=>({label,count})))}/>
      <Ranking title="Konum başına stok adedi" rows={sort(counts)}/>
    </div>
  </div>;
}
