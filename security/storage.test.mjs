import { readFile } from 'node:fs/promises';
import { test, after } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, uploadBytes, getBytes, listAll, deleteObject } from 'firebase/storage';
const env=await initializeTestEnvironment({projectId:'demo-beecup',storage:{rules:await readFile(new URL('storage.rules',import.meta.url),'utf8'),host:'127.0.0.1',port:9299}});
after(()=>env.cleanup());
const guest=env.unauthenticatedContext().storage();
const admin=env.authenticatedContext('owner',{email:'info@beecupco.com',email_verified:true}).storage();
const path='products/dish.jpg';
test('only verified owner may upload product images',async()=>{
  const image={contentType:'image/jpeg'},data=new Uint8Array([255,216,255]);
  await assertFails(uploadBytes(ref(guest,path),data,image));
  await assertFails(uploadBytes(ref(admin,path),data,{contentType:'text/html'}));
  await assertSucceeds(uploadBytes(ref(admin,path),data,image));
  await assertSucceeds(getBytes(ref(guest,path)));
  await assertFails(listAll(ref(guest,'products')));
  await assertFails(deleteObject(ref(guest,path)));
  await assertSucceeds(deleteObject(ref(admin,path)));
});
