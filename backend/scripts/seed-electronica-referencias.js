// Catálogo inicial de referencia, únicamente información pública: SIN audio ni imágenes ajenas.
// Ejecución manual, idempotente: npm run seed:electronica:referencias
import 'dotenv/config';
import mongoose from 'mongoose';
import {ReferenciaMusical} from '../src/models.js';

const tracks=[
  ['daft-punk-one-more-time','One More Time','Daft Punk'],
  ['avicii-levels','Levels','Avicii'],
  ['martin-garrix-animals','Animals','Martin Garrix'],
  ['swedish-house-mafia-dont-you-worry-child',"Don't You Worry Child",'Swedish House Mafia feat. John Martin'],
  ['zedd-clarity','Clarity','Zedd feat. Foxes'],
  ['alan-walker-faded','Faded','Alan Walker'],
  ['david-guetta-titanium','Titanium','David Guetta feat. Sia'],
  ['calvin-harris-summer','Summer','Calvin Harris'],
  ['marshmello-alone','Alone','Marshmello'],
  ['tiesto-the-business','The Business','Tiësto']
];

async function main(){
  if(!process.env.MONGODB_URI)throw new Error('Configura MONGODB_URI en backend/.env');
  await mongoose.connect(process.env.MONGODB_URI);
  try{
    const ops=tracks.map(([clave,nombre,artistaNombre],index)=>({
      updateOne:{
        filter:{clave},
        update:{$setOnInsert:{
          clave,nombre,artistaNombre,genero:'Electrónica',album:'',subgenero:'',
          portadaUrl:'',estadoPortada:'pendiente',estadoAudio:'sin_licencia',
          qrCodigo:`MALG-ELEC-${String(index+1).padStart(3,'0')}`
        }},
        upsert:true
      }
    }));
    const result=await ReferenciaMusical.bulkWrite(ops,{ordered:false});
    console.log(`Referencias de electrónica: ${tracks.length}. Insertadas: ${result.upsertedCount}. Existentes: ${result.matchedCount}.`);
    console.log('No se importaron ni publicaron audios o portadas de terceros.');
  }finally{
    await mongoose.disconnect();
  }
}
main().catch(e=>{console.error('No se pudo cargar el catálogo:',e.message);process.exitCode=1;});
