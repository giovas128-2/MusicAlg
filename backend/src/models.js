import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const id = { type: Schema.Types.ObjectId };
const standard = { timestamps: true, versionKey: false };
const lower = { type: String, trim: true, lowercase: true, required: true };

const userSchema = new Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 100 },
  correo: { ...lower, unique: true },
  passwordHash: { type: String, required: true, select: false },
  rol: { type: String, enum: ['usuario', 'empleado', 'administrador', 'superadmin'], default: 'usuario' },
  estado: { type: String, enum: ['activo', 'suspendido'], default: 'activo' },
  fotoPerfil: String, ultimoAcceso: Date
}, standard);
export const Usuario = model('Usuario', userSchema, 'usuarios');

const empleadoSchema = new Schema({
  usuarioId: { ...id, ref: 'Usuario', required: true, unique: true },
  numeroEmpleado: { type: String, unique: true, required: true },
  puesto: { type: String, default: 'Moderación' },
  permisos: [{ type: String }],
  estado: { type: String, enum: ['activo', 'suspendido'], default: 'activo' },
  registradoPor: { ...id, ref: 'Usuario' }
}, standard);
export const Empleado = model('Empleado', empleadoSchema, 'empleados');

const generoSchema = new Schema({
  nombre: { type: String, required: true, unique: true, trim: true },
  descripcion: String, imagenUrl: String, activo: { type: Boolean, default: true }
}, standard);
export const Genero = model('Genero', generoSchema, 'generos');

const artistaSchema = new Schema({
  nombreArtistico: { type: String, required: true, trim: true },
  slug: { type:String, trim:true, unique:true, sparse:true },
  descripcion: String, fotoUrl: String, fotoKey: {type:String,select:false},
  pais:String, estilos:[String],
  usuarioId: { ...id, ref: 'Usuario' },
  generos: [{ ...id, ref: 'Genero' }],
  estado: { type: String, enum: ['activo','suspendido'], default: 'activo' }
}, standard);
export const Artista = model('Artista', artistaSchema, 'artistas');

const albumSchema = new Schema({
  nombre: { type: String, required: true, trim: true },
  artistaId: { ...id, ref: 'Artista', required: true },
  // slug solo para lanzamientos del catálogo informativo; no afecta álbumes existentes
  slug: { type:String,trim:true,unique:true,sparse:true },
  origen: { type:String,enum:['propio','referencia'],default:'propio' },
  tipo: { type:String,enum:['album','ep','sencillo'],default:'album' },
  anio: Number,
  portadaUrl: String, fechaLanzamiento: Date, descripcion: String,
  // Borrado lógico: los álbumes desactivados no se muestran a los oyentes.
  estado: { type: String, enum: ['activo','desactivado'], default: 'activo' }
}, standard);
export const Album = model('Album', albumSchema, 'albumes');

const songSchema = new Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 200 },
  tipo: { type: String, enum: ['cancion','instrumental','remix','en_vivo'], default: 'cancion' },
  duracion: { type: Number, required: true, min: 1 },
  generoId: { ...id, ref: 'Genero', required: true },
  generosSecundarios: [{ ...id, ref: 'Genero' }],
  clasificacion: { type: String, enum: ['todo_publico','explicita'], default: 'todo_publico' },
  fecha: Date, portadaUrl: String, portadaKey: {type:String,select:false},
  artistaId: { ...id, ref: 'Artista' }, albumId: { ...id, ref: 'Album' },
  artistaNombre: { type: String, required: true, trim: true },
  audioKey: { type: String, required: true, select: false },
  audioMime: { type: String, required: true },
  origen: { type: String, enum: ['propio','autorizado'], default: 'propio' },
  licencia: { type: String, required: true },
  derechosConfirmados: { type: Boolean, required: true },
  creadoPor: { ...id, ref: 'Usuario', required: true },
  estado: { type: String, enum: ['pendiente','publicada','desactivada'], default: 'pendiente' },
  qrCodigo: { type: String, required: true, unique: true },
  reproducciones: { type: Number, default: 0, min: 0 }
}, standard);
songSchema.index({ estado: 1, generoId: 1, createdAt: -1 });
songSchema.index({ nombre: 'text', artistaNombre: 'text' });
export const Cancion = model('Cancion', songSchema, 'canciones');

