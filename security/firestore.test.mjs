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
    allowSms:false,allowEmail:false,points:50,balance:0};
  const d=doc(alice,'users/alice');
  await assertFails(setDoc(d,{...profile,balance:100}));
  await assertFails(setDoc(d,{...profile,role:'owner'}));
  await assertSucceeds(setDoc(d,profile));
  await assertSucceeds(updateDoc(d,{phone:'123'}));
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
