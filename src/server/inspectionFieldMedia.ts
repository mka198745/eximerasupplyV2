/** Özel, boyutu sınırlı disk staging. Dosyalar çalıştırılmaz; AV/transcoding yoktur. */
import multer from 'multer';
import type { RequestHandler } from 'express';
import { randomUUID, createHash } from 'node:crypto';
import { mkdirSync, unlinkSync, openSync, readSync, closeSync, statSync, realpathSync } from 'node:fs';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { fail,WorkOrderError } from './inspectionWorkOrders';
export const MAX_FIELD_FILE=50*1024*1024;
export const MAX_FIELD_STORAGE=500*1024*1024;
export const FIELD_MIMES:Record<string,string>={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','video/mp4':'.mp4','video/webm':'.webm'};
export function fieldDir() {const p=path.join(process.cwd(),'storage','inspection','field');mkdirSync(p,{recursive:true,mode:0o700});return p;}
export function removeFile(p:string|undefined) {if(p)try{unlinkSync(p);}catch{/* cleanup only */}}
const active=new Map<string,number>();let globalUploads=0;
const temporary=new WeakMap<object,string>();
const upload=multer({storage:multer.diskStorage({
 destination:(_req,_file,cb)=>cb(null,fieldDir()),
 filename:(req,_file,cb)=>{const name=randomUUID()+'.tmp';temporary.set(req,path.join(fieldDir(),name));cb(null,name);},
}),limits:{fileSize:MAX_FIELD_FILE,files:1,fields:10,fieldSize:4000,parts:11},fileFilter:(_req,file,cb)=>{
 if(!Object.hasOwn(FIELD_MIMES,file.mimetype)){cb(new WorkOrderError(400,'Desteklenmeyen medya türü. JPEG/PNG/WebP/MP4/WebM kullanın.'));return;}cb(null,true);
}}).single('file');
export const fieldUpload:RequestHandler=(req,res,next)=>{
 const key=String(res.locals.inspUser.id);
 if(globalUploads>=4||(active.get(key)||0)>=2){res.status(429).json({error:'Eşzamanlı yükleme sınırı; devam eden aktarımı bekleyin.'});return;}
 globalUploads++;active.set(key,(active.get(key)||0)+1);let released=false;
 const cleanup=()=>{if(!released){released=true;globalUploads--;active.set(key,Math.max(0,(active.get(key)||0)-1));if(!active.get(key))active.delete(key);}removeFile(temporary.get(req)||req.file?.path);};
 res.once('finish',cleanup);res.once('close',cleanup);
 upload(req,res,error=>{if(error){removeFile(temporary.get(req)||req.file?.path);next(error);return;}if(req.aborted||res.destroyed){cleanup();return;}next();});
};
/** Container/header validation, not a codec safety/antivirus certification. */
export function validateMedia(file:Express.Multer.File) {
 if(!file.size)fail(400,'Boş dosya yüklenemez.');
 const fd=openSync(file.path,'r');
 try {
  const head=Buffer.alloc(Math.min(file.size,512));readSync(fd,head,0,head.length,0);
  const tail=Buffer.alloc(Math.min(file.size,16));readSync(fd,tail,0,tail.length,file.size-tail.length);
  let valid=false;
  if(file.mimetype==='image/png'&&file.size>=45&&head.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&head.toString('ascii',12,16)==='IHDR'&&tail.includes(Buffer.from('IEND'))) {
   const width=head.readUInt32BE(16),height=head.readUInt32BE(20);valid=width>0&&height>0&&width*height<=40_000_000;
  }
  if(file.mimetype==='image/jpeg')valid=file.size>=32&&head[0]===255&&head[1]===216&&head[2]===255&&tail[tail.length-2]===255&&tail[tail.length-1]===217;
  if(file.mimetype==='image/webp')valid=file.size>=30&&head.toString('ascii',0,4)==='RIFF'&&head.readUInt32LE(4)+8===file.size&&head.toString('ascii',8,12)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(head.toString('ascii',12,16));
  if(file.mimetype==='video/webm')valid=file.size>=64&&head.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]))&&head.includes(Buffer.from('webm'));
  if(file.mimetype==='video/mp4'&&file.size>=32) {
   let offset=0,boxes=0,ftyp=false,moov=false,mdat=false;
   while(offset+8<=file.size&&++boxes<=4096) {
    const box=Buffer.alloc(16);readSync(fd,box,0,Math.min(16,file.size-offset),offset);let size=box.readUInt32BE(0);const type=box.toString('ascii',4,8);
    if(size===1){const big=box.readBigUInt64BE(8);if(big>BigInt(Number.MAX_SAFE_INTEGER))break;size=Number(big);if(size<16)break;}
    else if(size===0)size=file.size-offset;
    if(size<8||offset+size>file.size)break;
    if(offset===0&&type==='ftyp'&&size>=16&&['isom','iso2','iso4','iso5','iso6','mp41','mp42','avc1','M4V '].includes(box.toString('ascii',8,12)))ftyp=true;
    if(type==='moov')moov=true;if(type==='mdat')mdat=true;offset+=size;
   }
   valid=offset===file.size&&ftyp&&moov&&mdat;
  }
  if(!valid)fail(400,'Dosya imzası/kapsayıcısı bildirilen medya türüyle uyuşmuyor veya destek sınırları dışında.');
  if(file.mimetype.startsWith('image/')&&file.size>12*1024*1024)fail(413,'Fotoğraf sınırı 12 MB; video sınırı 50 MB.');
  return {kind:file.mimetype.startsWith('image/')?'photo':'video',extension:FIELD_MIMES[file.mimetype]};
 } finally {closeSync(fd);}
}
export async function mediaHash(file:string) {const h=createHash('sha256');for await(const chunk of createReadStream(file))h.update(chunk);return h.digest('hex');}
export function mediaPath(ref:string) {
 if(!/^field\/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$/.test(ref))fail(404,'Medya bulunamadı.');
 const base=realpathSync(fieldDir()),p=path.join(base,path.basename(ref));
 try {const actual=realpathSync(p);if(path.dirname(actual)!==base||!statSync(actual).isFile())fail(404,'Medya bulunamadı.');return actual;}catch{fail(404,'Medya bulunamadı.');}
}
