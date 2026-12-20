import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answer, setMenu, getMenu, subscribeMenu } from '../src/services/aiService.js';

const menu = [
  { name: 'Chicken & Rice "Sarı" Bowl', cat: 'Bowl', price: 257, desc: 'Izgara tavuk, Basmati pirinç' },
  { name: 'Falafel Bowl', cat: 'Bowl', price: 180 },
  { name: 'Sıkma Nar', cat: 'İçecek', price: '90' },
  { name: 'Su', cat: 'İçecek' }
];
for (const [question, pattern] of [
  ['Chicken & Rice bowl kaç TL ve içinde neler var?', /257 TL\nIzgara tavuk/],
  ['CHICKEN RICE', /257 TL/], ['sikma nar', /90 TL/],
  ['bowl', /257 TL[\s\S]*180 TL/], ['İçecekler', /Sıkma Nar/],
  ['Su', /Fiyat belirtilmemiş/], ['Falafel', /açıklama bulunmuyor/],
  ['Alerjim var', /alerjen/], ['Chicken protein', /etiket/],
  ['Stok var mı', /BeeBul/], ['Bilinmeyen', /ürün adı/]
]) test(question, () => assert.match(answer(question, menu), pattern));

test('menu loading and empty states', () => {
  assert.match(answer('Su', null), /henüz/);
  assert.match(answer('Su', []), /kullanılamıyor/);
});
test('only public fields reach the widget, subscription detaches', () => {
  let count = 0;
  const off = subscribeMenu(() => count++);
  setMenu([null, { ...menu[0], internal: 'private' }]);
  assert.deepEqual(getMenu(), [menu[0]]);
  off();
  setMenu(null);
  assert.equal(count, 1);
});
