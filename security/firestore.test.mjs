import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test, after } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, collection, getDoc, getDocs, updateDoc, deleteDoc, setDoc } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId:'demo-beecup', firestore:{
  rules:await readFile(new URL('firestore.rules', import.meta.url),'utf8'),
  host:'127.0.0.1', port:8180
}});
after(()=>env.cleanup());
const guest = env.unauthenticatedContext().firestore();
const admin = env.authenticatedContext('owner',{email:'info@beecupco.com',email_verified:true}).firestore();
const spoof = env.authenticatedContext('fake',{email:'info@beecupco.com',email_verified:false}).firestore();
const alice = env.authenticatedContext('alice',{email:'alice@example.org'}).firestore();
const bob = env.authenticatedContext('bob',{email:'bob@example.org'}).firestore();
for(const name of ['products','locations']) test(name+' is public with verified administrator writes only',async()=>{
  const path = name+'/a';
  await assertSucceeds(setDoc(doc(admin,path),{name:'Test'}));
  await assertSucceeds(getDocs(collection(guest,name)));
  await assertFails(setDoc(doc(guest,path),{name:'fake'}));
  await assertFails(deleteDoc(doc(spoof,path)));
  await assertFails(updateDoc(doc(alice,path),{inventory:{a:1}}));
  await assertSucceeds(updateDoc(doc(admin,path),{inventory:{a:2}}));
});
test('profiles are private, balance and points are protected', async()=>{
  const profile={fullName:'Alice',email:'alice@example.org',phone:'',birthDate:'2000-01-01',createdAt:new Date().toISOString(),
    allowSms:false,allowEmail:false,points:0,balance:0};
  const d=doc(alice,'users/alice');
  await assertFails(setDoc(d,{...profile,balance:100}));
  await assertFails(setDoc(d,{...profile,role:'owner'}));
  await assertFails(setDoc(d,{...profile,points:50}));
  await assertFails(setDoc(d,{...profile,points:5}));
  await assertFails(setDoc(d,{...profile,smsRewardsVerified:true}));
  await assertSucceeds(setDoc(d,profile));
  await assertFails(updateDoc(d,{smsRewardsVerified:true}));
  const {birthDate,...web}=profile;
  await assertSucceeds(setDoc(doc(bob,'users/bob'),{...web,email:'bob@example.org'}));
  await assertFails(updateDoc(d,{phone:'123'}));
  await assertSucceeds(updateDoc(d,{phone:'+905321234567'}));
  await assertFails(updateDoc(d,{points:100}));
  await assertFails(updateDoc(d,{balance:100}));
  await assertFails(getDoc(doc(bob,d.path)));
  await assertFails(getDocs(collection(guest,'users')));
  await assertFails(deleteDoc(d));
});
for(const name of ['feedback','feedbacks','office_requests']) test(name+' accepts strict submissions with no public read',async()=>{
  const data = {email:'alice@example.org',createdAt:new Date(),...(name==='office_requests'
    ? {company:'Example',contact:'Alice',phone:'5555555555',employees:'',district:''}
    : {name:'Alice',message:'Hello'})};
  await assertFails(setDoc(doc(guest,name+'/b'),{...data,extra:true}));
  await assertSucceeds(setDoc(doc(guest,name+'/a'),data));
  await assertFails(getDocs(collection(alice,name)));
  await assertFails(getDoc(doc(guest,name+'/a')));
  await assertSucceeds(getDocs(collection(admin,name)));
});
test('unlisted collections remain private',async()=>assertFails(getDocs(collection(guest,'orders'))));

