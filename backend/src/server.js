import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import QRCode from 'qrcode';
import { z } from 'zod';
import { Usuario, Empleado, Genero, Artista, ArtistaSeguido, Album, Cancion, ReferenciaMusical, Playlist, Favorito, Historial, Notificacion, Solicitud, Bitacora, QRCancion } from './models.js';
import { subirAudio, crearEnlaceTemporal, subirPortada, obtenerPortada, subirFotoArtista, eliminarFotoArtista } from './storage.js';

for (const k of ['MONGODB_URI','JWT_SECRET']) {
  if (!process.env[k] || process.env[k].startsWith('REEMPLAZAR')) throw new Error(`Configura ${k} en backend/.env`);
}
if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET debe tener al menos 32 caracteres.');

const app = express();
app.disable('x-powered-by');
app.use(helmet());
// El QR abre la app web, NO la API. Evita publicar códigos apuntando al puerto Node.
function frontendPublicUrl(){
  const value=String(process.env.PUBLIC_APP_URL||'').trim();
  if(!value)return null;
  try {
    const url=new URL(value);
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)return null;
    if(url.pathname.split('/').some(part=>part==='api'))return null;
    // En desarrollo el puerto de Node no puede servir la SPA de Expo a la vez.
    if(url.port && Number(url.port)===Number(process.env.PORT||4000))return null;
    return url.href.replace(/\/+$/,'');
  } catch {return null;}
}
function requiredFrontendUrl(){
  const url=frontendPublicUrl();
  if(!url)fail('Configura PUBLIC_APP_URL con la dirección de la interfaz web (por ejemplo http://TU_IP:8081), no con el backend :4000.',503);
  return url;
}
const origins = (process.env.CORS_ORIGINS || '').split(',').map(x=>x.trim()).filter(Boolean);
app.use(cors({ origin(origin,cb){ if(!origin || origins.includes(origin)) return cb(null,true); return cb(new Error('Origen CORS no permitido')); } }));
app.use(express.json({ limit:'100kb' }));
 
// Fotos compartidas por el usuario SOLO para pruebas locales. La carpeta está fuera de Git.
const portraitDir=fileURLToPath(new URL('../local-assets/artists/',import.meta.url));
app.use('/api/artist-photos',express.static(portraitDir,{
  index:false,maxAge:'1h',
  setHeaders(res){res.setHeader('Cross-Origin-Resource-Policy','cross-origin');}
}));
// Logos aportados para el prototipo escolar. No se registran en GitHub ni se almacenan en MongoDB.
const logoDir=fileURLToPath(new URL('../local-assets/logos/',import.meta.url));
app.use('/api/artist-logos',express.static(logoDir,{
  index:false,maxAge:'1h',
  setHeaders(res){res.setHeader('Cross-Origin-Resource-Policy','cross-origin');}
}));
function artistForClient(record,req){
  const artist=record?.toObject?record.toObject():{...record};
  delete artist.fotoKey; // Nunca exponer la clave privada de B2 en la API.
  const slug=artist.slug;
  if(!artist.fotoUrl&&typeof slug==='string' && /^[a-z0-9-]+$/.test(slug) && existsSync(join(portraitDir,slug+'.png'))){
    // req.host keeps localhost for desktop or the LAN IPv4 used by physical Android.
    artist.fotoUrl=`/api/artist-photos/${slug}.png`;
  }
  if(typeof slug==='string' && /^[a-z0-9-]+$/.test(slug) && existsSync(join(logoDir,slug+'.png'))){
    artist.logoUrl=`/api/artist-logos/${slug}.png`;
  }
  return artist;
}
// Portadas conceptuales opcionales que se guardan solo en la computadora escolar.
const coverDir=fileURLToPath(new URL('../local-assets/albums/',import.meta.url));
app.use('/api/album-covers',express.static(coverDir,{
  index:false,maxAge:'1h',
  setHeaders(res){res.setHeader('Cross-Origin-Resource-Policy','cross-origin');}
}));
function albumForClient(record,req){
  const album=record?.toObject?record.toObject():{...record};
  if(typeof album.slug==='string'&&/^[a-z0-9-]+$/.test(album.slug)&&
      existsSync(join(coverDir,album.slug+'.png'))){
    album.portadaUrl=`${req.protocol}://${req.get('host')}/api/album-covers/${album.slug}.png`;
    album.portadaConceptual=true;
  }
  return album;
}
app.use('/api/auth', rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:'draft-8',legacyHeaders:false}));
const asyncRoute = f => (req,res,next) => Promise.resolve(f(req,res,next)).catch(next);
const fail = (message,status=400) => { const err=new Error(message);err.status=status;throw err; };
const upload = multer({storage:multer.memoryStorage(),limits:{fileSize:25*1024*1024,files:2},fileFilter(_req,f,cb){
  const audio=['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/mp4','audio/x-m4a','audio/ogg'];
  const image=['image/jpeg','image/png','image/webp'];
  if(f.fieldname==='audio'&&audio.includes(f.mimetype))return cb(null,true);
  if(f.fieldname==='cover'&&image.includes(f.mimetype))return cb(null,true);
  cb(new Error('Archivo no permitido. Audio: MP3, WAV, M4A u OGG. Portada: JPG, PNG o WEBP.'));
}});
function asId(value){if(!mongoose.isValidObjectId(value)) fail('ID inválido');return value;}
function schemaCheck(schema,data){const result=schema.safeParse(data);if(!result.success)fail(result.error.issues.map(x=>x.message).join('; '));return result.data;}
const registerSchema = z.object({nombre:z.string().trim().min(2).max(100),correo:z.email().transform(x=>x.trim().toLowerCase()),password:z.string().min(10).max(128)});
const loginSchema = z.object({correo:z.email().transform(x=>x.trim().toLowerCase()),password:z.string().min(1)});
const songSchema = z.object({nombre:z.string().trim().min(1).max(200),artistaNombre:z.string().trim().min(1).max(100),generoId:z.string().min(1),duracion:z.coerce.number().int().min(1).max(86400),tipo:z.enum(['cancion','instrumental','remix','en_vivo']).default('cancion'),clasificacion:z.enum(['todo_publico','explicita']).default('todo_publico'),licencia:z.string().trim().min(3),artistaId:z.string().optional(),derechosConfirmados:z.union([z.literal('true'),z.literal(true)])});
const permissions = new Set(['songs:delete','songs:edit','songs:review','artists:manage','albums:manage','genres:manage','employees:manage','users:manage','stats:view']);
function token(user){return jwt.sign({ sub:String(user._id) },process.env.JWT_SECRET,{expiresIn:'12h'});}
async function auth(req,res,next){
  try {
    const bearer=req.headers.authorization || '';
    if(!bearer.startsWith('Bearer ')) return res.status(401).json({error:'Inicia sesión.'});
    const payload=jwt.verify(bearer.slice(7),process.env.JWT_SECRET);
    const user=await Usuario.findById(payload.sub);
    if(!user || user.estado!=='activo')return res.status(401).json({error:'Sesión no válida.'});
    req.user=user; next();
  } catch {res.status(401).json({error:'Sesión vencida o no válida.'});}
}
function can(code){return asyncRoute(async(req,res,next)=>{
  if(req.user.rol==='superadmin')return next();
  if(!['administrador','empleado'].includes(req.user.rol))return res.status(403).json({error:'Sin permisos.'});
  const staff=await Empleado.findOne({usuarioId:req.user._id,estado:'activo'});
  if(!staff?.permisos.includes(code))return res.status(403).json({error:`Se requiere el permiso ${code}.`});
  next();
});}
// Permite el acceso si el personal tiene AL MENOS uno de los permisos indicados (solo lectura/listados).
function canAny(...codes){return asyncRoute(async(req,res,next)=>{
  if(req.user.rol==='superadmin')return next();
  if(!['administrador','empleado'].includes(req.user.rol))return res.status(403).json({error:'Sin permisos.'});
  const staff=await Empleado.findOne({usuarioId:req.user._id,estado:'activo'});
  if(!codes.some(code=>staff?.permisos.includes(code)))return res.status(403).json({error:'No tienes permiso para esta sección.'});
  next();
});}
function onlyListener(req,res,next){if(req.user.rol!=='usuario') return res.status(403).json({error:'Solo usuarios musicales pueden crear o editar canciones.'}); next();}
function publicUser(u){return {id:u._id,nombre:u.nombre,correo:u.correo,rol:u.rol};}
async function publicAccount(u){
  let permisos=[];
  if(u.rol==='superadmin')permisos=[...permissions];
  else if(u.rol==='administrador'||u.rol==='empleado'){
    const staff=await Empleado.findOne({usuarioId:u._id,estado:'activo'}).select('permisos').lean();
    permisos=staff?.permisos||[];
  }
  return {...publicUser(u),permisos};
}
function presentSong(song){
  const s=song.toObject ? song.toObject() : {...song};
  delete s.audioKey; delete s.portadaKey; delete s.derechosConfirmados;
  return s;
}
async function audit(user,accion,modulo,registroId){await Bitacora.create({usuarioId:user._id,accion,modulo,registroId});}

