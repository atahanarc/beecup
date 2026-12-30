import {randomBytes} from 'node:crypto';

// Only a verified server identity can issue or accept a code.
// An acceptance is not a paid conversion and never credits the wallet.
export async function invite(db,auth,token,action,input){
  let identity;
  try{identity=await auth.verifyIdToken(token,true);}catch{return {status:'session'};}
  const {uid,email_verified}=identity;
  if(!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || email_verified!==true) return {status:'verify'};
  const accepting=action==='accept';
  if(!accepting && action!=='summary') return {status:'invalid'};
  const code=typeof input==='string'?input.trim().toUpperCase():'';
  if(accepting && !/^[A-F0-9]{12}$/.test(code)) return {status:'invalid'};
  const joined=accepting?Date.parse((await auth.getUser(uid)).metadata.creationTime):0;
  const state=id=>db.doc('users/'+id+'/private/invitations');
  const closing=id=>db.doc('accountClosures/'+id);
  const proposed=randomBytes(6).toString('hex').toUpperCase();
  return db.runTransaction(async tx=>{
    const [profile,lock,own]=await tx.getAll(db.doc('users/'+uid),closing(uid),state(uid));
    if(!profile.exists || lock.exists) return {status:'session'};
    const current=own.data() || {};
    if(!accepting){
      if(!current.code){
        tx.create(db.doc('inviteCodes/'+proposed),{uid,issued:new Date()});
        tx.set(state(uid),{code:proposed,count:0},{merge:true});
      }
      return {status:'ok',code:current.code || proposed,count:current.count ?? 0,accepted:!!current.accepted};
    }
    if(current.accepted) return {status:current.accepted===code?'accepted':'used'};
    const source=(await tx.get(db.doc('inviteCodes/'+code))).data();
    if(!source || source.uid===uid || !Number.isFinite(joined) || !(source.issued.toMillis()<joined))
      return {status:'invalid'};
    const [sender,blocked]=await tx.getAll(state(source.uid),closing(source.uid));
    if(blocked.exists || sender.data()?.code!==code) return {status:'invalid'};
    tx.update(state(source.uid),{count:sender.data().count+1});
    tx.set(state(uid),{accepted:code,acceptedAt:new Date()},{merge:true});
    return {status:'accepted'};
  });
}
