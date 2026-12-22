import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { createCollectionCache } from './collectionCache';

const cache = createCollectionCache(async name => {
  const snap = await getDocs(collection(db, name));
  return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
});

export const loadProducts = () => cache.read('products');
export const loadVenues = () => cache.read('locations');
export const clearCatalogue = cache.invalidate;
