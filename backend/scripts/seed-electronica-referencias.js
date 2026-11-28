// Carga opcional, idempotente, de 25 referencias informativas y 10 artistas de electrónica.
// No descarga audio ni portadas. También disponible desde el dashboard de superadmin.
import 'dotenv/config';
import mongoose from 'mongoose';
import {seedElectronicReferences} from '../src/electronic-reference-seed.js';

async function main(){
  if(!process.env.MONGODB_URI)throw new Error('Configura MONGODB_URI en backend/.env');
  await mongoose.connect(process.env.MONGODB_URI);
  try{
    const result=await seedElectronicReferences();
    console.log(`Referencias de electrónica: ${result.total}. Insertadas: ${result.insertadas}. Existentes: ${result.existentes}.`);
    console.log(`Artistas en el catálogo: ${result.artistas}; perfiles nuevos: ${result.artistasNuevos}.`);
    console.log('Sin descarga o publicación de audio ni portadas de terceros.');
  }finally{await mongoose.disconnect();}
}
main().catch(e=>{console.error('No se pudo cargar el catálogo:',e.message);process.exitCode=1;});
