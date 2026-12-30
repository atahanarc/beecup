// Internal settlement only. No client endpoint. Call after a verified ledger
// commit and retry on failure. A wallet credit must be written by the payment
// service only after funds have actually been credited to the user.
export function settleStars(db,kind,id) {
  const sale=kind==='order';
  if ((!sale && kind!=='topup') || typeof id!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    throw Error('invalid_source');
  }
  const source=db.doc((sale?'orders/':'walletCredits/')+id);
  return db.runTransaction(async tx=>{
    const row=(await tx.get(source)).data();
    if (!row || row.state!==(sale?'delivered':'credited') || row.currency!=='TRY' ||
        !Number.isSafeInteger(row.amountCents) || row.amountCents<=0 ||
        typeof row.owner!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(row.owner)) {
      throw Error('ineligible_source');
    }
    const profile=db.doc('users/'+row.owner);
    const award=db.doc(profile.path+'/starAwards/'+(sale?'order_'+id:'first_topup'));
    if ((await tx.get(award)).exists) return 0;
    const points=(await tx.get(profile)).data()?.points;
    const delta=sale?1:10;
    if (!Number.isSafeInteger(points) || points<0 || !Number.isSafeInteger(points+delta)) {
      throw Error('invalid_profile');
    }
    tx.set(award,{kind,sourceId:id,delta,createdAt:Date.now()});
    tx.update(profile,{points:points+delta});
    return delta;
  });
}
