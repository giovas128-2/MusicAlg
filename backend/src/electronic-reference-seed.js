// Catálogo escolar de metadatos. No copia grabaciones ni portadas comerciales.
// Esta carga es idempotente: conserva registros existentes y relaciona artistas.
import {Artista,Genero,ReferenciaMusical} from './models.js';

// El "slug" corresponde a una fotografía local opcional del paquete entregado al usuario.
export const electronicArtists=[
  {slug:'alan-walker',nombreArtistico:'Alan Walker'},
  {slug:'avicii',nombreArtistico:'Avicii'},
  {slug:'calvin-harris',nombreArtistico:'Calvin Harris'},
  {slug:'daft-punk',nombreArtistico:'Daft Punk'},
  {slug:'david-guetta',nombreArtistico:'David Guetta'},
  {slug:'marshmello',nombreArtistico:'Marshmello'},
  {slug:'martin-garrix',nombreArtistico:'Martin Garrix'},
  {slug:'swedish-house-mafia',nombreArtistico:'Swedish House Mafia'},
  {slug:'tiesto',nombreArtistico:'Tiësto'},
  {slug:'zedd',nombreArtistico:'Zedd'}
];

// [clave estable, título, crédito visible, slug del artista principal].
// Primeras 10 canciones existentes. NO duplicar ni cambiar sus códigos QR.
export const initialElectronicTracks=[
  ['daft-punk-one-more-time','One More Time','Daft Punk','daft-punk'],
  ['avicii-levels','Levels','Avicii','avicii'],
  ['martin-garrix-animals','Animals','Martin Garrix','martin-garrix'],
  ['swedish-house-mafia-dont-you-worry-child',"Don't You Worry Child",'Swedish House Mafia feat. John Martin','swedish-house-mafia'],
  ['zedd-clarity','Clarity','Zedd feat. Foxes','zedd'],
  ['alan-walker-faded','Faded','Alan Walker','alan-walker'],
  ['david-guetta-titanium','Titanium','David Guetta feat. Sia','david-guetta'],
  ['calvin-harris-summer','Summer','Calvin Harris','calvin-harris'],
  ['marshmello-alone','Alone','Marshmello','marshmello'],
  ['tiesto-the-business','The Business','Tiësto','tiesto'],

  // Quince canciones NUEVAS: todas distintas de las diez anteriores.
  ['alan-walker-alone','Alone','Alan Walker','alan-walker'],
  ['alan-walker-sing-me-to-sleep','Sing Me to Sleep','Alan Walker','alan-walker'],
  ['avicii-wake-me-up','Wake Me Up','Avicii','avicii'],
  ['avicii-the-nights','The Nights','Avicii','avicii'],
  ['calvin-harris-feel-so-close','Feel So Close','Calvin Harris','calvin-harris'],
  ['calvin-harris-this-is-what-you-came-for','This Is What You Came For','Calvin Harris feat. Rihanna','calvin-harris'],
  ['daft-punk-get-lucky','Get Lucky','Daft Punk feat. Pharrell Williams','daft-punk'],
  ['daft-punk-harder-better-faster-stronger','Harder, Better, Faster, Stronger','Daft Punk','daft-punk'],
  ['david-guetta-play-hard','Play Hard','David Guetta feat. Ne-Yo & Akon','david-guetta'],
  ['david-guetta-when-love-takes-over','When Love Takes Over','David Guetta feat. Kelly Rowland','david-guetta'],
  ['marshmello-happier','Happier','Marshmello & Bastille','marshmello'],
  ['martin-garrix-scared-to-be-lonely','Scared to Be Lonely','Martin Garrix & Dua Lipa','martin-garrix'],
  ['martin-garrix-high-on-life','High on Life','Martin Garrix feat. Bonn','martin-garrix'],
  ['swedish-house-mafia-save-the-world','Save the World','Swedish House Mafia','swedish-house-mafia'],
  ['tiesto-red-lights','Red Lights','Tiësto','tiesto']
];

export async function seedElectronicReferences(){
  const genre=await Genero.findOne({nombre:'Electrónica'}).select('_id').lean();
  const ids=new Map();
  let artistsCreated=0;

  for(const artist of electronicArtists){
    let entry=await Artista.findOne({nombreArtistico:artist.nombreArtistico}).select('_id slug');
    if(!entry){
      entry=await Artista.create({
        nombreArtistico:artist.nombreArtistico,
        slug:artist.slug,
        descripcion:'Perfil informativo del catálogo escolar de electrónica de MusicAlg.',
        generos:genre?[genre._id]:[],
        estado:'activo'
      });
      artistsCreated++;
    }else if(!entry.slug){
      // Los artistas creados antes se conservan: solo se agrega su identificador local.
      await Artista.updateOne({_id:entry._id,slug:{$exists:false}},{$set:{slug:artist.slug}});
    }
    ids.set(artist.slug,entry._id);
  }

  const operations=initialElectronicTracks.map(([clave,nombre,artistaNombre,slug],index)=>({
    updateOne:{
      filter:{clave},
      update:{
        $setOnInsert:{
          clave,nombre,artistaNombre,genero:'Electrónica',album:'',subgenero:'',
          portadaUrl:'',estadoPortada:'pendiente',estadoAudio:'sin_licencia',
          qrCodigo:`MALG-ELEC-${String(index+1).padStart(3,'0')}`
        },
        // Relaciona las 10 fichas antiguas con los nuevos perfiles; no borra sus datos.
        $set:{artistaId:ids.get(slug)}
      },
      upsert:true
    }
  }));
  const result=await ReferenciaMusical.bulkWrite(operations,{ordered:false});
  return {
    total:initialElectronicTracks.length,
    insertadas:result.upsertedCount||0,
    existentes:result.matchedCount||0,
    artistas:electronicArtists.length,
    artistasNuevos:artistsCreated
  };
}
