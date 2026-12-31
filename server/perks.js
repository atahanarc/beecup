import {membership} from './membership.js';
import {movement} from './stars.js';

const istanbul=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'});
function validDate(value,today){
  if(typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value<'0001-01-01' || value>=today)return false;
  const d=new Date(value);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===value;
}
function anniversary(date,year){
  const day=year+date.slice(4);
  return new Date(day).getUTCMonth()===2 && date.endsWith('-02-29')?year+'-02-28':day;
}
async function badges(profile){
  const count=async kind=>(await profile.collection('starAwards').where('kind','==',kind).count().get()).data().count;
  const [orders,loads,invites]=await Promise.all(['order','topup','inviteSent'].map(count));
  return {membership:membership(orders),badges:[
    {name:'İlk Adım',unit:'sipariş',count:orders,goal:1},
    {name:'İlk Yükleme',unit:'yükleme',count:loads,goal:1},
    {name:'BeeCup Elçisi',unit:'kabul edilen davet',count:invites,goal:5},
    {name:'Müdavim',unit:'sipariş',count:orders,goal:50}
  ]};
}

export async function perks(db,uid,input,clock){
  const profile=db.doc('users/'+uid);
  const result=await db.runTransaction(async tx=>{
    const now=clock(),today=istanbul.format(now),year=today.slice(0,4);
    const award=profile.collection('starAwards').doc('birthday_'+year);
    const [member,closing,settings,prior]=await tx.getAll(profile,db.doc('accountClosures/'+uid),db.doc('settings/birthday'),award);
    if(!member.exists || closing.exists)return {status:'session'};
    const {enabled,stars}=settings.data()||{};
    const active=enabled===true && Number.isSafeInteger(stars) && stars>0;
    const {birthDate,points}=member.data();
    // Legacy calendar selections used midnight UTC. Other timestamps were form defaults.
    let date=typeof birthDate==='string'?birthDate.replace(/T00:00:00\.000Z$/,''):'';
    if(!validDate(date,today))date='';
    if(input.action==='saveBirthDate'){
      if(!active || date || !validDate(input.birthDate,today))return {status:'date'};
      date=input.birthDate;
      tx.update(profile,{birthDate:date});
    }
    let state=!active?'off':prior.exists?'claimed':!date?'missing':anniversary(date,year)===today?'ready':'waiting';
    if(input.action==='birthday'){
      if(member.data().smsRewardsVerified!==true)return {status:'sms_required'};
      if(state!=='ready')return {status:prior.exists?'claimed':'unavailable'};
      if(!Number.isSafeInteger(points) || points<0 || !Number.isSafeInteger(points+stars))throw Error('points');
      tx.update(profile,{points:points+stars});
      tx.create(award,{kind:'birthday',delta:stars,createdAt:new Date(now)});
      movement(tx,profile,award.id,'birthday',stars,now);
      state='claimed';
    }
    return {status:'ok',birthday:{state,year,stars:active?stars:0}};
  });
  if(result.status==='ok')Object.assign(result,await badges(profile));
  return result;
}
