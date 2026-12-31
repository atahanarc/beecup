import test from 'node:test';
import assert from 'node:assert/strict';
import {panelRecord} from '../src/services/records.js';
test('menu display fields and dates',()=>{
  const product={name:'Penne',price:210,cat:'Bowl',tags:' Vegan, Yaz ',grams:'300',macros:{fat:'12,5'}};
  assert.deepEqual(panelRecord('products',product).tags,['Vegan','Yaz']);
  for(const bad of [{cover:'http://bad'},{grams:-2},{macros:{carbs:'NaN'}},{starts:'2027-02-29'},{starts:'2027-03-02',ends:'2027-03-01'}])
    assert.throws(()=>panelRecord('products',{...product,...bad}));
});
test('venue edits never change reservations',()=>{
  const v={name:'Kat',latitude:41,longitude:29,status:'active',day1:'08:00-17:00',reservedStock:[]};
  assert.ok(!('reservedStock' in panelRecord('locations',v)));
  for(const day1 of ['25:00-26:00','09:00-08:00'])assert.throws(()=>panelRecord('locations',{...v,day1}));
});