app.get('/api/health',(_req,res)=>res.json({ok:true,proyecto:'MusicAlg',version:'0.4.0'}));
app.post('/api/auth/register',asyncRoute(async(req,res)=>{
  const {nombre,correo,password}=schemaCheck(registerSchema,req.body);
  if(await Usuario.exists({correo}))fail('Ese correo ya está registrado.',409);
  const user=await Usuario.create({nombre,correo,passwordHash:await bcrypt.hash(password,12),rol:'usuario'});
  res.status(201).json({token:token(user),user:publicUser(user)});
}));
app.post('/api/auth/login',asyncRoute(async(req,res)=>{
  const {correo,password}=schemaCheck(loginSchema,req.body);
  const user=await Usuario.findOne({correo}).select('+passwordHash');
  if(!user || !(await bcrypt.compare(password,user.passwordHash)) || user.estado!=='activo')fail('Credenciales inválidas.',401);
  user.ultimoAcceso=new Date(); await user.save();
  res.json({token:token(user),user:await publicAccount(user)});
}));
app.get('/api/auth/me',auth,asyncRoute(async(req,res)=>res.json({user:await publicAccount(req.user)})));
app.get('/api/genres',asyncRoute(async(_req,res)=>res.json(await Genero.find({activo:true}).sort({nombre:1}).lean())));
// Listener discovery uses MusicAlg's own authorized catalog.
// No external streaming provider or placeholder data is injected.
// Retratos: el bucket es privado y se entrega una imagen por la API con caché.
app.get('/api/artists/:id/photo',asyncRoute(async(req,res)=>{
  const artist=await Artista.findOne({_id:asId(req.params.id),estado:'activo'}).select('+fotoKey').lean();
  if(!artist?.fotoKey)fail('Foto de artista no disponible.',404);
  const {body,mime,size}=await obtenerPortada(artist.fotoKey);
  res.type(mime).set('Cross-Origin-Resource-Policy','cross-origin').set('Cache-Control','public, max-age=900');
  if(size!=null)res.set('Content-Length',String(size));
  await pipeline(body,res);
}));
app.get('/api/artists',auth,asyncRoute(async(req,res)=>{
  const artists=await Artista.find({estado:'activo'}).select('nombreArtistico descripcion fotoUrl slug pais estilos generos').sort({nombreArtistico:1}).limit(100).lean();
  res.json(artists.map(a=>artistForClient(a,req)));
}));
app.get('/api/artists/:id',auth,asyncRoute(async(req,res)=>{
  const artist=await Artista.findOne({_id:asId(req.params.id),estado:'activo'}).lean();
  if(!artist)fail('Artista no encontrado.',404);
  const [albums,songs,references]=await Promise.all([
    Album.find({artistaId:artist._id,estado:{$ne:'desactivado'}}).sort({anio:-1,nombre:1}).select('nombre portadaUrl descripcion fechaLanzamiento slug anio tipo origen').lean(),
    Cancion.find({artistaId:artist._id,estado:'publicada'}).select('-audioKey').populate('generoId','nombre').sort({createdAt:-1}).limit(50).lean(),
    ReferenciaMusical.find({artistaId:artist._id}).select('clave nombre artistaNombre genero estadoAudio albumId album anio').sort({nombre:1}).limit(100).lean()
  ]);
  res.json({artist:artistForClient(artist,req),albums:albums.map(a=>albumForClient(a,req)),songs,references});
}));
app.get('/api/albums',auth,asyncRoute(async(req,res)=>{
  const albums=await Album.find({estado:{$ne:'desactivado'}}).sort({anio:-1,fechaLanzamiento:-1,createdAt:-1})
    .populate('artistaId','nombreArtistico fotoUrl slug').limit(100).lean();
  res.json(albums.map(album=>({
    ...albumForClient(album,req),
    artistaId:album.artistaId?artistForClient(album.artistaId,req):null
  })));
}));
app.get('/api/albums/:id',auth,asyncRoute(async(req,res)=>{
  const album=await Album.findOne({_id:asId(req.params.id),estado:{$ne:'desactivado'}})
    .populate('artistaId','nombreArtistico fotoUrl slug pais estilos').lean();
  if(!album)fail('Álbum no encontrado.',404);
  const [songs,references]=await Promise.all([
    Cancion.find({albumId:album._id,estado:'publicada'}).select('-audioKey').populate('generoId','nombre').sort({createdAt:1}).lean(),
    ReferenciaMusical.find({albumId:album._id}).select('clave nombre artistaNombre anio genero estadoAudio').sort({nombre:1}).limit(100).lean()
  ]);
  res.json({
    album:{...albumForClient(album,req),artistaId:album.artistaId?artistForClient(album.artistaId,req):null},
    songs,references
  });
}));
app.get('/api/me/recent',auth,asyncRoute(async(req,res)=>{
  const played=await Historial.find({usuarioId:req.user._id}).sort({createdAt:-1}).limit(80)
    .populate({path:'cancionId',match:{estado:'publicada'},select:'-audioKey'});
  const seen=new Set();
  const songs=[];
  for(const entry of played){
    const song=entry.cancionId;
    if(!song||seen.has(String(song._id)))continue;
    seen.add(String(song._id));songs.push(presentSong(song));
    if(songs.length===20)break;
  }
  res.json(songs);
}));
app.get('/api/me/notifications',auth,asyncRoute(async(req,res)=>{
  const notifications=await Notificacion.find({usuarioId:req.user._id}).sort({createdAt:-1}).limit(50).lean();
  res.json(notifications);
}));
app.patch('/api/me/notifications/:id/read',auth,asyncRoute(async(req,res)=>{
  const notification=await Notificacion.findOneAndUpdate(
    {_id:asId(req.params.id),usuarioId:req.user._id},{$set:{leida:true}},{new:true}
  );
  if(!notification)fail('Notificación no encontrada.',404);
  res.json({ok:true});
}));
// Catálogo manual de referencia: los registros NO son reproducibles sin licencia.
app.get('/api/referencias/electronica',asyncRoute(async(req,res)=>{
  const entries=await ReferenciaMusical.find({genero:'Electrónica'})
    .select('clave nombre artistaNombre artistaId albumId genero subgenero album anio portadaUrl estadoPortada estadoAudio qrCodigo')
    .sort({artistaNombre:1,nombre:1}).limit(100)
    .populate('artistaId','nombreArtistico slug fotoUrl')
    .populate('albumId','nombre slug tipo anio portadaUrl').lean();
  res.set('Cache-Control','private, max-age=60').json(entries.map(entry=>({
    ...entry,artistaId:entry.artistaId?artistForClient(entry.artistaId,req):null,
    albumId:entry.albumId?albumForClient(entry.albumId,req):null
  })));
}));
app.get('/api/referencias/electronica/:clave',asyncRoute(async(req,res)=>{
  const item=await ReferenciaMusical.findOne({clave:String(req.params.clave).slice(0,120)})
    .select('clave nombre artistaNombre artistaId albumId genero subgenero album anio portadaUrl estadoPortada estadoAudio qrCodigo')
    .populate('artistaId','nombreArtistico slug fotoUrl')
    .populate('albumId','nombre slug tipo anio portadaUrl').lean();
  if(!item)fail('Ficha de referencia no encontrada.',404);
  res.json({
    referencia:{...item,
      artistaId:item.artistaId?artistForClient(item.artistaId,req):null,
      albumId:item.albumId?albumForClient(item.albumId,req):null
    },
    qrDisponible:!!frontendPublicUrl()
  });
}));
// QR generado localmente, gratis: apunta a una ficha informativa (nunca a audio sin licencia).
// Requiere una URL pública real de MusicAlg; localhost no sirve para compartir por QR.
app.get('/api/referencias/electronica/:clave/qr.png',asyncRoute(async(req,res)=>{
  const item=await ReferenciaMusical.findOne({clave:String(req.params.clave).slice(0,120)}).select('clave').lean();
  if(!item)fail('Ficha de referencia no encontrada.',404);
  const appUrl=requiredFrontendUrl();
  const target=new URL(`${appUrl}/referencia/${encodeURIComponent(item.clave)}`);
  const png=await QRCode.toBuffer(target.href,{type:'png',width:420,margin:2,
    color:{dark:'#043B34',light:'#FFFFFF'}});
  res.type('png').set('Cross-Origin-Resource-Policy','cross-origin').set('Cache-Control','no-store').send(png);
}));
app.get('/api/songs',auth,asyncRoute(async(req,res)=>{
  const page=Math.max(1,Math.min(1000,Number(req.query.page)||1));
  const limit=Math.max(1,Math.min(50,Number(req.query.limit)||20));
  const where={estado:'publicada'};
  if(req.query.generoId)where.generoId=asId(req.query.generoId);
  if(req.query.q){
    const escaped=String(req.query.q).slice(0,80).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    where.$or=[{nombre:new RegExp(escaped,'i')},{artistaNombre:new RegExp(escaped,'i')}];
  }
  const [songs,total]=await Promise.all([
    Cancion.find(where).select('-audioKey').populate('generoId','nombre').sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),
    Cancion.countDocuments(where)
  ]);
  res.json({songs,total,page,pages:Math.ceil(total/limit)});
}));
app.get('/api/songs/:id',auth,asyncRoute(async(req,res)=>{
  const song=await Cancion.findOne({_id:asId(req.params.id),estado:'publicada'}).select('-audioKey').populate('generoId','nombre');
  if(!song)fail('Canción no disponible.',404);
  res.json({song,qrDisponible:!!frontendPublicUrl()});
}));
// Sirve portadas desde el bucket B2 privado. La URL relativa sigue funcionando al migrar de localhost a Alwaysdata.
app.get('/api/songs/:id/cover',asyncRoute(async(req,res)=>{
  const song=await Cancion.findOne({_id:asId(req.params.id),estado:{$ne:'desactivada'}}).select('+portadaKey');
  if(!song?.portadaKey)fail('Portada no disponible.',404);
  const {body,mime,size}=await obtenerPortada(song.portadaKey);
  res.type(mime).set('Cross-Origin-Resource-Policy','cross-origin').set('Cache-Control','public, max-age=900');
  if(size!=null)res.set('Content-Length',String(size));
  await pipeline(body,res);
}));
app.get('/api/songs/:id/playback',auth,asyncRoute(async(req,res)=>{
  const song=await Cancion.findOne({_id:asId(req.params.id),estado:'publicada'}).select('+audioKey');
  if(!song)fail('Canción no disponible.',404);
  const url=await crearEnlaceTemporal(song.audioKey);
  res.set('Cache-Control','no-store').json({url,expiresIn:300});
}));
// QR de canciones realmente publicadas: el PNG no requiere servicio de terceros.
app.get('/api/songs/:id/qr.png',asyncRoute(async(req,res)=>{
  const song=await Cancion.findOne({_id:asId(req.params.id),estado:'publicada'}).select('_id').lean();
  if(!song)fail('Canción no disponible.',404);
  const appUrl=requiredFrontendUrl();
  const target=new URL(`${appUrl.replace(/\/+$/,'')}/song/${encodeURIComponent(String(song._id))}`);
  const png=await QRCode.toBuffer(target.href,{type:'png',width:420,margin:2,
    color:{dark:'#043B34',light:'#FFFFFF'}});
  res.type('png').set('Cross-Origin-Resource-Policy','cross-origin').set('Cache-Control','no-store').send(png);
}));
app.post('/api/songs/:id/played',auth,asyncRoute(async(req,res)=>{
  const song=await Cancion.findOne({_id:asId(req.params.id),estado:'publicada'});
  if(!song)fail('Canción no disponible.',404);
  await Promise.all([Historial.create({usuarioId:req.user._id,cancionId:song._id}), Cancion.updateOne({_id:song._id},{$inc:{reproducciones:1}})]);
  res.status(201).json({ok:true});
}));
// Seguir artistas desde la cuenta del oyente; las cifras del perfil provienen
// del catálogo real, nunca de oyentes o seguidores ficticios.
app.get('/api/me/artist-follows',auth,asyncRoute(async(req,res)=>{
  const followed=await ArtistaSeguido.find({usuarioId:req.user._id})
    .select('artistaId').sort({createdAt:-1}).lean();
  res.set('Cache-Control','no-store').json({artistIds:followed.map(x=>String(x.artistaId))});
}));
app.put('/api/me/artist-follows/:id',auth,asyncRoute(async(req,res)=>{
  const id=asId(req.params.id);
  const exists=await Artista.exists({_id:id,estado:'activo'});
  if(!exists)fail('Artista no disponible.',404);
  await ArtistaSeguido.updateOne({usuarioId:req.user._id,artistaId:id},
    {$setOnInsert:{usuarioId:req.user._id,artistaId:id}},{upsert:true});
  res.set('Cache-Control','no-store').json({ok:true,following:true});
}));
app.delete('/api/me/artist-follows/:id',auth,asyncRoute(async(req,res)=>{
  await ArtistaSeguido.deleteOne({usuarioId:req.user._id,artistaId:asId(req.params.id)});
  res.set('Cache-Control','no-store').json({ok:true,following:false});
}));
app.get('/api/me/favorites',auth,asyncRoute(async(req,res)=>{
  const favs=await Favorito.find({usuarioId:req.user._id}).sort({createdAt:-1}).populate({path:'cancionId',match:{estado:'publicada'},select:'-audioKey'});
  res.json(favs.map(x=>x.cancionId).filter(Boolean));
}));
app.put('/api/me/favorites/:id',auth,asyncRoute(async(req,res)=>{
  const song=await Cancion.exists({_id:asId(req.params.id),estado:'publicada'});if(!song)fail('Canción no disponible.',404);
  await Favorito.updateOne({usuarioId:req.user._id,cancionId:req.params.id},{$setOnInsert:{usuarioId:req.user._id,cancionId:req.params.id}},{upsert:true});
  res.json({ok:true});
}));
app.delete('/api/me/favorites/:id',auth,asyncRoute(async(req,res)=>{
  await Favorito.deleteOne({usuarioId:req.user._id,cancionId:asId(req.params.id)});res.json({ok:true});
}));
app.get('/api/me/playlists',auth,asyncRoute(async(req,res)=>res.json(await Playlist.find({usuarioId:req.user._id}).lean())));
app.get('/api/me/playlists/:id',auth,asyncRoute(async(req,res)=>{
  const playlist=await Playlist.findOne({_id:asId(req.params.id),usuarioId:req.user._id})
    .populate({path:'canciones',match:{estado:'publicada'},select:'-audioKey'});
  if(!playlist)fail('Playlist no encontrada.',404);
  res.json({playlist});
}));
app.post('/api/me/playlists',auth,asyncRoute(async(req,res)=>{
  const data=schemaCheck(z.object({nombre:z.string().trim().min(1).max(100),descripcion:z.string().max(500).optional()}),req.body);
  res.status(201).json(await Playlist.create({...data,usuarioId:req.user._id}));
}));
app.post('/api/me/playlists/:id/songs/:songId',auth,asyncRoute(async(req,res)=>{
  const pl=await Playlist.findOne({_id:asId(req.params.id),usuarioId:req.user._id});if(!pl)fail('Playlist no encontrada.',404);
  const song=await Cancion.exists({_id:asId(req.params.songId),estado:'publicada'});if(!song)fail('Canción no disponible.',404);
  if(!pl.canciones.some(x=>String(x)===req.params.songId))pl.canciones.push(req.params.songId);
  await pl.save();res.json(pl);
}));
// Las fichas informativas son un catálogo distinto del audio publicado.
// Lectura para personal autorizado a ver estadísticas; carga inicial solo superadmin.
// Edición del catálogo escolar: únicamente superadmin puede cambiar datos.
// ---------- Artistas y álbumes: ver, crear, editar y desactivar (borrado lógico) ----------
const artistFields={
  nombreArtistico:z.string().trim().min(2).max(100),
  descripcion:z.string().trim().max(1500),
  pais:z.string().trim().max(80),
  estilos:z.array(z.string().trim().min(1).max(40)).max(6)
};
const artistCreateSchema=z.object({
  nombreArtistico:artistFields.nombreArtistico,
  descripcion:artistFields.descripcion.default(''),
  pais:artistFields.pais.default(''),
  estilos:artistFields.estilos.default([])
}).strict();
const artistEditSchema=z.object(artistFields).partial().strict().refine(x=>Object.keys(x).length>0,'No hay cambios.');
const albumFields={
  nombre:z.string().trim().min(1).max(150),
  descripcion:z.string().trim().max(1500),
  tipo:z.enum(['album','ep','sencillo']),
  anio:z.coerce.number().int().min(1900).max(new Date().getFullYear()+1)
};
const albumCreateSchema=z.object({
  nombre:albumFields.nombre,tipo:albumFields.tipo.default('album'),anio:albumFields.anio,
  descripcion:albumFields.descripcion.default(''),artistaId:z.string().min(1)
}).strict();
const albumEditSchema=z.object({...albumFields,artistaId:z.string().min(1)}).partial().strict().refine(x=>Object.keys(x).length>0,'No hay cambios.');
function requireSuperadmin(req){
  if(req.user.rol!=='superadmin')fail('Esta acción requiere ser superadministrador.',403);
}
function slugify(text){
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'artista';
}
async function uniqueArtistSlug(name){
  const base=slugify(name);let slug=base,n=2;
  while(await Artista.exists({slug}))slug=`${base}-${n++}`;
  return slug;
}
app.get('/api/admin/artists',auth,canAny('artists:manage','stats:view'),asyncRoute(async(req,res)=>{
  const artists=await Artista.find().select('nombreArtistico slug descripcion pais estilos fotoUrl estado')
    .sort({nombreArtistico:1}).limit(300).lean();
  res.set('Cache-Control','no-store').json(artists.map(item=>artistForClient(item,req)));
}));
const artistPhotoUpload=multer({
  storage:multer.memoryStorage(),
  limits:{fileSize:500*1024,files:1},
  fileFilter(_req,file,cb){
    if(file.fieldname==='photo'&&['image/jpeg','image/png','image/webp'].includes(file.mimetype))return cb(null,true);
    cb(new Error('Archivo no permitido. Foto: JPG, PNG o WEBP.'));
  }
});
app.post('/api/admin/artists/:id/photo',auth,can('artists:manage'),artistPhotoUpload.single('photo'),asyncRoute(async(req,res)=>{
  if(!req.file)fail('Selecciona una fotografía.');
  const id=asId(req.params.id);
  const artist=await Artista.findById(id).select('+fotoKey');
  if(!artist)fail('Artista no encontrado.',404);
  const oldKey=artist.fotoKey;
  const newKey=await subirFotoArtista(req.file,id);
  artist.fotoKey=newKey;
  artist.fotoUrl=`/api/artists/${String(id)}/photo?v=${Date.now()}`;
  try {await artist.save();}
  catch(err){await eliminarFotoArtista(newKey,id).catch(()=>{});throw err;}
  await audit(req.user,'actualizar_foto','artistas',artist._id);
  if(oldKey&&oldKey!==newKey)await eliminarFotoArtista(oldKey,id).catch(err=>console.warn('No se pudo retirar foto anterior:',err?.message));
  res.set('Cache-Control','no-store').json({ok:true,artist:artistForClient(artist,req)});
}));
app.post('/api/admin/artists',auth,can('artists:manage'),asyncRoute(async(req,res)=>{
  const fields=schemaCheck(artistCreateSchema,req.body);
  const artist=await Artista.create({...fields,slug:await uniqueArtistSlug(fields.nombreArtistico),estado:'activo'});
  await audit(req.user,'crear','artistas',artist._id);
  res.status(201).json({ok:true,artist:artistForClient(artist,req)});
}));
app.patch('/api/admin/artists/:id',auth,can('artists:manage'),asyncRoute(async(req,res)=>{
  const fields=schemaCheck(artistEditSchema,req.body);
  const artist=await Artista.findById(asId(req.params.id));
  if(!artist)fail('Artista no encontrado.',404);
  Object.assign(artist,fields);
  await artist.save();
  // Mantener el nombre mostrado en las canciones y fichas ligadas al artista.
  if(fields.nombreArtistico){
    await Promise.all([
      Cancion.updateMany({artistaId:artist._id},{$set:{artistaNombre:artist.nombreArtistico}}),
      ReferenciaMusical.updateMany({artistaId:artist._id},{$set:{artistaNombre:artist.nombreArtistico}})
    ]);
  }
  await audit(req.user,'editar','artistas',artist._id);
  res.set('Cache-Control','no-store').json({ok:true,artist:artistForClient(artist,req)});
}));
// Borrado lógico: el perfil deja de mostrarse, pero se conservan canciones y álbumes.
app.delete('/api/admin/artists/:id',auth,can('artists:manage'),asyncRoute(async(req,res)=>{
  const artist=await Artista.findByIdAndUpdate(asId(req.params.id),{estado:'suspendido'},{new:true});
  if(!artist)fail('Artista no encontrado.',404);
  await audit(req.user,'desactivar','artistas',artist._id);
  res.json({ok:true,mensaje:'Artista desactivado; se conserva su historial.'});
}));
app.patch('/api/admin/artists/:id/restore',auth,can('artists:manage'),asyncRoute(async(req,res)=>{
  const artist=await Artista.findByIdAndUpdate(asId(req.params.id),{estado:'activo'},{new:true});
  if(!artist)fail('Artista no encontrado.',404);
  await audit(req.user,'restaurar','artistas',artist._id);
  res.json({ok:true});
}));

