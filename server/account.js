// Never accept a UID from the request body. Verify a fresh sign-in, not just a fresh token.
export async function closeAccount(db,auth,token,now=Date.now()){
  let claims;
  try { claims=await auth.verifyIdToken(token,true); }
  catch {return 'reauth';}
  const {uid,auth_time:time,email}=claims;
  if(!Number.isSafeInteger(time) || now-time*1000>300000 || time*1000>now+30000) return 'reauth';
  if(typeof uid!=='string' || !/^[A-Za-z0-9_-]{1,128}$/.test(uid) ||
     email?.toLowerCase()==='info@beecupco.com' || claims.admin) return 'protected';
  const lock=db.doc('accountClosures/'+uid);
  const profile=db.doc('users/'+uid);
  const status=await db.runTransaction(async tx=>{
    if((await tx.get(lock)).exists) return 'closing';
    const user=(await tx.get(profile)).data();
    if(user && user.balance!==0) return 'balance';
    const orders=await tx.get(db.collection('orders').where('owner','==',uid));
    const complete=['delivered','cancelled','expired','refunded','stars_returned'];
    if(orders.docs.some(d=>!complete.includes(d.data().state))) return 'orders';
    const invitation=(await tx.get(db.doc('users/'+uid+'/private/invitations'))).data();
    if(invitation?.code) tx.delete(db.doc('inviteCodes/'+invitation.code));
    tx.create(lock,{startedAt:new Date(now)});
    return 'closing';
  });
  if(status!=='closing') return status;
  // Keep the lock across retries, including the lifetime of outstanding ID tokens.
  await db.recursiveDelete(profile);
  try {await auth.deleteUser(uid);}
  catch(error){if(error.code!=='auth/user-not-found') throw error;}
  return 'deleted';
}
