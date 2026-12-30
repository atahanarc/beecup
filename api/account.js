import {cert,getApps,initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {closeAccount} from '../server/account.js';

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  const end=(code,status)=>res.status(code).json({status});
  if(req.method!=='POST') return end(405,'method');
  if(req.body?.action!=='delete-account') return end(400,'action');
  const token=/^Bearer ([\w.-]{20,8192})$/.exec(req.headers.authorization||'')?.[1];
  if(!token) return end(401,'reauth');
  const projectId=process.env.VITE_FIREBASE_PROJECT_ID;
  try{
    const service=JSON.parse(process.env.FIREBASE_ADMIN_JSON || '{}');
    if(!projectId || service.project_id!==projectId) return end(503,'unavailable');
    const app=getApps().find(a=>a.name==='account') ||
      initializeApp({credential:cert(service),projectId},'account');
    const status=await closeAccount(getFirestore(app),getAuth(app),token);
    return end(status==='deleted'?200:status==='reauth'?401:409,status);
  }catch{return end(503,'unavailable');}
}
