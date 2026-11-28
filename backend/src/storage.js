import { randomUUID } from 'node:crypto';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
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
export async function crearEnlaceTemporal(key) {
  return getSignedUrl(client(), new GetObjectCommand({ Bucket: process.env.B2_BUCKET, Key: key }), { expiresIn: 300 });
}