import {orderService} from '../server/orders.js';
async function checkout(id,run) {
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    let time=1000;
    const service=orderService(db,{now:()=>time,ttlMs:100});
    const input={machineId:id,currency:'TRY',items:[{id,quantity:1,unitCents:3215}],amountCents:3215};
    const site=db.doc('locations/'+id);
    await site.set({status:'active',inventory:{[id]:1}});
    await db.doc('products/'+id).set({name:'Bowl',price:'32,15'});
    const payment={type:'captured',paymentId:id,currency:'TRY',amountCents:3215};
    const receipt={machineId:id,paymentId:id,type:'delivered'};
    await run({...service,input,site,payment,receipt,advance:()=>{time+=101;}});
  });
}
test('only one simultaneous reservation gets the last unit',()=>checkout('race',async({reserve,input,site})=>{
  const results=await Promise.allSettled(['one','two'].map(i=>reserve(i,i,input)));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(results.find(r=>r.status==='rejected').reason.message,'insufficient_stock');
  assert.equal((await site.get()).data().inventory.race,1);
  assert.deepEqual((await site.get()).data().reservedStock,[{id:'race',quantity:1,until:1100}]);
}));
test('public counts aggregate and release without exposing orders',()=>checkout('pool',async({reserve,transition,site,input,advance})=>{
  await site.update({inventory:{pool:2}});
  await reserve('pool1','a',input);
  await reserve('pool2','b',input);
  assert.deepEqual((await site.get()).data().reservedStock,[{id:'pool',quantity:2,until:1100}]);
  await transition('pool1',{type:'cancel',owner:'a'});
  assert.deepEqual((await site.get()).data().reservedStock,[{id:'pool',quantity:1,until:1100}]);
  advance();
  await transition('pool2',{type:'expire'});
  assert.deepEqual((await site.get()).data().reservedStock,[]);
}));
test('quote and retry checks, payment and delivery only once',()=>checkout('deliver',async({reserve,transition,input,site,payment,receipt,advance})=>{
  const item={...input.items[0],unitCents:1};
  await assert.rejects(reserve('sale','a',{...input,items:[item],amountCents:1}),/price_changed/);
  await assert.rejects(reserve('sale','a',{...input,items:[item,item],amountCents:2}),/duplicate_item/);
  const order=await reserve('sale','a',input);
  assert.deepEqual(await reserve('sale','a',input),order);
  await assert.rejects(reserve('sale','b',input),/attempt_conflict/);
  await assert.rejects(transition('sale',receipt));
  await assert.rejects(transition('sale',{...payment,amountCents:10}),/payment_mismatch/);
  assert.equal((await transition('sale',payment)).state,'paid');
  advance();
  assert.deepEqual((await site.get()).data().reservedStock,[{id:'deliver',quantity:1,until:0}]);
  await assert.rejects(reserve('another','b',input),/insufficient_stock/);
  await assert.rejects(transition('sale',{...receipt,machineId:'other'}),/machine_mismatch/);
  assert.equal((await transition('sale',receipt)).state,'delivered');
  assert.equal((await transition('sale',receipt)).state,'delivered');
  assert.equal((await transition('sale',payment)).state,'delivered');
  assert.equal((await site.get()).data().inventory.deliver,0);
  assert.deepEqual((await site.get()).data().reservedStock,[]);
}));
test('expired holds free stock, late capture needs refund and cannot take new stock',()=>checkout('late',async({reserve,transition,input,payment,advance})=>{
  await reserve('old','a',input);
  advance();
  await reserve('new','b',input);
  assert.equal((await transition('old',payment)).state,'refund_pending');
  await assert.rejects(transition('new',payment),/payment_reused/);
  await assert.rejects(reserve('third','c',input),/insufficient_stock/);
  assert.equal((await transition('old',{...payment,type:'refunded'})).state,'refunded');
}));
test('unconfirmed delivery stays locked until verified reconciliation',()=>checkout('failure',async({reserve,transition,input,receipt,payment,site})=>{
  await reserve('failed','a',input);
  await transition('failed',payment);
  assert.equal((await transition('failed',{...receipt,type:'uncertain'})).state,'review');
  await assert.rejects(reserve('second','b',input),/insufficient_stock/);
  assert.equal((await transition('failed',{...receipt,type:'none_dispensed',reconciled:true})).state,'refund_pending');
  assert.equal((await site.get()).data().inventory.failure,1);
  await reserve('second','b',input);
}));
test('cancel requires owner, closed machine rejects reservations',()=>checkout('closed',async({reserve,transition,input,site})=>{
  await reserve('cancel','a',input);
  await assert.rejects(transition('cancel',{type:'cancel',owner:'b'}),/wrong_owner/);
  assert.equal((await transition('cancel',{type:'cancel',owner:'a'})).state,'cancelled');
  await site.update({status:'maintenance'});
  await assert.rejects(reserve('after','b',input),/machine_closed/);
}));
test('clients cannot write payment or reservation records',async()=>{
  for (const collection of ['orders','machineHolds','paymentRefs']) {
    for(const client of [guest,alice,admin]){
      await assertFails(setDoc(doc(client,collection+'/private'),{state:'paid'}));
      await assertFails(getDoc(doc(client,collection+'/private')));
    }
  }
});

