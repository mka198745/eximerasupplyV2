/** Private bounded PDF/photo evidence staging. No antivirus/codec certification. */
import multer from 'multer';
import type {Request,RequestHandler} from 'express';
import {randomUUID} from 'node:crypto';
import {mkdirSync,openSync,readSync,closeSync,realpathSync,statSync} from 'node:fs';
import path from 'node:path';
import {fail,WorkOrderError} from './inspectionWorkOrders';
import {validateMedia,removeFile} from './inspectionFieldMedia';
export const QUALITY_MIMES:Record<string,string>={'application/pdf':'.pdf','image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'};
export function qualityDir(){const p=path.join(process.cwd(),'storage','inspection','quality');mkdirSync(p,{recursive:true,mode:0o700});return p;}
const temps=new WeakMap<object,string>();const cleanups=new WeakMap<object,()=>void>();const active=new Map<string,number>();let total=0;
const upload=multer({storage:multer.diskStorage({destination:(_r,_f,cb)=>cb(null,qualityDir()),filename:(r,_f,cb)=>{const n=randomUUID()+'.tmp';temps.set(r,path.join(qualityDir(),n));cb(null,n);}}),limits:{fileSize:10*1024*1024,files:1,fields:7,fieldSize:4000,parts:8},fileFilter:(_r,f,cb)=>{if(!Object.hasOwn(QUALITY_MIMES,f.mimetype))cb(new WorkOrderError(400,'Yalnız PDF/JPEG/PNG/WebP, en fazla 10 MB.'));else cb(null,true);}}).single('file');
export const qualityUpload:RequestHandler=(req,res,next)=>{
 const k=String(res.locals.inspUser.id);if(total>=4||(active.get(k)||0)>=2){res.status(429).json({error:'Eşzamanlı aktarım sınırı.'});return;}
 total++;active.set(k,(active.get(k)||0)+1);let released=false;
 const cleanup=()=>{if(!released){released=true;total--;const n=(active.get(k)||1)-1;if(n)active.set(k,n);else active.delete(k);}removeFile(temps.get(req)||req.file?.path);};cleanups.set(req,cleanup);req.once('aborted',cleanup);res.once('finish',cleanup);res.once('close',cleanup);
 upload(req,res,e=>{if(e){removeFile(temps.get(req)||req.file?.path);next(e);return;}if(req.aborted||res.destroyed){cleanup();return;}next();});
};
export function discardQualityUpload(req:Request){cleanups.get(req)?.();removeFile(temps.get(req)||req.file?.path);}
export function validateQualityFile(file:Express.Multer.File){
 if(!file.size)fail(400,'Boş dosya kabul edilmez.');
 if(file.mimetype!=='application/pdf'){validateMedia(file);return;}
 const fd=openSync(file.path,'r');try{const head=Buffer.alloc(Math.min(file.size,8)),tail=Buffer.alloc(Math.min(file.size,2048));readSync(fd,head,0,head.length,0);readSync(fd,tail,0,tail.length,file.size-tail.length);if(!head.toString('ascii').startsWith('%PDF-')||!tail.includes(Buffer.from('%%EOF')))fail(400,'Geçersiz PDF imzası.');}finally{closeSync(fd);}
}
export function qualityPath(ref:string){if(!/^quality\/[0-9a-f-]{36}\.(pdf|jpg|png|webp)$/.test(ref))fail(404,'Kanıt bulunamadı.');try{const base=realpathSync(qualityDir()),p=realpathSync(path.join(base,path.basename(ref)));if(path.dirname(p)!==base||!statSync(p).isFile())fail(404,'Kanıt bulunamadı.');return p;}catch{fail(404,'Kanıt bulunamadı.');}}
