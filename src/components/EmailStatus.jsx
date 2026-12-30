import React,{useEffect} from 'react';
import {useVerification} from '../services/useVerification';

export default function EmailStatus({account}){
  const {busy,verified,seconds,run,message}=useVerification(account);
  useEffect(()=>{
    if(verified) return;
    const check=()=>{if(!document.hidden) void run('resume');};
    check();
    window.addEventListener('focus',check);
    document.addEventListener('visibilitychange',check);
    return ()=>{
      window.removeEventListener('focus',check);
      document.removeEventListener('visibilitychange',check);
    };
  },[run,verified]);
  if(verified) return <p className="text-[#36571F] mb-6">✓ E-posta doğrulandı</p>;
  return <section className="bg-white rounded-3xl p-6 mb-8">
    <h2 className="text-xl font-bold text-[#132A13]">E-postanı doğrula</h2>
    <p role="status" className="my-2 text-gray-600">{message || 'E-postana gelen bağlantıyı açıp buradan kontrol edebilirsin.'}</p>
    <div className="flex flex-wrap gap-5 text-[#36571F] font-bold">
      <button disabled={busy || seconds>0} className="py-3 disabled:text-gray-500" onClick={()=>run('send')}>
        {seconds ? 'Tekrar gönder ('+seconds+' sn)' : 'Bağlantı gönder'}
      </button>
      <button disabled={busy} className="py-3" onClick={()=>run('check')}>{busy?'İşlem sürüyor…':'Kontrol et'}</button>
    </div>
  </section>;
}
