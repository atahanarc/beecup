import React,{useState} from 'react';
import {auth} from '../firebase';
import {usePerks} from '../services/usePerks';

function Content({uid}){
  const p=usePerks(auth,uid,'');
  return <div className="grid gap-3 mt-4">
    {p.level && <div className="rounded-2xl bg-[#FFF1CA] text-[#193C29] p-4">
      <strong>{p.level.name} · {p.level.orders} ücretli teslimat</strong><p>{p.progress}</p>
    </div>}
    <div className="grid gap-2 sm:grid-cols-2">
      {p.data?.badges.map(b=>{
        const earned=b.count>=b.goal;
        return <div key={b.name} className={'p-4 rounded-2xl '+(earned?'bg-[#193C29] text-white':'bg-[#F2F5EE] text-[#193C29]')}>
          <strong>{earned?'★ ':'☆ '}{b.name}</strong>
          <p className="text-sm">{earned?'Kazandın · ':''}{Math.min(b.count,b.goal)}/{b.goal} {b.unit}</p>
        </div>;
      })}
    </div>
    {p.summary && <p>{p.summary}</p>}
    {p.action==='saveBirthDate' && <input aria-label="Doğum tarihi" className="rounded-xl p-3 border" placeholder="GG.AA.YYYY"
      maxLength={10} value={p.date} disabled={p.busy} onChange={e=>p.edit(e.target.value)}/>}
    <p role="status">{p.message}</p>
    <button type="button" className="rounded-xl bg-[#315D30] text-white py-3" disabled={p.busy} onClick={()=>p.run(p.action)}>{p.label}</button>
  </div>;
}
export default function Perks({uid}){
  const [open,toggle]=useState(false);
  return <details onToggle={e=>toggle(e.currentTarget.open)} className="bg-white rounded-3xl p-6 mb-8">
    <summary className="font-bold cursor-pointer">Rozetlerim ve hediyelerim</summary>
    {open && <Content uid={uid}/>}
  </details>;
}
