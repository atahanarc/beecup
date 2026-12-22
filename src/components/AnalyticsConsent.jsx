import React, { useState } from 'react';
import { configured, preference, setPreference } from '../services/metrics';

export default function AnalyticsConsent() {
  const [status,setStatus] = useState(preference);
  const [open, setOpen] = useState(!status);
  if (!configured) return null;
  function decide(value) {
    setPreference(value);
    setStatus(preference()); setOpen(false);
    if (!value && status === 'yes') window.location.reload();
  }
  return <section className="max-w-7xl mx-auto mt-8 px-6 text-sm">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}
      className="underline underline-offset-4 text-white">Analiz tercihleri{status ? (status==='yes' ? ' · Açık' : ' · Kapalı') : ''}</button>
    {open && <div className="flex flex-wrap items-center justify-between gap-4 mt-3 pt-4 border-t border-white/20">
      <p className="max-w-2xl text-white/90">İzin verirsen Google Analytics çerezleriyle sayfa ziyaretlerini, ürünlere ilgiyi ve yol tarifi tıklamalarını ölçeriz. Seçimini buradan değiştirebilirsin.</p>
      <div className="flex flex-wrap gap-2">{[[false,'Reddet'],[true,'İzin ver']].map(([value,text])=>
        <button type="button" key={text} className="px-5 py-2 border border-white/60 rounded-full hover:bg-white hover:text-[#132A13]" onClick={()=>decide(value)}>{text}</button>)}</div>
    </div>}
  </section>;
}