import {limit,orderBy,query} from 'firebase/firestore';
test('private history follows delivery, preserves names and omits payment data',()=>checkout('history',async({reserve,transition,input,site,payment,receipt})=>{
  await site.update({name:'Forum'});
  await reserve('first','alice',input);
  const path='users/alice/orderHistory/first';
  const record=doc(alice,path);
  assert.equal((await getDoc(record)).data().state,'reserved');
  await transition('first',payment);
  assert.equal((await getDoc(record)).data().state,'paid');
  await site.update({name:'Changed'});
  await transition('first',receipt);
  const list=collection(alice,'users/alice/orderHistory');
  const rows=await getDocs(query(list,orderBy('createdAt','desc'),limit(20)));
  assert.equal(rows.size,1);
  assert.deepEqual(rows.docs[0].data(),{state:'delivered',machineName:'Forum',items:[{...input.items[0],name:'Bowl'}],createdAt:1000,updatedAt:1000,expiresAt:1100,amountCents:3215});
  await assertFails(getDocs(list));
  await assertFails(updateDoc(record,{state:'refunded'}));
  await assertFails(deleteDoc(record));
  for(const other of [guest,bob,admin]){
    await assertFails(getDoc(doc(other,path)));
    await assertFails(getDocs(query(collection(other,'users/alice/orderHistory'),limit(20))));
  }
}));

import {settleStars} from '../server/stars.js';
test('welcome plus one first credit and one award per delivered order',async()=>{
  await assertFails(setDoc(doc(alice,'walletCredits/a'),{owner:'alice',state:'credited'}));
  await assertFails(setDoc(doc(alice,'users/alice/starAwards/first_topup'),{delta:10}));
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    const profile=db.doc('users/rewards');
    await profile.set({smsRewardsVerified:true,points:5});
    const base={owner:'rewards',currency:'TRY',amountCents:50000};
    for(const id of ['a','b']) await db.doc('walletCredits/'+id).set({...base,state:'credited'});
    const credit=id=>settleStars(db,'topup',id);
    assert.deepEqual((await Promise.all([credit('a'),credit('b')])).sort(),[0,10]);
    assert.equal(await credit('a'),0);
    const sale=db.doc('orders/multi');
    await sale.set({...base,state:'paid',items:[{quantity:3}]});
    await assert.rejects(settleStars(db,'order','multi'),/ineligible/);
    await sale.update({state:'delivered'});
    assert.equal(await settleStars(db,'order','multi'),1);
    assert.equal(await settleStars(db,'order','multi'),0);
    assert.equal((await profile.get()).data().points,16);
  });
});

