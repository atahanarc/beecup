import Perks from '../components/Perks';
import Promo from '../components/Promo';
import Invitations from '../components/Invitations';
import {mobileNumber,phoneHelp,requestClosure,confirmation} from '../services/account';
import EmailStatus from '../components/EmailStatus';
import StarHistory from '../components/StarHistory';
import React from 'react';
import {db} from '../firebase';
import {onSnapshot,doc,updateDoc} from 'firebase/firestore';
import { ArrowLeft, Gift, History, Trash2, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppContext, auth } from '../context/AppContext';
import {signOut} from 'firebase/auth';

const Profile = () => {
    const { user } = useAppContext();
    const navigate = useNavigate();
    const [stars,setStars] = React.useState(null);
    const uid=user?.uid;
    const [contact,setContact]=React.useState(null);
    const [draft,setDraft]=React.useState(null);
    const [busy,setBusy]=React.useState(false);
    React.useEffect(()=>{
        setStars(null);setContact(null);setDraft(null);
        if (!uid) return;
        return onSnapshot(doc(db,'users',uid),snap=>{
            setContact(snap.exists()?{uid,phone:snap.data().phone || ''}:null);
            const value=snap.data()?.points;
            setStars(Number.isSafeInteger(value) ? {uid,value} : null);
        },()=>{setStars(null);setContact(null);});
    },[uid]);

    const savePhone=async()=>{
        if(auth.currentUser?.uid!==uid || draft?.uid!==uid || busy) return;
        const phone=mobileNumber(draft.phone);
        if(phone===null) return window.alert(phoneHelp);
        setBusy(true);
        try {
            await updateDoc(doc(db,'users',uid),{phone,...(phone?{}:{allowSms:false})});
            setDraft(null);
            window.alert('İletişim bilgilerin güncellendi.');
        }catch{window.alert('Telefon kaydedilemedi. Tekrar dene.');}
        finally{setBusy(false);}
    };
    const handleDeleteAccount=async()=>{
        const account=auth.currentUser;
        if(!account || account.uid!==uid || busy || !window.confirm(confirmation)) return;
        setBusy(true);
        try{
            const error=await requestClosure('/api/account',()=>account.getIdToken(true),()=>auth.currentUser===account);
            if(error) return window.alert(error);
            if(auth.currentUser===account) await signOut(auth);
            window.alert('Hesabın silindi.');
            navigate('/');
        }finally{setBusy(false);}
    };

    return (
        <div className="min-h-screen bg-[#F7F9F4] pt-8 pb-20">
            <div className="max-w-4xl mx-auto px-6">
                
                <button 
                    onClick={() => navigate('/')} 
                    className="flex items-center gap-2 text-gray-500 hover:text-[#4F772D] font-bold mb-6 transition-colors group"
                >
                    <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform"/> Ana Sayfaya Dön
                </button>

                {/* Kullanıcı Kartı */}
                <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100 mb-8 flex flex-col md:flex-row items-center gap-6">
                    <div className="w-20 h-20 bg-[#ECF39E] rounded-full flex items-center justify-center text-[#4F772D] font-bold text-3xl font-serif">
                        {user?.displayName ? user.displayName.charAt(0).toUpperCase() : "U"}
                    </div>
                    <div className="flex-1 text-center md:text-left">
                        <h1 className="text-2xl font-bold text-[#132A13]">Hoş Geldin, {user?.displayName || "Misafir"}</h1>
                        <p className="text-gray-500">{user?.email}</p>
                    </div>
                    <div className="bg-[#132A13] text-white px-6 py-4 rounded-xl shadow-lg flex items-center gap-3">
                        <Gift size={20} className="text-[#ECF39E]"/>
                        <div>
                            <div className="text-[10px] text-white/60 uppercase font-bold tracking-wider">BeeCup Yıldız</div>
                            <div className="text-xl font-bold">{stars && stars.uid===uid ? stars.value : '—'} ★</div>
                        </div>
                    </div>
                </div>
                
                {uid && auth.currentUser?.uid===uid && <EmailStatus key={uid} account={auth.currentUser}/>}
                {uid && contact?.uid===uid && <section className="bg-white rounded-3xl mb-8 p-6">
                  <label className="block font-bold mb-3" htmlFor="contact-phone">Cep telefonu</label>
                  <div className="flex flex-wrap gap-3">
                    <input id="contact-phone" type="tel" autoComplete="tel" placeholder="05XX XXX XX XX"
                      className="border p-3 rounded-xl min-w-0 flex-1" disabled={busy}
                      value={draft?.uid===uid?draft.phone:contact.phone}
                      onChange={e=>setDraft({uid,phone:e.target.value})}/>
                    <button className="rounded-xl bg-[#36571F] text-white px-5 py-3 disabled:opacity-50" disabled={busy || draft?.uid!==uid} onClick={savePhone}>Kaydet</button>
                  </div>
                </section>}
                {uid && <Perks key={'perks-'+uid} uid={uid}/>}
                {uid && <Promo key={'promo-'+uid} uid={uid}/>}
                {uid && <Invitations key={'invite-'+uid} uid={uid}/>}
                {uid && <StarHistory key={'history-'+uid} uid={uid}/>}
                {/* Sipariş Geçmişi */}
                <div className="bg-white p-12 rounded-[2rem] border border-gray-100 text-center mb-8">
                    <History size={32} className="mx-auto text-gray-300 mb-4"/>
                    <h3 className="text-xl font-bold text-[#132A13] mb-2">Sipariş Geçmişi</h3>
                    <p className="text-gray-500 max-w-md mx-auto">Geçmiş siparişlerinizi BeeCup mobil uygulamasından görüntüleyebilirsiniz.</p>
                </div>

                {/* HESAP SİLME BÖLÜMÜ (Tehlikeli Bölge) */}
                <div className="border-t border-gray-200 pt-8 mt-8">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <AlertTriangle size={20} className="text-red-500"/> Tehlikeli Bölge
                    </h3>
                    <div className="bg-red-50 border border-red-100 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="text-center md:text-left">
                            <p className="font-bold text-red-800">Hesabımı Sil</p>
                            <p className="text-xs text-red-600 mt-1">Bu işlem geri alınamaz. Yıldızlarına erişimini kaybedersin.</p>
                        </div>
                        <button 
                            disabled={busy || !uid} onClick={handleDeleteAccount}
                            className="bg-white border border-red-200 text-red-600 px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-red-600 hover:text-white transition-all flex items-center gap-2"
                        >
                            <Trash2 size={16}/> Hesabı Sil
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Profile;