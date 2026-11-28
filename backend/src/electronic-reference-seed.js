// Catálogo escolar de metadatos. No copia grabaciones ni portadas comerciales.
// Esta carga es idempotente: conserva registros existentes y relaciona artistas.
import {Artista,Album,Genero,ReferenciaMusical} from './models.js';
import {electronicReleases,electronicArtistProfiles} from './electronic-release-data.js';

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
  const artistIds=new Map(),albumIds=new Map();
  let artistsCreated=0,albumsCreated=0;

  for(const artist of electronicArtists){
    const profile=electronicArtistProfiles.find(a=>a.slug===artist.slug);
    let entry=await Artista.findOne({$or:[{slug:artist.slug},{nombreArtistico:artist.nombreArtistico}]});
    if(!entry){
      entry=await Artista.create({
        nombreArtistico:artist.nombreArtistico,slug:artist.slug,
        descripcion:profile?.descripcion||'Perfil de artista de MusicAlg',
        pais:profile?.pais,estilos:profile?.estilos||[],
        generos:genre?[genre._id]:[],estado:'activo'
      });
      artistsCreated++;
    }else{
      // No sobrescribir biografías personalizadas ni fotos propias.
      const extra={};
      if(!entry.slug)extra.slug=artist.slug;
      if(!entry.descripcion||entry.descripcion==='Perfil informativo del catálogo escolar de electrónica de MusicAlg.')
        extra.descripcion=profile?.descripcion||entry.descripcion;
      if(!entry.pais&&profile?.pais)extra.pais=profile.pais;
      if(!entry.estilos?.length&&profile?.estilos?.length)extra.estilos=profile.estilos;
      if(genre&&!entry.generos?.some(id=>String(id)===String(genre._id)))
        extra.generos=[...(entry.generos||[]),genre._id];
      if(Object.keys(extra).length)await Artista.updateOne({_id:entry._id},{$set:extra});
    }
    artistIds.set(artist.slug,entry._id);
  }

  for(const release of electronicReleases){
    let album=await Album.findOne({slug:release.slug}).select('_id');
    if(!album){
      album=await Album.create({
        slug:release.slug,nombre:release.nombre,
        artistaId:artistIds.get(release.artistaSlug),origen:'referencia',
        tipo:release.tipo,anio:release.anio,
        descripcion:'Ficha de lanzamiento musical, sin audio comercial. La imagen es arte conceptual de MusicAlg.',
        fechaLanzamiento:new Date(Date.UTC(release.anio,0,1))
      });
      albumsCreated++;
    }
    albumIds.set(release.slug,album._id);
  }

  const releaseByTrack=new Map(electronicReleases.flatMap(release=>
    release.tracks.map(key=>[key,release])));
  const existing=await ReferenciaMusical.find({
    clave:{$in:initialElectronicTracks.map(([clave])=>clave)}
  }).select('clave album albumId anio').lean();
  const existingByKey=new Map(existing.map(entry=>[entry.clave,entry]));
  const operations=initialElectronicTracks.map(([clave,nombre,artistaNombre,slug],index)=>{
    const release=releaseByTrack.get(clave),previous=existingByKey.get(clave);
    if(!release)throw new Error('Falta asignar un álbum o sencillo a '+clave);
    const set={artistaId:artistIds.get(slug)};
    if(!previous?.albumId)set.albumId=albumIds.get(release.slug);
    if(!previous?.album)set.album=release.nombre;
    if(!previous?.anio)set.anio=release.anio;
    return {updateOne:{
      filter:{clave},
      update:{
        $setOnInsert:{
          clave,nombre,artistaNombre,genero:'Electrónica',subgenero:'',
          portadaUrl:'',estadoPortada:'pendiente',estadoAudio:'sin_licencia',
          qrCodigo:`MALG-ELEC-${String(index+1).padStart(3,'0')}`
        },
        $set:set
      },
      upsert:true
    }};
  });
  const result=await ReferenciaMusical.bulkWrite(operations,{ordered:false});
  return {
    total:initialElectronicTracks.length,
    insertadas:result.upsertedCount||0,existentes:result.matchedCount||0,
    artistas:electronicArtists.length,artistasNuevos:artistsCreated,
    albumes:electronicReleases.length,albumesNuevos:albumsCreated
  };
}