import {creditWallet} from '../server/stars.js';
test('minimum TRY 400 on every topup, one bonus, no double credit',async()=>{
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    const profile=db.doc('users/wallet');
    await profile.set({balance:0,smsRewardsVerified:true,points:5});
    const pay=(paymentId,amountCents)=>creditWallet(db,{paymentId,amountCents,owner:'wallet',currency:'TRY'});
    await assert.rejects(pay('tiny',39999),/minimum/);
    await Promise.all([pay('first400',40000),pay('first400',40000)]);
    assert.deepEqual((await profile.get()).data(),{smsRewardsVerified:true,points:15,balance:400});
    await assert.rejects(pay('tiny2',39999),/minimum/);
    await assert.rejects(pay('first400',60000),/reused/);
    await pay('again',40001);
    const entries=(await profile.collection('starHistory').get()).docs;
    assert.equal(entries.length,1);
    assert.deepEqual(Object.keys(entries[0].data()).sort(),['createdAt','delta','kind']);
    assert.equal(entries[0].data().delta,10);
    assert.deepEqual((await profile.get()).data(),{smsRewardsVerified:true,points:15,balance:800.01});
  });
});
test('any price, one unit, no duplicate spending or bonus on reward',()=>checkout('luxury',async({reserve,transition,input,site,payment})=>{
  const db=site.firestore;
  const user=db.doc('users/redeemer');
  await user.set({points:14});
  await site.update({inventory:{luxury:2}});
  await db.doc('products/luxury').update({price:999});
  const quote={...input,reward:true,amountCents:99900,items:[{...input.items[0],unitCents:99900}]};
  await assert.rejects(reserve('low','redeemer',quote),/insufficient_stars/);
  await user.update({points:15});
  await assert.rejects(reserve('double','redeemer',{...quote,amountCents:199800,items:[{...quote.items[0],quantity:2}]}),/one_reward_item/);
  const ids=['giftA','giftB'];
  for(const id of ids) assert.equal((await reserve(id,'redeemer',quote)).amountCents,0);
  await assert.rejects(transition(ids[0],payment),/reward_no_payment/);
  const redeem={type:'redeem',owner:'redeemer',machineId:'luxury'};
  const attempts=await Promise.allSettled(ids.map(id=>transition(id,redeem)));
  assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1);
  const id=ids[attempts.findIndex(r=>r.status==='fulfilled')];
  await transition(id,redeem);
  const receipt={type:'delivered',machineId:'luxury',rewardOrderId:id};
  await transition(id,receipt);
  await transition(id,receipt);
  assert.equal((await user.get()).data().points,0);
  assert.equal((await site.get()).data().inventory.luxury,1);
  await assert.rejects(settleStars(db,'order',id),/ineligible/);
}));
test('no debit for cancellation, uncertain vend waits, confirmed failure restores stars once',()=>checkout('restore',async({reserve,transition,input,site})=>{
  const user=site.firestore.doc('users/restore');
  await user.set({points:16});
  await reserve('unused','restore',{...input,reward:true});
  await transition('unused',{type:'cancel',owner:'restore'});
  assert.equal((await user.get()).data().points,16);
  await reserve('return','restore',{...input,reward:true});
  await transition('return',{type:'redeem',owner:'restore',machineId:'restore'});
  const receipt={machineId:'restore',rewardOrderId:'return'};
  await transition('return',{...receipt,type:'uncertain'});
  assert.equal((await user.get()).data().points,1);
  for(let i=0;i<2;i++) await transition('return',{...receipt,type:'none_dispensed',reconciled:true});
  assert.equal((await user.get()).data().points,16);
  assert.equal((await site.get()).data().inventory.restore,1);
  const rows=(await user.collection('starHistory').get()).docs;
  assert.deepEqual(rows.map(d=>d.data().delta).sort((a,b)=>a-b),[-15,15]);
}));

