import React from 'react';
import {auth} from '../firebase';
import {usePromo} from '../services/usePromo';

export default function Promo({uid}){
  const p=usePromo(auth,uid,'');
  return <form className="bg-white rounded-3xl p-6 mb-8 grid gap-3" onSubmit={e=>{e.preventDefault();p.redeem();}}>
    <label htmlFor="promo-code" className="font-bold">Promosyon kodu</label>
    <input id="promo-code" className="border rounded-xl p-3 min-w-0" placeholder="Kodunu gir" disabled={p.busy}
      value={p.code} onChange={e=>p.edit(e.target.value)}/>
    <button className="bg-[#315D30] text-white p-3 rounded-xl" disabled={p.busy}>{p.busy?'Kontrol ediliyor…':'Kodu kullan'}</button>
    <p role="status">{p.message}</p>
  </form>;
}
