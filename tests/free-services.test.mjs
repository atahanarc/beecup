import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guideReply } from '../src/services/guide.js';

const rows = [
  {name:'Izgara Tavuk',desc:'Tavuk ve pilav',cat:'Bowl',price:'250',kcal:'450 kcal',macros:{protein:'34g'}},
  {name:'Hindi Füme',cat:'Wrap',price:190,kcal:390,macros:{protein:22}},
  {name:'Falafel',cat:'Wrap',price:'176,50'},
  {name:'Su',cat:'İçecek',price:10}
];
test('budget is strict for altı and inclusive for en fazla',()=>{
  assert.doesNotMatch(guideReply('250 TL altı',rows),/Izgara/);
  assert.match(guideReply('en fazla 250 TL tavuklu bowl',rows),/Izgara/);
  assert.match(guideReply('Chicken bowls under 300 TL',rows),/Izgara/);
  assert.match(guideReply('En ucuz wrap',rows),/Falafel · 176,5 TL$/);
  assert.doesNotMatch(guideReply('En ucuz wrap',rows),/Hindi|Su/);
});
test('nutrition ranking uses only declared values',()=>{
  assert.match(guideReply('En yüksek protein',rows),/\nIzgara Tavuk · 34 g protein\nHindi Füme · 22 g protein$/);
  assert.match(guideReply('En düşük kalori',rows),/\nHindi Füme · 390 kcal/);
  assert.match(guideReply('Falafel protein',rows),/etiket/);
  assert.match(guideReply('Gluten alerjim var ne önerirsin',rows),/etiket/);
  assert.match(guideReply('Is it safe for allergies?',rows),/label/);
});

import { recommend } from '../src/services/suggestions.js';
import { directions,position,groupPins } from '../src/services/geo.js';
import { createCollectionCache } from '../src/services/collectionCache.js';
import { productEvent,placeEvent } from '../src/services/metrics.js';
import { parseReports, reportQueries,readReport } from '../src/services/reports.js';

test('ranking receives menu tuples only and cannot write arbitrary text',async()=>{
  const local = await recommend(rows);
  assert.match(local,/Falafel/);
  for (const invalid of [null,[],[88],['1'],[-1],['irrelevant text']])
    assert.equal(await recommend(rows,async()=>invalid),local);
  assert.equal(await recommend(rows,async()=>{ throw Error('offline'); }),local);
  const ranked = await recommend(rows,async projected=>{
    assert.deepEqual(projected,rows.slice(0,3).map(({name,cat,price},i)=>[i,name,cat,price]));
    return [1,1,0];
  });
  assert.equal(ranked,'Öğle molası için\nHindi Füme · 190 TL\nIzgara Tavuk · 250 TL');
});
test('directions accept decimal commas, reject invalid coordinates and escape addresses',()=>{
  assert.equal(position({latitude:null,longitude:29}),null);
  assert.equal(position({latitude:' ',longitude:29}),null);
  assert.equal(position({latitude:90,longitude:29}),null);
  assert.deepEqual(position({lat:'41,025',lng:'29'}),[41.025,29]);
  const url = new URL(directions({name:'A&B',district:'Şişli'}));
  assert.equal(url.searchParams.get('destination'),'A&B, Şişli');
  assert.equal(url.searchParams.get('api'),'1');
  assert.equal(url.searchParams.has('key'),false);
});
test('clusters separate on zoom and exact duplicates can be chosen',()=>{
  const pins=[{coords:[1,1]},{coords:[1,2]},{coords:[4,100]}];
  const project = ([x,y])=>({x,y});
  assert.deepEqual(groupPins(pins,project).map(p=>p.items.length),[2,1]);
  assert.equal(groupPins(pins,project,true)[0].choose,true);
  assert.equal(groupPins([pins[0],pins[0]],project)[0].choose,true);
});
test('concurrent requests share the read, expiry and explicit refresh refetch', async()=>{
  let calls=0, now=1;
  const cache=createCollectionCache(async()=>++calls,30,()=>now);
  assert.deepEqual(await Promise.all([cache.read('products'),cache.read('products')]),[1,1]);
  assert.equal(await cache.read('products'),1);
  now=31;
  assert.equal(await cache.read('products'),2);
  cache.invalidate('products');
  assert.equal(await cache.read('products'),3);
});
test('errors are not cached',async()=>{
  let attempts=0;
  const cache=createCollectionCache(async()=>{if (!attempts++) throw Error('offline');return [];});
  await assert.rejects(cache.read('products'));
  assert.deepEqual(await cache.read('products'),[]);
});
test('analytics events exclude search, stock, coordinates and user data',()=>{
  const attributes={name:'A',email:'private',latitude:41,inventory:{test:4},query:'private'};
  assert.deepEqual(productEvent(attributes),{items:[{item_name:'A',quantity:1}]});
  assert.deepEqual(placeEvent('directions',attributes),{content_type:'directions|A'});
  assert.equal(placeEvent('other',attributes),null);
});
test('GA4 windows include today, separate directions from selections and handle no rows', async()=>{
  assert.equal(reportQueries(7)[0].dateRanges[0].startDate,'6daysAgo');
  assert.equal(reportQueries(28)[0].dateRanges[0].startDate,'27daysAgo');
  const row=(value,n)=>({dimensionValues:[{value}],metricValues:[{value:String(n)}]});
  const data=parseReports([{}, {rows:[row('A',1),row('B',2)]},
    {rows:[row('select|A',8),row('directions|B',4),row('unknown',9)]},{}]);
  assert.equal(data.products[0].label,'B');
  assert.deepEqual(data.venues,[{label:'A',count:8}]);
  assert.deepEqual(data.routes,[{label:'B',count:4}]);
  assert.equal(data.visitors,0);
  await assert.rejects(readReport('invalid',7,'test'));
  await assert.rejects(readReport('123456',7,''));
});

test('a club sandwich never wins a wrap search and tavuksuz is not tavuk',()=>{
  const menu = [
    {name:'Hindi Füme Club',cat:'Wrap',price:60},
    {name:'Hindi Füme',cat:'Wrap',price:160,desc:'Tam buğday lavaş'},
    {name:'Falafel & Humus Wrap',cat:'Wrap',price:150,desc:'Falafel, humus, turşu (Tavuksuz)'},
    {name:'Tavuk Sezar Wrap',cat:'Wrap',price:165,desc:'Izgara tavuk'},
  ];
  assert.match(guideReply('En ucuz wrap',menu),/Falafel & Humus Wrap · 150 TL$/);
  assert.match(guideReply('tavuklu wrap öner',menu),/Tavuk Sezar Wrap/);
  assert.doesNotMatch(guideReply('tavuklu wrap öner',menu),/Falafel/);
  assert.match(guideReply('en ucuz sandviç',menu),/Hindi Füme Club/);
});
test('a general lunch budget prioritizes main dishes, explicit drink requests stay intact',()=>{
  assert.doesNotMatch(guideReply('250 TL altı',rows),/Su ·/);
  assert.match(guideReply('250 TL altı içecek',rows),/Su ·/);
  assert.match(guideReply('20 TL altı',rows),/Su ·/);
});