import {writeBatch,serverTimestamp} from 'firebase/firestore';
test('history is private and signup cannot grant stars',async()=>{
  const customer=env.authenticatedContext('welcome',{email:'welcome@example.org'}).firestore();
  const path='users/welcome/starHistory/welcome';
  const entry=doc(customer,path);
  const welcome={kind:'welcome',delta:5,createdAt:serverTimestamp()};
  await assertFails(setDoc(entry,welcome));
  const signup=delta=>{
    const batch=writeBatch(customer);
    batch.set(doc(customer,'users/welcome'),{fullName:'Welcome',email:'welcome@example.org',phone:'',
      allowSms:false,allowEmail:false,points:5,balance:0,createdAt:new Date().toISOString()});
    batch.set(entry,{...welcome,delta});
    return batch.commit();
  };
  await assertFails(signup(15));
  await assertFails(signup(5));
  await env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),path),welcome));
  await assertFails(setDoc(entry,welcome));
  await assertFails(deleteDoc(entry));
  await assertFails(setDoc(doc(customer,'users/welcome/starHistory/return_fake'),{...welcome,delta:15}));
  const list=d=>query(collection(d,'users/welcome/starHistory'),orderBy('createdAt','desc'),limit(21));
  assert.equal((await getDocs(list(customer))).size,1);
  for(const d of [bob,guest,admin]) {
    await assertFails(getDoc(doc(d,path)));
    await assertFails(getDocs(list(d)));
  }
});
test('confirmed paid delivery credits exactly once even across settlement retries',()=>checkout('ledger',async({reserve,input,site,transition,payment,receipt})=>{
  const db=site.firestore;
  const profile=db.doc('users/ledger');
  await profile.set({smsRewardsVerified:true,points:5});
  await reserve('receipt','ledger',input);
  await transition('receipt',payment);
  assert.equal((await profile.get()).data().points,5);
  await transition('receipt',receipt);
  await transition('receipt',receipt);
  assert.equal(await settleStars(db,'order','receipt'),0);
  assert.equal((await profile.get()).data().points,6);
  const rows=(await profile.collection('starHistory').get()).docs;
  assert.equal(rows.length,1);
  assert.equal(rows[0].data().delta,1);
  assert.equal(rows[0].data().kind,'order');
}));
test('missing profile does not block delivery and retries clear the pending flag',()=>checkout('repair',async({reserve,input,site,transition,payment,receipt})=>{
  const db=site.firestore;
  await reserve('pending','repair',input);
  await transition('pending',payment);
  const delivered=await transition('pending',receipt);
  assert.equal(delivered.state,'delivered');
  assert.equal(delivered.starAwardPending,true);
  await db.doc('users/repair').set({smsRewardsVerified:true,points:5});
  assert.equal(await settleStars(db,'order','pending'),1);
  assert.equal((await db.doc('orders/pending').get()).data().starAwardPending,false);
  assert.equal(await settleStars(db,'order','pending'),0);
}));

import {initializeApp as initAdmin,deleteApp as stopAdmin} from 'firebase-admin/app';
import {getFirestore as adminStore} from 'firebase-admin/firestore';
import {closeAccount} from '../server/account.js';
test('closure protects balance, unresolved orders, stale sessions and cleans profile subcollections',async()=>{
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST);
  const app=initAdmin({projectId:'demo-beecup'},'closure');
  try{
    const db=adminStore(app);
    const profile=db.doc('users/closing');
    const history=profile.collection('starHistory').doc('welcome');
    const order=db.doc('orders/open');
    const auth={verifyIdToken:async()=>({uid:'closing',auth_time:1000}),deleteUser:async()=>{throw Error('retry');}};
    const run=()=>closeAccount(db,auth,'token',1000000);
    await profile.set({balance:400});
    await history.set({delta:5});
    assert.equal(await closeAccount(db,auth,'token',1400000),'reauth');
    assert.equal(await run(),'balance');
    await profile.update({balance:0});
    await order.set({owner:'closing',state:'refund_pending'});
    assert.equal(await run(),'orders');
    await order.update({state:'refunded'});
    await assert.rejects(run(),/retry/);
    assert.equal((await history.get()).exists,false);
    assert.equal((await profile.get()).exists,false);
    assert.equal((await order.get()).exists,true);
    const client=env.authenticatedContext('closing',{email:'closing@example.org'}).firestore();
    await assertFails(setDoc(doc(client,'users/closing'),{email:'closing@example.org',phone:'',points:0,balance:0,fullName:'Name',allowSms:false,allowEmail:false,createdAt:'today'}));
    await assert.rejects(creditWallet(db,{owner:'closing',currency:'TRY',paymentId:'new',amountCents:40000}),/closing/);
    auth.deleteUser=async uid=>assert.equal(uid,'closing');
    assert.equal(await run(),'deleted');
  }finally{await stopAdmin(app);}
});

