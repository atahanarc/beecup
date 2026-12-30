import {cert,getApps,initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {promo} from '../server/promos.js';

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST') return res.status(405).json({status:'method'});
  const token=/^Bearer ([\w.-]{20,8192})$/.exec(req.headers.authorization||'')?.[1];
  if(!token) return res.status(401).json({status:'session'});
  try{
    const projectId=process.env.VITE_FIREBASE_PROJECT_ID;
    const service=JSON.parse(process.env.FIREBASE_ADMIN_JSON || '{}');
    if(!projectId || service.project_id!==projectId) throw Error('config');
    const app=getApps().find(a=>a.name==='promotions') ||
      initializeApp({credential:cert(service),projectId},'promotions');
    const result=await promo(getFirestore(app),getAuth(app),token,req.body);
    return res.status(result.status==='ok'?200:result.status==='session'?401:400).json(result);
  }catch{return res.status(503).json({status:'unavailable'});}
}
