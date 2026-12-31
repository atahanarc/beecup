// Internal settlement only. No client endpoint. Call after a verified ledger
// commit and retry on failure. A wallet credit must be written by the payment
// service only after funds have actually been credited to the user.
// This projection never exposes provider IDs or the internal ledger to clients.
export function movement(tx,profile,id,kind,delta,at) {
  tx.set(profile.collection('starHistory').doc(id),{kind,delta,createdAt:new Date(at)});
}

export async function awardDelivery(tx,profile,id,at) {
  const award=profile.collection('starAwards').doc('order_'+id);
  if ((await tx.get(award)).exists) return 0;
  const member=(await tx.get(profile)).data();
  if(member && member.smsRewardsVerified!==true) return 0;
  const points=member?.points;
  if (!Number.isSafeInteger(points) || points<0 || !Number.isSafeInteger(points+1)) return null;
  tx.set(award,{kind:'order',sourceId:id,delta:1,createdAt:at});
  movement(tx,profile,award.id,'order',1,at);
  tx.update(profile,{points:points+1});
  return 1;
}

export function settleStars(db,kind,id) {
  const sale=kind==='order';
  if ((!sale && kind!=='topup') || typeof id!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    throw Error('invalid_source');
  }
  const source=db.doc((sale?'orders/':'walletCredits/')+id);
  return db.runTransaction(async tx=>{
    const row=(await tx.get(source)).data();
    if(row?.owner && (await tx.get(db.doc('accountClosures/'+row.owner))).exists) throw Error('account_closing');
    if (!row || row.state!==(sale?'delivered':'credited') || row.currency!=='TRY' ||
        !Number.isSafeInteger(row.amountCents) || row.amountCents<=0 ||
        typeof row.owner!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(row.owner)) {
      throw Error('ineligible_source');
    }
    if(!sale) validateTopup(row);
    const profile=db.doc('users/'+row.owner);
    if(sale) {
      const result=await awardDelivery(tx,profile,id,Date.now());
      if(result===null) throw Error('invalid_profile');
      if(row.starAwardPending) tx.update(source,{starAwardPending:false});
      return result;
    }
    const award=profile.collection('starAwards').doc('first_topup');
    if ((await tx.get(award)).exists) return 0;
    const member=(await tx.get(profile)).data();
  if(member && member.smsRewardsVerified!==true) return 0;
  const points=member?.points;
    const delta=10;
    if (!Number.isSafeInteger(points) || points<0 || !Number.isSafeInteger(points+delta)) {
      throw Error('invalid_profile');
    }
    const createdAt=Date.now();
    tx.set(award,{kind,sourceId:id,delta,createdAt});
    movement(tx,profile,award.id,kind,delta,createdAt);
    tx.update(profile,{points:points+delta});
    return delta;
  });
}

export const rewardCost=15;
export const minimumCredit=40000;
export function validateTopup({currency,amountCents}) {
  if(currency!=='TRY' || !Number.isSafeInteger(amountCents) || amountCents<minimumCredit)
    throw Error('minimum_topup_400_try');
}

// Internal only. The payment adapter must verify the captured payment, its
// purpose, amount and owner against a server-created intent before crediting.
export async function creditWallet(db,{paymentId,owner,currency,amountCents}) {
  validateTopup({currency,amountCents});
  for(const id of [paymentId,owner]) {
    if(typeof id!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id) || /^__.*__$/.test(id))
      throw Error('invalid_id');
  }
  const credit=db.doc('walletCredits/'+paymentId);
  const reference=db.doc('paymentRefs/'+paymentId);
  const user=db.doc('users/'+owner);
  const bonus=db.doc(user.path+'/starAwards/first_topup');
  return db.runTransaction(async tx=>{
    if((await tx.get(db.doc('accountClosures/'+owner))).exists) throw Error('account_closing');
    const prior=(await tx.get(credit)).data();
    if(prior){
      if(prior.owner!==owner || prior.amountCents!==amountCents || prior.currency!==currency)
        throw Error('payment_reused');
      return prior;
    }
    if((await tx.get(reference)).exists) throw Error('payment_reused');
    const profile=(await tx.get(user)).data();
    const delta=profile?.smsRewardsVerified===true && !(await tx.get(bonus)).exists ? 10 : 0;
    const before=Math.round(profile?.balance*100);
    if(!Number.isSafeInteger(before) || before<0 || before/100!==profile?.balance ||
       !Number.isSafeInteger(before+amountCents) || !Number.isSafeInteger(profile?.points) ||
       profile.points<0 || !Number.isSafeInteger(profile.points+delta)) throw Error('invalid_profile');
    const createdAt=Date.now();
    const row={owner,currency,amountCents,state:'credited',createdAt,delta};
    tx.set(reference,{walletCredit:paymentId});
    tx.set(credit,row);
    if(delta) movement(tx,user,bonus.id,'topup',delta,createdAt);
    if(delta) tx.set(bonus,{kind:'topup',sourceId:paymentId,delta,createdAt});
    tx.update(user,{balance:(before+amountCents)/100,points:profile.points+delta});
    return row;
  });
}