import {invite} from '../server/invites.js';
test('private invitations require verified new accounts and cannot be counted twice',async()=>{
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST);
  const app=initAdmin({projectId:'demo-beecup'},'invitations');
  try{
    const db=adminStore(app);
    const auth={verifyIdToken:async uid=>({uid,email_verified:uid!=='unverified',auth_time:1000}),
      getUser:async uid=>({metadata:{creationTime:new Date(uid==='earlier'?0:Date.now()+60000).toISOString()}}),
      deleteUser:async()=>{}};
    const run=(uid,code)=>invite(db,auth,uid,code?'accept':'summary',code);
    for(const id of ['sender','recipient','earlier','other']) await db.doc('users/'+id).set({smsRewardsVerified:true,points:5,balance:0});
    assert.equal((await run('unverified')).status,'verify');
    const {code}=await run('sender');
    assert.equal((await run('sender')).code,code);
    assert.equal((await run('sender',code)).status,'invalid');
    assert.equal((await run('earlier',code)).status,'invalid');
    await assertFails(getDoc(doc(alice,'inviteCodes/'+code)));
    const sender=env.authenticatedContext('sender').firestore();
    await assertFails(setDoc(doc(sender,'users/sender/private/invitations'),{count:90}));
    const recipient=db.doc('users/recipient');
    await recipient.update({smsRewardsVerified:false});
    assert.equal((await run('recipient',code)).status,'sms_required');
    await recipient.update({smsRewardsVerified:true});
    await recipient.update({points:-1});
    await assert.rejects(run('recipient',code),/invalid_points/);
    assert.equal((await run('sender')).count,0);
    assert.equal((await db.doc('users/sender').get()).data().points,5);
    await recipient.update({points:5});
    const twice=await Promise.all([run('recipient',code),run('recipient',code.toLowerCase())]);
    assert.deepEqual(twice.map(x=>x.status),['accepted','accepted']);
    assert.equal((await run('sender')).count,1);
    assert.equal((await run('recipient',(await run('other')).code)).status,'used');
    for(const [id,kind] of [['sender','inviteSent'],['recipient','inviteJoined']]){
      const profile=db.doc('users/'+id);
      assert.deepEqual((await profile.get()).data(),{smsRewardsVerified:true,points:10,balance:0});
      for(const name of ['starHistory','starAwards']){
        const records=await profile.collection(name).get();
        assert.equal(records.size,1);
        assert.equal(records.docs[0].data().kind,kind);
        assert.equal(records.docs[0].data().delta,5);
      }
    }
    assert.equal((await run('other',code)).bonus,5);
    assert.equal((await db.doc('users/sender').get()).data().points,15);
    assert.equal((await run('sender')).count,2);
    assert.equal(await closeAccount(db,auth,'sender',1000000),'deleted');
    assert.equal((await db.doc('inviteCodes/'+code).get()).exists,false);
    assert.equal((await run('earlier',code)).status,'invalid');
  }finally{await stopAdmin(app);}
});

import {promo} from '../server/promos.js';
test('promo authorization, dates, duplicate requests, pause and competing claims',async()=>{
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST);
  const app=initAdmin({projectId:'demo-beecup'},'promo');
  try{
    const db=adminStore(app);
    const auth={verifyIdToken:async uid=>({uid,email_verified:uid!=='guest',email:uid==='staff'?'info@beecupco.com':'test@example.org'})};
    const code='TEST-ABC';
    const run=async(uid,action='redeem',data={},time=100)=> (await promo(db,auth,uid,{code,action,...data},()=>time)).status;
    for(const id of ['p1','p2','p3'])await db.doc('users/'+id).set({smsRewardsVerified:true,points:5});
    const cfg={start:100,end:200,stars:5,limit:2};
    assert.equal(await run('p1','create',cfg),'denied');
    assert.equal(await run('p1','list'),'denied');
    assert.equal(await run('guest'),'verify');
    assert.equal(await run('staff','create',{...cfg,stars:-1}),'invalid');
    assert.equal(await run('staff','create',cfg),'ok');
    assert.equal(await run('staff','create',cfg),'exists');
    await assertFails(getDoc(doc(alice,'promotions/'+code)));
    await assertFails(setDoc(doc(alice,'promotions/'+code),cfg));
    assert.equal(await run('p1'),'inactive');
    assert.equal(await run('staff','toggle',{enabled:true}),'ok');
    assert.equal(await run('p1','redeem',{},99),'inactive');
    assert.equal(await run('p1','redeem',{},200),'inactive');
    assert.deepEqual((await Promise.all([run('p1','redeem',{code:' test-abc ',stars:1000}),run('p1')])).sort(),['ok','used']);
    assert.equal((await db.doc('users/p1').get()).data().points,10);
    assert.equal((await db.doc('users/p1/starHistory/promo_'+code).get()).data().delta,5);
    await run('staff','toggle',{enabled:false});
    assert.equal(await run('p2'),'inactive');
    await run('staff','toggle',{enabled:true});
    assert.deepEqual((await Promise.all([run('p2'),run('p3')])).sort(),['inactive','ok']);
    assert.equal((await db.doc('promotions/'+code).get()).data().used,2);
    for(let i=0;i<6;i++)await run('p2','redeem',{code:'MISSING'});
    assert.equal(await run('p2','redeem',{code:'MISSING'}),'slow');
    assert.equal(await run('p2','redeem',{code:'MISSING'},61000),'inactive');
  }finally{await stopAdmin(app);}
});

