import React from 'react';
import {auth} from '../context/AppContext';
import {useInvite} from '../services/useInvite';

export default function Invitations({uid}){
  const {summary,message,busy,run,text}=useInvite(auth,uid,'');
  const [code,edit]=React.useState('');
  const [notice,setNotice]=React.useState('');
  const button='rounded-xl bg-[#315D30] text-white px-4 py-3 disabled:opacity-50';
  async function share(){
    setNotice('');
    try{
      if(navigator.share) await navigator.share({text});
      else {await navigator.clipboard.writeText(text);setNotice('Davet kopyalandı.');}
    }catch(error){if(error.name!=='AbortError')setNotice(text);}
  }
  return <details className="bg-white rounded-3xl p-6 mb-8" onToggle={e=>{if(e.currentTarget.open)run();}}>
    <summary className="cursor-pointer font-bold text-[#173C29]">Davet et ve 5 yıldız kazan</summary>
    <div className="grid gap-3 mt-4">
      {summary && <>
        <p>İkiniz de telefonunuzu SMS ile doğruladıktan sonra yeni üye olan arkadaşın e-postasını doğrulayıp kodunu kullandığında ikiniz de 5 yıldız kazanırsınız. Arkadaşının üyelik hediyesiyle birlikte toplam 10 yıldızı olur.</p>
        <p>Kodun <strong>{summary.code}</strong> · Kabul edilen davetler {summary.count}</p>
        <button className={button} onClick={share}>Kodumu paylaş</button>
        <p role="status" className="break-words">{notice}</p>
        {!summary.accepted && <form className="grid gap-3" onSubmit={e=>{e.preventDefault();run(code);}}>
          <label htmlFor="invite">Üyeliğinden önce oluşturulmuş bir davet kodunu bir kez kullanabilirsin.</label>
          <input id="invite" className="border rounded-xl p-3 min-w-0" placeholder="Davet kodu" maxLength={12}
            value={code} onChange={e=>edit(e.target.value)}/>
          <button className={button} disabled={busy}>Daveti kabul et</button>
        </form>}
      </>}
      <p role="status">{message}</p>
      <button disabled={busy} onClick={()=>run()}>{busy?'Kontrol ediliyor…':'Davetleri yenile'}</button>
    </div>
  </details>;
}
