import {perks} from './perks.js';
import {movement} from './stars.js';

const positive=n=>Number.isSafeInteger(n) && n>0;
const valid=({stars,limit,start,end})=>positive(stars) && positive(limit) &&
  Number.isSafeInteger(stars*limit) && positive(start) && end>start && positive(end) && end<=8640000000000000;

export async function promo(db,auth,token,input,clock=Date.now){
  let user;
  try {user=await auth.verifyIdToken(token,true);} catch{return {status:'session'};}
  if(!user?.uid || !/^[\w-]{1,128}$/.test(user.uid) || user.email_verified!==true) return {status:'verify'};
  const {action,stars,limit,start,end,enabled}=input||{};
  if(['perks','birthday','saveBirthDate'].includes(action))return perks(db,user.uid,input,clock);
  if(action!=='redeem' && user.email!=='info@beecupco.com') return {status:'denied'};
  if(action==='birthdaySettings'){
    if(typeof enabled!=='boolean' || (enabled && !positive(stars)))return {status:'invalid'};
    await db.doc('settings/birthday').set({enabled,stars:enabled?stars:0});
    return {status:'ok'};
  }
  const campaigns=db.collection('promotions');
  if(action==='list'){
    const snap=await campaigns.orderBy('created','desc').get();
    return {status:'ok',birthday:(await db.doc('settings/birthday').get()).data()||{enabled:false},items:snap.docs.map(d=>({code:d.id,...d.data()}))};
  }
  const code=typeof input.code==='string'?input.code.trim().toUpperCase():'';
  if(!/^[A-Z0-9-]{6,32}$/.test(code))return {status:'invalid'};
  const ref=campaigns.doc(code);
  return db.runTransaction(async tx=>{
    const now=clock();
    if(action==='create'){
      if(!valid({stars,limit,start,end}) || end<=now)return {status:'invalid'};
      if((await tx.get(ref)).exists)return {status:'exists'};
      tx.create(ref,{stars,limit,start,end,enabled:false,used:0,created:now});
      return {status:'ok'};
    }
    if(action==='toggle' && typeof enabled==='boolean'){
      if(!(await tx.get(ref)).exists)return {status:'invalid'};
      tx.update(ref,{enabled});
      return {status:'ok'};
    }
    if(action!=='redeem')return {status:'invalid'};
    const profile=db.doc('users/'+user.uid);
    const throttle=profile.collection('private').doc('promoAttempts');
    const [member,closing,attempts]=await tx.getAll(profile,db.doc('accountClosures/'+user.uid),throttle);
    if(!member.exists || closing.exists)return {status:'session'};
    const previous=attempts.data();
    const window=previous && now<previous.until?previous:{until:now+60000,count:0};
    if(window.count>=6)return {status:'slow'};
    const award=profile.collection('starAwards').doc('promo_'+code);
    const [campaign,prior]=await tx.getAll(ref,award);
    if(prior.exists)return {status:'used'};
    const c=campaign.data();
    tx.set(throttle,{...window,count:window.count+1});
    if(!c || !valid(c) || c.enabled!==true || now<c.start || now>=c.end ||
      !Number.isSafeInteger(c.used) || c.used<0 || c.used>=c.limit)return {status:'inactive'};
    const points=member.data().points;
    if(!Number.isSafeInteger(points) || points<0 || !Number.isSafeInteger(points+c.stars))throw Error('points');
    tx.update(ref,{used:c.used+1});
    tx.update(profile,{points:points+c.stars});
    tx.create(award,{kind:'promo',delta:c.stars,createdAt:new Date(now)});
    movement(tx,profile,award.id,'promo',c.stars,now);
    return {status:'ok',stars:c.stars};
  });
}