test('birthday settings, Istanbul midnight, leap day, immutable date, concurrent claims and badge counts',async()=>{
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST);
  const app=initAdmin({projectId:'demo-beecup'},'perks');
  try{
    const db=adminStore(app),profile=db.doc('users/celebrate');
    const auth={verifyIdToken:async uid=>({uid,email_verified:true,email:uid==='staff'?'info@beecupco.com':'member@example.org'})};
    const run=(action,data={},time='2027-02-27T21:00:00Z',uid='celebrate')=>promo(db,auth,uid,{action,...data},()=>Date.parse(time));
    await profile.set({smsRewardsVerified:true,points:5,birthDate:'2026-12-01T09:30:05.000Z'});
    const cfg={enabled:true,stars:3};
    assert.equal((await run('birthday')).status,'unavailable');
    assert.equal((await run('birthdaySettings',cfg)).status,'denied');
    await assertFails(setDoc(doc(alice,'settings/birthday'),cfg));
    assert.equal((await run('birthdaySettings',{enabled:true,stars:-1},undefined,'staff')).status,'invalid');
    assert.equal((await run('birthdaySettings',cfg,undefined,'staff')).status,'ok');
    assert.equal((await run('saveBirthDate',{birthDate:'2001-02-29'})).status,'date');
    assert.equal((await run('saveBirthDate',{birthDate:'2000-02-29'})).birthday.state,'ready');
    assert.equal((await run('saveBirthDate',{birthDate:'2000-02-28'})).status,'date');
    assert.equal((await run('birthday',{},'2027-02-27T20:59:59Z')).status,'unavailable');
    const claims=await Promise.all([run('birthday',{stars:999}),run('birthday')]);
    assert.deepEqual(claims.map(x=>x.status).sort(),['claimed','ok']);
    assert.equal((await profile.get()).data().points,8);
    assert.equal((await db.doc('users/celebrate/starHistory/birthday_2027').get()).data().delta,3);
    await profile.collection('starAwards').add({kind:'order'});
    assert.deepEqual((await run('perks')).badges.map(b=>b.count),[1,0,0,1]);
    assert.equal((await run('birthday',{},'2028-02-28T12:00:00Z')).status,'unavailable');
    assert.equal((await run('birthday',{},'2028-02-29T12:00:00Z')).status,'ok');
    await db.doc('accountClosures/celebrate').set({pending:true});
    assert.equal((await run('perks')).status,'session');
  }finally{await stopAdmin(app);}
});