// Fichas de referencia: metadatos de canciones conocidas, SIN audio ni portadas sin licencia.
// Nunca se mezclan con la colección 'canciones' (que solo contiene música autorizada).
const referenciaMusicalSchema = new Schema({
  clave: { type:String, required:true, unique:true, trim:true },
  nombre: { type:String, required:true, trim:true, maxlength:200 },
  artistaNombre: { type:String, required:true, trim:true, maxlength:150 },
  artistaId: { ...id, ref:'Artista' },
  albumId: { ...id, ref:'Album' },
  genero: { type:String, default:'Electrónica' },
  subgenero: { type:String, default:'' },
  album: { type:String, default:'' },
  anio: Number,
  // Estos campos permanecen vacíos hasta documentar una licencia compatible.
  portadaUrl: { type:String, default:'' },
  estadoPortada: { type:String, enum:['pendiente','autorizada'], default:'pendiente' },
  estadoAudio: { type:String, enum:['sin_licencia','autorizado'], default:'sin_licencia' },
  qrCodigo: { type:String, required:true, unique:true }
}, standard);
export const ReferenciaMusical = model('ReferenciaMusical', referenciaMusicalSchema, 'referenciasMusicales');

const playlistSchema = new Schema({
  usuarioId: { ...id, ref: 'Usuario', required: true },
  nombre: { type: String, required: true, trim: true, maxlength: 100 },
  descripcion: String, publica: { type: Boolean, default: false },
  canciones: [{ ...id, ref: 'Cancion' }]
}, standard);
playlistSchema.index({ usuarioId: 1, createdAt: -1 });
export const Playlist = model('Playlist', playlistSchema, 'playlists');

// Artistas que sigue cada oyente. No implica una cifra de seguidores inventada.
const followArtistSchema = new Schema({
  usuarioId:{...id,ref:'Usuario',required:true},
  artistaId:{...id,ref:'Artista',required:true}
},standard);
followArtistSchema.index({usuarioId:1,artistaId:1},{unique:true});
export const ArtistaSeguido = model('ArtistaSeguido',followArtistSchema,'artistasSeguidos');

const favSchema = new Schema({ usuarioId: { ...id, ref: 'Usuario', required: true }, cancionId: { ...id, ref: 'Cancion', required: true }}, standard);
favSchema.index({ usuarioId: 1, cancionId: 1 }, { unique: true });
export const Favorito = model('Favorito', favSchema, 'favoritos');

const histSchema = new Schema({ usuarioId: { ...id, ref: 'Usuario', required: true }, cancionId: { ...id, ref: 'Cancion', required: true }, duracionEscuchada: {type:Number, default:0} }, standard);
histSchema.index({ usuarioId: 1, createdAt: -1 });
export const Historial = model('Historial', histSchema, 'historial');

const solicitudSchema = new Schema({
  usuarioId: { ...id, ref: 'Usuario', required: true }, cancionId: { ...id, ref: 'Cancion', required: true },
  estado: {type:String,enum:['pendiente','aprobada','rechazada'],default:'pendiente'},
  revisadoPor: { ...id, ref: 'Usuario' }, motivoRechazo: String, fechaRevision: Date
}, standard);
export const Solicitud = model('Solicitud', solicitudSchema, 'solicitudes');

const proyectoSchema = new Schema({
  usuarioId: { ...id, ref: 'Usuario', required: true }, nombre: {type:String,required:true},
  generoId: { ...id, ref:'Genero' }, tempo: Number, tono: String,
  pistas: [{ audioKey:String, nombre:String, volumen:Number, offsetSegundos:Number }],
  estado: {type:String, enum:['borrador','terminado'],default:'borrador'}
},standard);
export const ProyectoMusical = model('ProyectoMusical', proyectoSchema, 'proyectosMusicales');

const reporteSchema = new Schema({ usuarioId: {...id,ref:'Usuario'}, cancionId: {...id,ref:'Cancion'}, motivo:String, descripcion:String, estado:{type:String,default:'pendiente'}},standard);
export const Reporte = model('Reporte',reporteSchema,'reportes');

const logSchema = new Schema({ usuarioId:{...id,ref:'Usuario'}, accion:String, modulo:String, registroId:Schema.Types.ObjectId, descripcion:String },standard);
logSchema.index({createdAt:-1});
export const Bitacora = model('Bitacora',logSchema,'bitacora');

const notificationSchema = new Schema({ usuarioId:{...id,ref:'Usuario'}, titulo:String, mensaje:String, tipo:String, leida:{type:Boolean,default:false}},standard);
export const Notificacion = model('Notificacion',notificationSchema,'notificaciones');

const qrSchema = new Schema({ cancionId: {...id,ref:'Cancion',unique:true},codigo:{type:String,unique:true}, urlDestino:String, activo:{type:Boolean,default:true}},standard);
export const QRCancion = model('QRCancion',qrSchema,'qrCanciones');
