import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/menu.js';

process.env.GEMINI_API_KEY='fake-server-key';
process.env.VITE_FIREBASE_API_KEY='fake-client-key';
process.env.BEE_ASSISTANT_UIDS='allowed';
const token='fake-user-token-for-test';
const body={terms:['spor','sonra','hafif']};
async function call(t,{args=body,uid='allowed',status=200,goal='light',region='TR'}={}) {
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push(url);
    if(url.startsWith('https://identitytoolkit.googleapis.com/')){
      assert.equal(JSON.parse(options.body).idToken,token);
      return Response.json({users:[{localId:uid}]});
    }
    assert.ok(url.startsWith('https://generativelanguage.googleapis.com/'));
    assert.equal(options.headers['x-goog-api-key'],'fake-server-key');
    assert.equal(options.headers.Authorization,undefined);
    assert.equal(JSON.parse(options.body).contents[0].parts[0].text,'spor sonra hafif');
    assert.ok(!options.body.includes(token));
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:goal}]}}]},{status});
  });
  const res={setHeader(){},status(s){this.code=s;return this},json(data){this.data=data}};
  await handler({method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token,'x-vercel-ip-country':region},body:args},res);
  return {calls,...res};
}
test('only a validated enum reaches the device',async t=>{
  const r=await call(t);assert.equal(r.code,200);assert.deepEqual(r.data,{goal:'light'});assert.equal(r.calls.length,2);
});
test('reject raw prompts before auth',async t=>{
  const r=await call(t,{args:{terms:['email@example.com']}});assert.equal(r.code,400);assert.equal(r.calls.length,0);
});
test('fail closed outside pilot region',async t=>assert.equal((await call(t,{region:'GB'})).calls.length,0));
test('unknown user cannot consume Gemini quota',async t=>{
  const r=await call(t,{uid:'other'});assert.equal(r.code,403);assert.equal(r.calls.length,1);
});
test('quota response has no raw provider data',async t=>{
  const r=await call(t,{status:429});assert.equal(r.code,429);assert.deepEqual(r.data,{local:true});
});
test('reject hallucinated product, price or text',async t=>assert.equal((await call(t,{goal:'free wrap'})).code,502));