test('mobile offers require owner opt-in and hide private, paused, expired, exhausted or redeemed codes',async()=>{
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST);
  const app=initAdmin({projectId:'demo-beecup'},'offers');
  try{
    const db=adminStore(app);
    const auth={verifyIdToken:async uid=>({uid,email_verified:uid!=='guest',email:uid==='staff'?'info@beecupco.com':'member@example.org'})};
    const run=(uid,action,data={},time=101)=>promo(db,auth,uid,{code:'MOBILE',action,...data},()=>time);
    for(const id of ['buyer','second','third'])await db.doc('users/'+id).set({smsRewardsVerified:true,points:5});
    const cfg={start:100,end:200,stars:2,limit:2};
    for(const code of ['MOBILE','SECRET']){
      await run('staff','create',{...cfg,code});
      await run('staff','toggle',{code,enabled:true});
    }
    assert.equal((await run('guest','featured')).status,'verify');
    assert.equal((await run('buyer','feature',{enabled:true})).status,'denied');
    assert.deepEqual((await run('buyer','featured')).items,[]);
    await run('staff','feature',{enabled:true});
    assert.deepEqual((await run('buyer','featured')).items,[{code:'MOBILE',stars:2,end:200}]);
    for(const time of [99,200])assert.deepEqual((await run('buyer','featured',{},time)).items,[]);
    await run('staff','toggle',{enabled:false});
    assert.deepEqual((await run('buyer','featured')).items,[]);
    await run('staff','toggle',{enabled:true});
    await run('buyer','redeem');
    assert.deepEqual((await run('buyer','featured')).items,[]);
    assert.equal((await run('second','featured')).items.length,1);
    await run('second','redeem');
    assert.deepEqual((await run('third','featured')).items,[]);
  }finally{await stopAdmin(app);}
});

test('member campaigns enforce verified delivery counts even with leaked codes and forged levels',async()=>{
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST);
  const app=initAdmin({projectId:'demo-beecup'},'tiers');
  try{
    const db=adminStore(app),member=db.doc('users/flower');
    await member.set({smsRewardsVerified:true,points:500});
    const auth={verifyIdToken:async uid=>({uid,email_verified:true,email:uid==='staff'?'info@beecupco.com':'test@example.org'})};
    const run=(action,extra={},uid='flower')=>promo(db,auth,uid,{action,code:'FLOWER',...extra},()=>100);
    const cfg={stars:1,start:1,end:200,limit:5,minimum:5};
    assert.equal((await run('create',{...cfg,minimum:7},'staff')).status,'invalid');
    for(const action of ['create','feature','toggle'])assert.equal((await run(action,{...cfg,enabled:true},'staff')).status,'ok');
    await member.collection('starAwards').add({kind:'inviteSent'});
    for(let i=0;i<4;i++)await member.collection('starAwards').add({kind:'order'});
    assert.equal((await run('perks')).membership.remaining,1);
    assert.equal((await run('featured')).items.length,0);
    assert.equal((await run('redeem',{minimum:0,orders:100})).status,'inactive');
    await member.collection('starAwards').add({kind:'order'});
    assert.equal((await run('featured')).items[0].code,'FLOWER');
    assert.equal((await run('redeem')).status,'ok');
    assert.equal((await run('perks')).membership.name,'Çiçek');
    for(let i=0;i<10;i++)await member.collection('starAwards').add({kind:'order'});
    assert.equal((await run('perks')).membership.name,'Petek');
  }finally{await stopAdmin(app);}
});
test('balance history is private, bounded and server-written',async()=>{
  const mine=env.authenticatedContext('balance').firestore();
  const entries=d=>collection(d,'users/balance/balanceHistory');
  await assertSucceeds(getDocs(query(entries(mine),limit(25))));
  await assertFails(getDocs(entries(mine)));
  await assertFails(setDoc(doc(entries(mine),'fake'),{delta:400}));
  for(const d of [bob,guest]) await assertFails(getDocs(query(entries(d),limit(10))));
});

test('unverified member keeps credit but receives no stars even with marketing consent',async()=>{
  await env.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore(), profile=db.doc('users/nosms');
    await profile.set({points:0,balance:0,phone:'+905321234567',allowSms:true});
    const payment={owner:'nosms',currency:'TRY',amountCents:40000};
    await creditWallet(db,{...payment,paymentId:'nosms'});
    await db.doc('orders/nosms').set({...payment,state:'delivered'});
    for(const kind of ['order','topup'])assert.equal(await settleStars(db,kind,'nosms'),0);
    const data=(await profile.get()).data();
    assert.equal(data.points,0);
    assert.equal(data.balance,400);
    assert.equal((await profile.collection('starHistory').get()).size,0);
  });
});
