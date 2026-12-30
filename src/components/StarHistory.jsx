import React from 'react';
import {db} from '../firebase';
import {useStarHistory} from '../services/useStarHistory';

export default function StarHistory({uid}){
  const {message,rows,again,newer,older}=useStarHistory(db,uid);
  return <section className="bg-white rounded-3xl mb-8 p-6 border border-gray-100">
    <h2 className="text-xl font-bold text-[#132A13] mb-4">Yıldız hareketlerim</h2>
    {message && <p role="status" className="text-gray-600">{message}</p>}
    <ul className="divide-y divide-gray-100">
      {rows.map(row=><li key={row.id} className="flex items-center justify-between gap-4 py-3">
        <div>{row.title}<div className="text-sm text-gray-500">{row.date}</div></div>
        <strong className={row.delta>0?'text-[#386021]':'text-[#8D401C]'}>{row.delta>0?'+':''}{row.delta} ★</strong>
      </li>)}
    </ul>
    <div className="flex gap-6 text-[#36571F] font-semibold">
      {again && <button className="py-3" onClick={again}>Tekrar dene</button>}
      {newer && <button className="py-3" onClick={newer}>Daha yeni</button>}
      {older && <button className="py-3" onClick={older}>Daha eski</button>}
    </div>
  </section>;
}
