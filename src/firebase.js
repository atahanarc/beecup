// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// .env dosyasından çektiğimiz şifreler
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_GA_MEASUREMENT_ID || undefined
};

// Uygulamayı başlat
const app = initializeApp(firebaseConfig);

// --- KRİTİK NOKTA BURASI ---
// auth ve db'yi dışarı aktarıyoruz ki diğer dosyalar kullanabilsin.
export const auth = getAuth(app);
auth.languageCode = "tr";
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
