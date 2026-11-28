// Comprobaciones del emparejamiento de nombres de los MP3 del prototipo escolar.
// Se ejecuta en Node sin leer archivos MP3 ni subirlos a ningún servidor.
import assert from 'node:assert/strict';
import {matchedTrack} from '../src/local-audio-match.mjs';

const cases=[
  ['zedd-clarity','Zedd','Clarity','Zedd - Clarity ft. Foxes.mp3'],
  ['tiesto-the-business','Tiësto','The Business','Tiësto - The Business (Official Music Video).mp3'],
  ['tiesto-red-lights','Tiësto','Red Lights','Tiësto - Red Lights (Official Video).mp3'],
  ['swedish-house-mafia-dont-you-worry-child','Swedish House Mafia',"Don't You Worry Child","Swedish House Mafia ft. John Martin - Don't You Worry Child.mp3"],
  ['swedish-house-mafia-save-the-world','Swedish House Mafia','Save the World','Swedish House Mafia - Save The World (Official Video).mp3'],
  ['martin-garrix-high-on-life','Martin Garrix','High on Life','Martin Garrix feat. Bonn - High On Life (Official Video).mp3'],
  ['martin-garrix-scared-to-be-lonely','Martin Garrix','Scared to Be Lonely','Martin Garrix & Dua Lipa - Scared To Be Lonely.mp3'],
  ['martin-garrix-animals','Martin Garrix','Animals','Martin Garrix - Animals (Official Video).mp3'],
  ['marshmello-happier','Marshmello','Happier','Marshmello ft. Bastille - Happier (Official Music Video).mp3'],
  ['marshmello-alone','Marshmello','Alone','Marshmello - Alone (Official Music Video).mp3'],
  ['david-guetta-titanium','David Guetta','Titanium','David Guetta & Sia - Titanium (Traducida al Español).mp3'],
  ['david-guetta-play-hard','David Guetta','Play Hard','David Guetta - Play Hard ft. Ne-Yo, Akon (Official Video).mp3'],
  ['david-guetta-when-love-takes-over','David Guetta','When Love Takes Over','David Guetta - When Love Takes Over (ft Kelly Rowland).mp3'],
  ['daft-punk-get-lucky','Daft Punk','Get Lucky','Daft Punk - Get Lucky (Official Audio) ft. Pharrell Williams.mp3'],
  ['daft-punk-one-more-time','Daft Punk','One More Time','Daft Punk - One More Time (Official Video).mp3'],
  ['daft-punk-harder-better-faster-stronger','Daft Punk','Harder, Better, Faster, Stronger','Daft Punk - Harder, Better, Faster, Stronger (Official Video).mp3'],
  ['calvin-harris-this-is-what-you-came-for','Calvin Harris','This Is What You Came For','Calvin Harris, Rihanna - This Is What You Came For.mp3'],
  ['calvin-harris-summer','Calvin Harris','Summer','Calvin Harris - Summer (Official Video).mp3'],
  ['calvin-harris-feel-so-close','Calvin Harris','Feel So Close','Calvin Harris - Feel So Close (Official Video).mp3'],
  ['avicii-wake-me-up','Avicii','Wake Me Up','Avicii - Wake Me Up (Official Video).mp3'],
  ['avicii-the-nights','Avicii','The Nights','Avicii - The Nights.mp3'],
  ['avicii-levels','Avicii','Levels','Avicii - Levels.mp3'],
  ['alan-walker-sing-me-to-sleep','Alan Walker','Sing Me to Sleep','Alan Walker - Sing Me To Sleep.mp3'],
  ['alan-walker-faded','Alan Walker','Faded','Alan Walker - Faded.mp3'],
  ['alan-walker-alone','Alan Walker','Alone','Alan Walker - Alone.mp3']
];
const catalog=cases.map(([clave,artista,nombre])=>({
  clave,nombre,artistaId:{nombreArtistico:artista}
}));
for(const [key,, ,filename] of cases){
  assert.equal(matchedTrack(filename,catalog),key,'Match correcto: '+filename);
}
assert.equal(matchedTrack('otra-cancion-sin-reconocer.mp3',catalog),null);
assert.equal(matchedTrack('Alone.mp3',catalog),null,'Alone sin artista es ambiguo');
assert.equal(cases.length,25);
console.log('25 coincidencias exactas de MP3 y 2 comprobaciones de errores OK.');
