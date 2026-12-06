import { randomUUID } from 'node:crypto';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

function client() {
  const required = ['B2_ENDPOINT','B2_REGION','B2_BUCKET','B2_KEY_ID','B2_APPLICATION_KEY'];
  if (required.some(k => !process.env[k] || process.env[k] === 'REEMPLAZAR')) {
    const error = new Error('Backblaze B2 no está configurado. Completa las variables B2_* de .env.');
    error.status = 503;
    throw error;
  }
  return new S3Client({
    endpoint: process.env.B2_ENDPOINT,
    region: process.env.B2_REGION,
    credentials: { accessKeyId: process.env.B2_KEY_ID, secretAccessKey: process.env.B2_APPLICATION_KEY },
    forcePathStyle: false
  });
}
export async function subirAudio(file, userId) {
  if (!file) { const e = new Error('Selecciona un archivo de audio.'); e.status = 400; throw e; }
  const allowed = {
    'audio/mpeg': 'mp3', 'audio/mp3':'mp3', 'audio/wav':'wav', 'audio/x-wav':'wav',
    'audio/mp4':'m4a', 'audio/x-m4a':'m4a', 'audio/ogg':'ogg'
  };
  const ext = allowed[file.mimetype];
  if (!ext) { const e = new Error('Formato no permitido: usa MP3, WAV, M4A u OGG.'); e.status=400; throw e; }
  const key = `audios/${String(userId)}/${randomUUID()}.${ext}`;
  await client().send(new PutObjectCommand({ Bucket: process.env.B2_BUCKET, Key: key, Body: file.buffer, ContentType: file.mimetype }));
  return { key, mime: file.mimetype };
}
// Portadas con acceso privado en Backblaze B2. Nunca se hace público el bucket.
const coverTypes={
  'image/jpeg':{ext:'jpg',valid:b=>b.length>=3&&b[0]===0xff&&b[1]===0xd8&&b[2]===0xff},
  'image/png':{ext:'png',valid:b=>b.length>=8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))},
  'image/webp':{ext:'webp',valid:b=>b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'}
};
export async function subirPortada(file,userId){
  if(!file)return null;
  const type=coverTypes[file.mimetype];
  if(!type||!type.valid(file.buffer)||file.size>4*1024*1024){
    const e=new Error('Portada no válida. Usa JPG, PNG o WEBP de máximo 4 MB.');e.status=400;throw e;
  }
  const key=`portadas/${String(userId)}/${randomUUID()}.${type.ext}`;
  await client().send(new PutObjectCommand({
    Bucket:process.env.B2_BUCKET,Key:key,Body:file.buffer,ContentType:file.mimetype,
    CacheControl:'public, max-age=86400'
  }));
  return key;
}
export async function obtenerPortada(key){
  const response=await client().send(new GetObjectCommand({Bucket:process.env.B2_BUCKET,Key:key}));
  return {body:response.Body,mime:response.ContentType||'application/octet-stream',size:response.ContentLength};
}

// Retratos de artistas: 500 KB como máximo para proteger cuota de B2.
export async function subirFotoArtista(file,artistaId){
  if(!file) {const e=new Error('Selecciona una foto.');e.status=400;throw e;}
  const type=coverTypes[file.mimetype];
  if(!type||!type.valid(file.buffer)||file.size>500*1024){
    const e=new Error('Foto no válida: JPG, PNG o WEBP de máximo 500 KB.');e.status=400;throw e;
  }
  const key=`artistas/${String(artistaId)}/${randomUUID()}.${type.ext}`;
  await client().send(new PutObjectCommand({
    Bucket:process.env.B2_BUCKET,Key:key,Body:file.buffer,ContentType:file.mimetype,
    CacheControl:'public, max-age=900'
  }));
  return key;
}
export async function eliminarFotoArtista(key,artistaId){
  // Solo se permite eliminar retratos dentro de la carpeta de este artista.
  if(typeof key!=='string'||!key.startsWith(`artistas/${String(artistaId)}/`))return;
  await client().send(new DeleteObjectCommand({Bucket:process.env.B2_BUCKET,Key:key}));
}

export async function crearEnlaceTemporal(key) {
  return getSignedUrl(client(), new GetObjectCommand({ Bucket: process.env.B2_BUCKET, Key: key }), { expiresIn: 300 });
}
