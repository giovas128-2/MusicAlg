// Emparejamiento local de archivos: no lee datos ni envía contenido a un servidor.
// Se compara el título junto con el artista principal para distinguir por ejemplo
// "Alone" de Alan Walker de "Alone" de Marshmello.
export function simplify(text){
  return String(text||'').normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ')
    .replace(/\s+/g,' ').trim();
}
export function matchedTrack(fileName,catalog){
  const filename=simplify(fileName.replace(/\.(mp3|m4a|wav|ogg|flac)$/i,''));
  const candidates=catalog.filter(song=>{
    const title=simplify(song.nombre);
    const artist=simplify(song.artistaId?.nombreArtistico||
      song.artistaNombre?.split(/\s+(?:feat\.?|ft\.?)\s+/i)[0]);
    return !!title&&!!artist&&filename.includes(title)&&filename.includes(artist);
  });
  return candidates.length===1?candidates[0].clave:null;
}
