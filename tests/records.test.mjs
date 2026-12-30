import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {legacyMedia} from '../src/services/legacyMedia.js';
import {inventoryForSale,panelRecord} from '../src/services/records.js';
test('keep document and inventory fields out of panel updates',()=>{
  const row={id:'x',inventory:{p:1},lastStockUpdate:2,name:' A ',status:'active',latitude:'41,2',longitude:'29'};
  assert.deepEqual(panelRecord('locations',row),{name:'A',status:'active',latitude:41.2,longitude:29});
  for(const latitude of [91,'',null]) assert.throws(()=>panelRecord('locations',{...row,latitude}));
});
test('validate product price and media',()=>{
  const row={name:'A',cat:'Wrapaaa',price:'12,50'};
  assert.equal(panelRecord('products',row).price,12.5);
  assert.equal(panelRecord('products',row).cat,'Wrap');
  for(const price of [0,-1,'',true,1.234,Infinity]) assert.throws(()=>panelRecord('products',{...row,price}));
  assert.throws(()=>panelRecord('products',{...row,imgPlated:'http://example.org'}));
});
test('only positive counts at an active location',()=>{
  const inventory={a:2,b:'3',c:-2,d:0,e:0.5,f:true,g:'2.0'};
  assert.deepEqual(inventoryForSale({status:'active',inventory}),{a:2,b:3});
  for(const status of ['closed','maintenance',undefined]) assert.deepEqual(inventoryForSale({status,inventory}),{});
});
test('legacy image mapping points to existing media',()=>{
  assert.equal(new Map(legacyMedia).size,legacyMedia.length);
  for(const [,file] of legacyMedia) if(file) assert.ok(existsSync('public/yemekler/'+file),file);
});
import {sameInventory} from '../src/services/records.js';
test('reject stale stock forms after a sale, restock or removal',()=>{
  assert.ok(sameInventory({a:2,b:1},{b:1,a:2}));
  assert.equal(sameInventory({a:2},{a:1}),false);
  assert.equal(sameInventory({a:2},{a:2,b:1}),false);
  assert.equal(sameInventory({a:2},{}),false);
});