app.get('/api/admin/albums',auth,canAny('albums:manage','stats:view'),asyncRoute(async(req,res)=>{
  const albums=await Album.find().sort({anio:-1,createdAt:-1})
    .populate('artistaId','nombreArtistico fotoUrl slug').limit(300).lean();
  res.set('Cache-Control','no-store').json(albums.map(album=>({
    ...albumForClient(album,req),
    artistaId:album.artistaId?artistForClient(album.artistaId,req):null
  })));
}));
app.post('/api/admin/albums',auth,can('albums:manage'),asyncRoute(async(req,res)=>{
  const fields=schemaCheck(albumCreateSchema,req.body);
  if(!await Artista.exists({_id:asId(fields.artistaId)}))fail('El artista no existe.',400);
  const album=await Album.create({...fields,origen:'propio',estado:'activo'});
  await audit(req.user,'crear','albumes',album._id);
  res.status(201).json({ok:true,album:albumForClient(album,req)});
}));
app.patch('/api/admin/albums/:id',auth,can('albums:manage'),asyncRoute(async(req,res)=>{
  const fields=schemaCheck(albumEditSchema,req.body);
  if(fields.artistaId&&!await Artista.exists({_id:asId(fields.artistaId)}))fail('El artista no existe.',400);
  const album=await Album.findById(asId(req.params.id));
  if(!album)fail('Álbum no encontrado.',404);
  Object.assign(album,fields);
  await album.save();
  // Mantener coherentes las fichas enlazadas si se edita un lanzamiento informativo.
  if(album.origen==='referencia'&&(fields.nombre||fields.anio)){
    await ReferenciaMusical.updateMany({albumId:album._id},{$set:{album:album.nombre,anio:album.anio}});
  }
  await audit(req.user,'editar','albumes',album._id);
  res.set('Cache-Control','no-store').json({ok:true,album:albumForClient(album,req)});
}));
app.delete('/api/admin/albums/:id',auth,can('albums:manage'),asyncRoute(async(req,res)=>{
  const album=await Album.findByIdAndUpdate(asId(req.params.id),{estado:'desactivado'},{new:true});
  if(!album)fail('Álbum no encontrado.',404);
  await audit(req.user,'desactivar','albumes',album._id);
  res.json({ok:true,mensaje:'Álbum desactivado; se conservan sus canciones.'});
}));
app.patch('/api/admin/albums/:id/restore',auth,can('albums:manage'),asyncRoute(async(req,res)=>{
  const album=await Album.findByIdAndUpdate(asId(req.params.id),{estado:'activo'},{new:true});
  if(!album)fail('Álbum no encontrado.',404);
  await audit(req.user,'restaurar','albumes',album._id);
  res.json({ok:true});
}));
app.get('/api/admin/references',auth,can('stats:view'),asyncRoute(async(_req,res)=>{
  const entries=await ReferenciaMusical.find({genero:'Electrónica'})
    .select('clave nombre artistaNombre genero subgenero album anio estadoAudio estadoPortada qrCodigo')
    .sort({artistaNombre:1,nombre:1}).limit(100).lean();
  res.set('Cache-Control','no-store').json(entries);
}));
// Se deshabilita la recarga de las 25 fichas de demostración.
app.post('/api/admin/references/seed',auth,(_req,res)=>res.status(410).json({error:'La carga de referencias de demostración está deshabilitada.'}));
// Métricas calculadas exclusivamente con registros reales de MongoDB.
// Los agregados agrupan por mes UTC para que cada intervalo tenga un identificador estable.
app.get('/api/admin/stats',auth,can('stats:view'),asyncRoute(async(_req,res)=>{
  const firstMonth = new Date();
  firstMonth.setUTCHours(0,0,0,0);
  firstMonth.setUTCDate(1);
  firstMonth.setUTCMonth(firstMonth.getUTCMonth() - 11);
  const monthKey = date => date.toISOString().slice(0,7);
  const timeline = Array.from({length:12},(_,i)=>{
    const d=new Date(firstMonth);
    d.setUTCMonth(d.getUTCMonth()+i);
    return {mes:monthKey(d), reproducciones:0, registradas:0};
  });
  const groupMonths = [{$match:{createdAt:{$gte:firstMonth}}},{$group:{_id:{$dateToString:{format:'%Y-%m',date:'$createdAt',timezone:'UTC'}},total:{$sum:1}}}];
  const [usuarios,canciones,pendientes,generos,bloqueados,empleados,reproducciones,playlists,favoritos,referencias,
    reproduccionesPorMes,cancionesPorMes,publicadasPorGenero,referenciasPorGenero,listaGeneros,recientes,referenciasRecientes,actividad] = await Promise.all([
    Usuario.countDocuments({rol:'usuario'}),
    Cancion.countDocuments({estado:'publicada'}),
    Cancion.countDocuments({estado:'pendiente'}),
    Genero.countDocuments({activo:true}),
    Usuario.countDocuments({rol:'usuario',estado:'suspendido'}),
    Empleado.countDocuments({estado:'activo'}),
    Historial.countDocuments(),Playlist.countDocuments(),Favorito.countDocuments(),ReferenciaMusical.countDocuments({genero:'Electrónica'}),
    Historial.aggregate(groupMonths),Cancion.aggregate(groupMonths),
    Cancion.aggregate([{$match:{estado:'publicada'}},{$group:{_id:'$generoId',total:{$sum:1}}}]),
    ReferenciaMusical.aggregate([{$group:{_id:'$genero',total:{$sum:1}}}]),
    Genero.find({activo:true}).select('_id nombre').sort({nombre:1}).lean(),
    Cancion.find().select('nombre artistaNombre generoId estado createdAt').populate('generoId','nombre').sort({createdAt:-1}).limit(6).lean(),
    ReferenciaMusical.find().select('nombre artistaNombre genero createdAt').sort({createdAt:-1}).limit(6).lean(),
    Bitacora.find().select('accion modulo createdAt usuarioId').populate('usuarioId','nombre').sort({createdAt:-1}).limit(5).lean()
  ]);
  const byMonth=new Map(timeline.map((item,i)=>[item.mes,i]));
  for(const row of reproduccionesPorMes){const i=byMonth.get(row._id);if(i!==undefined)timeline[i].reproducciones=row.total;}
  for(const row of cancionesPorMes){const i=byMonth.get(row._id);if(i!==undefined)timeline[i].registradas=row.total;}
  const genreCounts=new Map(publicadasPorGenero.map(x=>[String(x._id),x.total]));
  const normalizeGenre=name=>String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es').trim();
  const referenceCounts=new Map(referenciasPorGenero.map(x=>[normalizeGenre(x._id),x.total]));
  const porGenero=listaGeneros.map(g=>({
    id:String(g._id),nombre:g.nombre,
    canciones:genreCounts.get(String(g._id))||0,
    referencias:referenceCounts.get(normalizeGenre(g.nombre))||0
  })).sort((a,b)=>(b.canciones+b.referencias)-(a.canciones+a.referencias)||a.nombre.localeCompare(b.nombre,'es'));
  res.set('Cache-Control','no-store').json({
    usuarios,canciones,pendientes,generos,bloqueados,empleados,reproducciones,playlists,favoritos,referencias,
    timeline,porGenero,
    recientes:recientes.map(s=>({id:String(s._id),nombre:s.nombre,artista:s.artistaNombre,genero:s.generoId?.nombre||'Sin género',estado:s.estado,fecha:s.createdAt})),
    referenciasRecientes:referenciasRecientes.map(s=>({id:String(s._id),nombre:s.nombre,artista:s.artistaNombre,genero:s.genero,fecha:s.createdAt})),
    actividad:actividad.map(a=>({id:String(a._id),accion:a.accion,modulo:a.modulo,usuario:a.usuarioId?.nombre||'Sistema',fecha:a.createdAt}))
  });
}));
app.get('/api/admin/songs',auth,canAny('songs:delete','songs:edit','songs:review'),asyncRoute(async(req,res)=>{
  const status=String(req.query.estado||'');const where=status?{estado:status}:{};
  const songs=await Cancion.find(where).select('-audioKey').sort({createdAt:-1}).limit(100).populate('generoId','nombre');
  res.json(songs.map(presentSong));
}));
// Catálogo administrativo: solo grabaciones enviadas por usuarios.
app.get('/api/admin/catalog',auth,canAny('songs:delete','songs:edit','songs:review'),asyncRoute(async(_req,res)=>{
  const songs=await Cancion.find().select('-audioKey').sort({createdAt:-1}).limit(100).populate('generoId','nombre');
  res.set('Cache-Control','no-store').json({songs:songs.map(presentSong),references:[]});
}));
app.post('/api/admin/genres',auth,can('genres:manage'),asyncRoute(async(req,res)=>{
  const {nombre}=schemaCheck(z.object({nombre:z.string().trim().min(2).max(80)}),req.body);
  const genero=await Genero.create({nombre});await audit(req.user,'crear','generos',genero._id);res.status(201).json(genero);
}));
// Se guarda el ID real y el nombre canónico del artista; no se vincula por texto libre.
async function artistAssignment(artistId){
  const artist=await Artista.findOne({_id:asId(artistId),estado:'activo'}).select('_id nombreArtistico').lean();
  if(!artist)fail('El artista elegido no está disponible.',400);
  return {artistaId:artist._id,artistaNombre:artist.nombreArtistico};
}
async function applyArtistAssignment(data,song){
  if(Object.hasOwn(data,'artistaId')){
    if(data.artistaId)Object.assign(data,await artistAssignment(data.artistaId));
    else data.artistaId=null;
  }else if(song?.artistaId&&data.artistaNombre&&data.artistaNombre!==song.artistaNombre){
    // Compatibilidad: un cliente antiguo que cambia el nombre deja de estar vinculado.
    data.artistaId=null;
  }
}
async function createSong(req,res){
  const fields=schemaCheck(songSchema,req.body);
  if(fields.artistaId)Object.assign(fields,await artistAssignment(fields.artistaId));
  else delete fields.artistaId;
  const genero=await Genero.exists({_id:asId(fields.generoId),activo:true});if(!genero)fail('El género no existe.',400);
  const audio=req.files?.audio?.[0],cover=req.files?.cover?.[0];
  if(!audio)fail('Adjunta un archivo de audio.');
  if(cover?.size>4*1024*1024)fail('La portada supera los 4 MB.');
  const {key,mime}=await subirAudio(audio,req.user._id);
  const coverKey=cover?await subirPortada(cover,req.user._id):null;
  const songId=new mongoose.Types.ObjectId();
  const song=await Cancion.create({
    _id:songId,...fields, derechosConfirmados:true, audioKey:key, audioMime:mime,
    portadaKey:coverKey||undefined,
    portadaUrl:coverKey?`/api/songs/${String(songId)}/cover`:undefined,
    origen:'propio',creadoPor:req.user._id,estado:'pendiente',
    qrCodigo:randomBytes(7).toString('hex')
  });
  if(frontendPublicUrl()){
    await QRCancion.create({cancionId:song._id,codigo:song.qrCodigo,urlDestino:`${frontendPublicUrl()}/song/${song._id}`});
  }
  await Solicitud.create({usuarioId:req.user._id,cancionId:song._id});
  await audit(req.user,'solicitar','canciones',song._id);
  res.status(201).json({song:presentSong(song)});
}
// Solo las cuentas de usuario crean canciones; el administrador no tiene una ruta de carga.
app.post('/api/me/submissions',auth,onlyListener,upload.fields([{name:'audio',maxCount:1},{name:'cover',maxCount:1}]),asyncRoute((req,res)=>createSong(req,res)));
app.get('/api/me/submissions',auth,onlyListener,asyncRoute(async(req,res)=>res.json(await Solicitud.find({usuarioId:req.user._id}).populate('cancionId','nombre estado').sort({createdAt:-1}))));
app.get('/api/admin/submissions',auth,can('songs:review'),asyncRoute(async(req,res)=>res.json(await Solicitud.find({estado:'pendiente'}).populate('cancionId','nombre artistaNombre').sort({createdAt:1}))));
app.post('/api/admin/submissions/:id/approve',auth,can('songs:review'),asyncRoute(async(req,res)=>{
  const sol=await Solicitud.findOne({_id:asId(req.params.id),estado:'pendiente'});if(!sol)fail('Solicitud no encontrada.',404);
  await Cancion.updateOne({_id:sol.cancionId,estado:'pendiente'},{$set:{estado:'publicada'}});
  sol.estado='aprobada';sol.revisadoPor=req.user._id;sol.fechaRevision=new Date();await sol.save();
  await audit(req.user,'aprobar','solicitudes',sol._id);res.json({ok:true});
}));
// Edición de canción del propio usuario: nunca cambia propiedad, licencia, audio ni estado.
const ownSongEditSchema=z.object({
  nombre:z.string().trim().min(1).max(200).optional(),
  artistaNombre:z.string().trim().min(1).max(100).optional(),
  artistaId:z.string().nullable().optional(),
  generoId:z.string().optional(),
  tipo:z.enum(['cancion','instrumental','remix','en_vivo']).optional(),
  clasificacion:z.enum(['todo_publico','explicita']).optional()
}).strict().refine(x=>Object.keys(x).length>0,'No hay cambios.');
app.get('/api/me/songs',auth,onlyListener,asyncRoute(async(req,res)=>{
  res.json(await Cancion.find({creadoPor:req.user._id}).select('-audioKey').populate('generoId','nombre').sort({createdAt:-1}).lean());
}));
app.patch('/api/me/songs/:id',auth,onlyListener,asyncRoute(async(req,res)=>{
  const data=schemaCheck(ownSongEditSchema,req.body);
  if(data.generoId && !(await Genero.exists({_id:asId(data.generoId),activo:true})))fail('Género no disponible.');
  const song=await Cancion.findOne({_id:asId(req.params.id),creadoPor:req.user._id,estado:{$ne:'desactivada'}});
  if(!song)fail('Canción propia no encontrada o desactivada.',404);
  await applyArtistAssignment(data,song);
  Object.assign(song,data);
  // Una canción publicada modificada requiere revisión de nuevo.
  if(song.estado==='publicada'){
    song.estado='pendiente';
    await Solicitud.updateOne({cancionId:song._id},{$set:{estado:'pendiente'},$unset:{revisadoPor:1,fechaRevision:1,motivoRechazo:1}},{upsert:true});
  }
  await song.save();
  await audit(req.user,'editar_propia','canciones',song._id);
  res.json({song:presentSong(song)});
}));
// CRUD administrativo de géneros; borrado lógico para no romper canciones históricas.
app.get('/api/admin/genres',auth,can('genres:manage'),asyncRoute(async(_req,res)=>res.json(await Genero.find().sort({nombre:1}).lean())));
app.patch('/api/admin/genres/:id',auth,can('genres:manage'),asyncRoute(async(req,res)=>{
  const data=schemaCheck(z.object({nombre:z.string().trim().min(2).max(80).optional(),descripcion:z.string().trim().max(500).optional()}).strict().refine(x=>Object.keys(x).length>0),req.body);
  const genre=await Genero.findByIdAndUpdate(asId(req.params.id),{$set:data},{new:true,runValidators:true});
  if(!genre)fail('Género no encontrado.',404);
  await audit(req.user,'editar','generos',genre._id);res.json(genre);
}));
app.delete('/api/admin/genres/:id',auth,can('genres:manage'),asyncRoute(async(req,res)=>{
  const genre=await Genero.findById(asId(req.params.id));if(!genre)fail('Género no encontrado.',404);
  if(await Cancion.exists({generoId:genre._id,estado:{$ne:'desactivada'}}))fail('Este género tiene canciones activas o pendientes; reasígnalas antes de desactivarlo.',409);
  genre.activo=false;await genre.save();await audit(req.user,'desactivar','generos',genre._id);res.json({ok:true});
}));
app.patch('/api/admin/genres/:id/restore',auth,can('genres:manage'),asyncRoute(async(req,res)=>{
  const genre=await Genero.findByIdAndUpdate(asId(req.params.id),{$set:{activo:true}},{new:true});
  if(!genre)fail('Género no encontrado.',404);await audit(req.user,'reactivar','generos',genre._id);res.json(genre);
}));
// Usuarios registrados: solo se pueden bloquear cuentas normales, no cuentas de personal.
app.get('/api/admin/users',auth,can('users:manage'),asyncRoute(async(_req,res)=>{
  res.json(await Usuario.find({rol:'usuario'}).select('nombre correo rol estado createdAt').sort({createdAt:-1}).limit(500).lean());
}));
app.patch('/api/admin/users/:id/status',auth,can('users:manage'),asyncRoute(async(req,res)=>{
  const {estado}=schemaCheck(z.object({estado:z.enum(['activo','suspendido'])}).strict(),req.body);
  const target=await Usuario.findOneAndUpdate({_id:asId(req.params.id),rol:'usuario'},{$set:{estado}},{new:true});
  if(!target)fail('Usuario no encontrado.',404);
  await audit(req.user,estado==='activo'?'desbloquear':'bloquear','usuarios',target._id);
  res.json({user:{id:target._id,nombre:target.nombre,estado:target.estado}});
}));
app.get('/api/admin/employees',auth,can('employees:manage'),asyncRoute(async(_req,res)=>{
  res.json(await Empleado.find().populate('usuarioId','nombre correo rol estado').sort({createdAt:-1}).lean());
}));
app.patch('/api/admin/employees/:id',auth,can('employees:manage'),asyncRoute(async(req,res)=>{
  if(req.user.rol!=='superadmin')fail('Solo el superadmin puede modificar empleados.',403);
  const data=schemaCheck(z.object({puesto:z.string().trim().min(2).max(100).optional(),permisos:z.array(z.string()).optional(),estado:z.enum(['activo','suspendido']).optional()}).strict().refine(x=>Object.keys(x).length>0),req.body);
  if(data.permisos?.some(x=>!permissions.has(x)))fail('Permiso inválido.');
  const employee=await Empleado.findById(asId(req.params.id));if(!employee)fail('Empleado no encontrado.',404);
  Object.assign(employee,data);await employee.save();
  if(data.estado)await Usuario.updateOne({_id:employee.usuarioId,rol:{$ne:'superadmin'}},{$set:{estado:data.estado}});
  await audit(req.user,'editar','empleados',employee._id);res.json({ok:true});
}));
app.delete('/api/admin/employees/:id',auth,can('employees:manage'),asyncRoute(async(req,res)=>{
  if(req.user.rol!=='superadmin')fail('Solo el superadmin puede desactivar empleados.',403);
  const employee=await Empleado.findById(asId(req.params.id));if(!employee)fail('Empleado no encontrado.',404);
  employee.estado='suspendido';await employee.save();
  await Usuario.updateOne({_id:employee.usuarioId,rol:{$ne:'superadmin'}},{$set:{estado:'suspendido'}});
  await audit(req.user,'desactivar','empleados',employee._id);res.json({ok:true});
}));
app.delete('/api/admin/songs/:id',auth,can('songs:delete'),asyncRoute(async(req,res)=>{
  const song=await Cancion.findByIdAndUpdate(asId(req.params.id),{estado:'desactivada'},{new:true});
  if(!song)fail('Canción no encontrada.',404);
  await audit(req.user,'desactivar','canciones',song._id);
  res.json({ok:true,mensaje:'Canción desactivada; se conservan los históricos.'});
}));
// El administrador edita los DATOS de cualquier canción; nunca el audio ni el propietario.
const adminSongEditSchema=z.object({
  nombre:z.string().trim().min(1).max(200),
  artistaNombre:z.string().trim().min(1).max(100),
  artistaId:z.string().nullable(),
  generoId:z.string().min(1),
  tipo:z.enum(['cancion','instrumental','remix','en_vivo']),
  clasificacion:z.enum(['todo_publico','explicita'])
}).partial().strict().refine(x=>Object.keys(x).length>0,'No hay cambios.');
app.patch('/api/admin/songs/:id',auth,can('songs:edit'),asyncRoute(async(req,res)=>{
  const data=schemaCheck(adminSongEditSchema,req.body);
  if(data.generoId&&!(await Genero.exists({_id:asId(data.generoId),activo:true})))fail('Género no disponible.');
  const song=await Cancion.findById(asId(req.params.id));
  if(!song)fail('Canción no encontrada.',404);
  await applyArtistAssignment(data,song);
  Object.assign(song,data);
  await song.save();
  await audit(req.user,'editar','canciones',song._id);
  res.json({song:presentSong(song)});
}));
// Restaurar: respeta la revisión. Si la canción nunca fue aprobada vuelve a «pendiente».
app.patch('/api/admin/songs/:id/restore',auth,can('songs:delete'),asyncRoute(async(req,res)=>{
  const song=await Cancion.findOne({_id:asId(req.params.id),estado:'desactivada'});
  if(!song)fail('Canción desactivada no encontrada.',404);
  const request=await Solicitud.findOne({cancionId:song._id});
  song.estado=(!request||request.estado==='aprobada')?'publicada':'pendiente';
  await song.save();
  await audit(req.user,'restaurar','canciones',song._id);
  res.json({ok:true,estado:song.estado});
}));
app.post('/api/admin/employees',auth,can('employees:manage'),asyncRoute(async(req,res)=>{
  // Solo el superadmin crea cuentas con privilegios en esta etapa.
  if(req.user.rol!=='superadmin')fail('Solo el superadmin puede dar de alta empleados.',403);
  const data=schemaCheck(z.object({
    nombre:z.string().min(2),correo:z.email().transform(x=>x.toLowerCase()),password:z.string().min(12),
    puesto:z.string().min(2),rol:z.enum(['empleado','administrador']),
    permisos:z.array(z.string()).default([])
  }),req.body);
  if(data.permisos.some(x=>!permissions.has(x)))fail('Se especificó un permiso no reconocido.');
  if(await Usuario.exists({correo:data.correo}))fail('Correo ya registrado.',409);
  const user=await Usuario.create({nombre:data.nombre,correo:data.correo,passwordHash:await bcrypt.hash(data.password,12),rol:data.rol});
  await Empleado.create({usuarioId:user._id,numeroEmpleado:`MA-${randomBytes(4).toString('hex').toUpperCase()}`,puesto:data.puesto,permisos:data.permisos,registradoPor:req.user._id});
  await audit(req.user,'crear','empleados',user._id);res.status(201).json({user:publicUser(user)});
}));
app.use((_req,res)=>res.status(404).json({error:'Ruta inexistente.'}));
app.use((err,_req,res,_next)=>{
  if(err.code===11000)return res.status(409).json({error:'Registro duplicado.'});
  if(err instanceof multer.MulterError)return res.status(400).json({error:`Archivo rechazado: ${err.message}`});
  if(err.name==='ValidationError' || err.name==='CastError')return res.status(400).json({error:'Datos inválidos.'});
  if(err.message?.startsWith('Archivo no permitido.'))return res.status(400).json({error:err.message});
  console.error(err);
  res.status(err.status||500).json({error:err.status?err.message:'Error interno del servidor.'});
});
const port=Number(process.env.PORT||4000);
// Alwaysdata entrega IP IPv6 y PORT a sus sitios Node.js; no forzar 0.0.0.0.
const host=process.env.IP||process.env.HOST||'::';
await mongoose.connect(process.env.MONGODB_URI);
app.listen(port,host,()=>console.log(`MusicAlg API escuchando en ${host}:${port}`));
