// Retira exclusivamente el catálogo demostrativo de electrónica; conserva las canciones reales.
// Vista previa por defecto: node scripts/retire-demo-references.js
// Para ejecutar tras revisar el conteo: node scripts/retire-demo-references.js --apply
import 'dotenv/config';
import mongoose from 'mongoose';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Cancion,Album,ReferenciaMusical} from '../src/models.js';
import {initialElectronicTracks} from '../src/electronic-reference-seed.js';
import {electronicReleases} from '../src/electronic-release-data.js';

if(!process.env.MONGODB_URI)throw new Error('Configura MONGODB_URI en backend/.env');
const claves=initialElectronicTracks.map(([clave])=>clave);
const slugs=electronicReleases.map(release=>release.slug);
await mongoose.connect(process.env.MONGODB_URI);
try{
  const referencias=await ReferenciaMusical.find({clave:{$in:claves}}).lean();
  const albumes=await Album.find({origen:'referencia',slug:{$in:slugs}}).lean();
  const albumIds=albumes.map(x=>x._id);
  const vinculadas=albumIds.length?await Cancion.countDocuments({albumId:{$in:albumIds}}):0;
  console.log('Fichas informativas de demostración:',referencias.length);
  console.log('Álbumes/EPs/sencillos de demostración:',albumes.length);
  console.log('Canciones reales vinculadas a esos lanzamientos:',vinculadas);
  console.log('Las canciones reales, usuarios, solicitudes, géneros, audios B2 y QR reales NO se modificarán.');

  if(!process.argv.includes('--apply')){
    console.log('VISTA PREVIA: no se cambió MongoDB. Ejecuta con --apply después de revisar el conteo.');
  }else if(vinculadas){
    throw new Error('Limpieza detenida: existen canciones reales vinculadas a un lanzamiento demo.');
  }else if(!referencias.length&&!albumes.length){
    console.log('No quedan fichas ni lanzamientos de demostración para limpiar.');
  }else{
    const backupDir=join(process.env.HOME||process.cwd(),'musicalg-backups');
    await mkdir(backupDir,{recursive:true,mode:0o700});
    const name='catalogo-demo-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
    const backupPath=join(backupDir,name);
    await writeFile(backupPath,JSON.stringify({creadoEn:new Date().toISOString(),referencias,albumes},null,2),{mode:0o600,flag:'wx'});
    console.log('Respaldo creado:',backupPath);
    const refs=await ReferenciaMusical.deleteMany({clave:{$in:claves}});
    const albums=await Album.deleteMany({origen:'referencia',slug:{$in:slugs}});
    console.log('Eliminadas:',refs.deletedCount,'fichas y',albums.deletedCount,'lanzamientos demo.');
    console.log('Los perfiles de artistas se conservaron por seguridad.');
  }
}finally{await mongoose.disconnect();}
