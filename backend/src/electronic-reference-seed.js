// Catálogo informativo de electrónica. No incorpora audio ni imágenes ajenas.
import {ReferenciaMusical} from './models.js';

export const initialElectronicTracks=[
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

export async function seedElectronicReferences(){
  const operations=initialElectronicTracks.map(([clave,nombre,artistaNombre],index)=>({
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
  const result=await ReferenciaMusical.bulkWrite(operations,{ordered:false});
  return {total:initialElectronicTracks.length,insertadas:result.upsertedCount||0,existentes:result.matchedCount||0};
}
