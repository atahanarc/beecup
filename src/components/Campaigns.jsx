import React,{useState,useEffect} from 'react';
import {auth} from '../firebase';
import {promoRequest,promoError} from '../services/usePromo';

const time=n=>new Date(n).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'});
const button='rounded-xl bg-[#315D30] text-white px-4 py-3 disabled:opacity-50';
const fields=[['code','Kod (6–32 karakter, A–Z, 0–9 veya tire)','text'],['stars','Kişi başına yıldız','number'],
  ['limit','Toplam kullanım sınırı','number'],['start','Başlangıç','datetime-local'],['end','Bitiş','datetime-local']];
export default function Campaigns(){
  const [birthday,setBirthday]=useState(null);
  const [rows,setRows]=useState([]);
  const [busy,wait]=useState(false);
  const [message,note]=useState('');
  async function run(change){
    if(busy)return;
    wait(true);note('');
    const uid=auth.currentUser?.uid;
    try{
      if(change)await promoRequest(auth,uid,'',change);
      const result=await promoRequest(auth,uid,'',{action:'list'});
      setRows(result.items);setBirthday(result.birthday);
      if(change)note(change.action==='create'?'Kampanya kapalı olarak kaydedildi.':'Durum güncellendi.');
    }catch(e){note(promoError(e));}finally{wait(false);}
  }
  useEffect(()=>{void run();},[]);
  function submit(event){
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    const start=Date.parse(values.start+'+03:00'),end=Date.parse(values.end+'+03:00');
    if(!(end>start && end>Date.now()))return note('Bitiş zamanı hem başlangıçtan hem de şu andan sonra olmalı.');
    void run({action:'create',minimum:Number(values.minimum),code:values.code,stars:Number(values.stars),limit:Number(values.limit),start,end});
  }
  return <section className="bg-white rounded-3xl p-6">
    <h2 className="font-bold text-xl">Yıldız kampanyaları</h2>
    <p className="my-3">Saatler İstanbul saatidir. Her doğrulanmış hesap kodu bir kez kullanabilir. Kaydedilen kodun koşulları sabit kalır.</p>
    <form className="grid gap-4 md:grid-cols-3" onSubmit={submit}>
      <label className="grid gap-1">Üyelik
        <select name="minimum" className="border rounded-xl p-3">
          <option value="0">Tüm üyeler</option><option value="5">Çiçek ve Petek · 5+ sipariş</option>
          <option value="15">Petek · 15+ sipariş</option>
        </select>
      </label>
      {fields.map(([name,label,type])=><label key={name} className="grid gap-1">{label}
        <input required name={name} type={type} min={type==='number'?1:undefined}
          pattern={name==='code'?'[A-Za-z0-9\\-]{6,32}':undefined} className="rounded-xl min-w-0 border p-3"/>
      </label>)}
      <button disabled={busy} className={button}>Kapalı olarak kaydet</button>
    </form>
    {birthday && <form className="mt-6 border-t pt-4 grid gap-3" onSubmit={e=>{
      e.preventDefault();
      const stars=Number(new FormData(e.currentTarget).get('stars'));
      void run({action:'birthdaySettings',enabled:!birthday.enabled,stars});
    }}>
      <h3 className="font-bold">Doğum günü hediyesi · {birthday.enabled?birthday.stars+' yıldız':'Kapalı'}</h3>
      <p>E-postası doğrulanmış her üye, beyan ettiği doğum gününde yılda bir kez hediyesini alabilir. 29 Şubat doğumlular kısa yıllarda 28 Şubat’ta alabilir.</p>
      {!birthday.enabled && <label>Hediye yıldız sayısı
        <input className="border rounded-xl p-3 ml-2" required name="stars" type="number" min="1" step="1"/>
      </label>}
      <button className={button} disabled={busy}>{birthday.enabled?'Doğum günü hediyesini kapat':'Doğum günü hediyesini etkinleştir'}</button>
    </form>}
    <p className="py-3" role="status">{message}</p>
    <button disabled={busy} className="font-bold underline py-2" onClick={()=>run()}>Listeyi yenile</button>
    {rows.map(row=><article key={row.code} className="border-t py-4 grid gap-2">
      <strong className="break-all">{row.code} · {row.stars} yıldız · {row.minimum===15?'Petek':row.minimum===5?'Çiçek ve Petek':'Tüm üyeler'}</strong>
      <p>{time(row.start)} – {time(row.end)}</p>
      <p>{row.used}/{row.limit} kullanım · En fazla {row.stars*row.limit} yıldız</p>
      <p>{!row.enabled?'Kapalı':row.end<=Date.now()?'Sona erdi':row.used>=row.limit?'Tükendi':row.start>Date.now()?'Planlandı':'Aktif'}</p>
      <label className="flex items-center gap-2">
        <input type="checkbox" disabled={busy} checked={row.featured===true}
          onChange={e=>run({action:'feature',code:row.code,enabled:e.target.checked})}/>
        Aktifken kodu mobil ana sayfada e-postası doğrulanmış üyelere göster
      </label>
      <button className={button} disabled={busy || (!row.enabled && (row.end<=Date.now() || row.used>=row.limit))}
        onClick={()=>run({action:'toggle',code:row.code,enabled:!row.enabled})}>{row.enabled?'Durdur':'Etkinleştir'}</button>
    </article>)}
  </section>;
}
