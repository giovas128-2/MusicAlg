import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {router} from 'expo-router';
import {request} from './api';
import {useSession} from './session';
import {MusicScreen} from './ui';
import {Cover,PageTitle,EmptyPanel,ink} from './design';
import {colors as c} from './theme';
import {matchedTrack} from './local-audio-match.mjs';

// Solo Expo Web: el navegador abre archivos elegidos por el usuario.
// Ningún archivo MP3 se transmite a la API ni se guarda en el servidor.
function Button({children,onPress,disabled=false,secondary=false}){
  return <TouchableOpacity accessibilityRole="button" disabled={disabled}
    onPress={onPress} style={[styles.button,secondary&&styles.secondary,disabled&&styles.disabled]}>
    <Text style={[styles.buttonText,secondary&&styles.secondaryText]}>{children}</Text>
  </TouchableOpacity>;
}
export default function LocalDemo(){
  const {token}=useSession();
  const [catalog,setCatalog]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [filesByKey,setFilesByKey]=useState({});
  const [unmatched,setUnmatched]=useState([]);
  const [activeKey,setActiveKey]=useState(null);
  const [notice,setNotice]=useState('');
  const audioRef=useRef(null),objectUrlRef=useRef(null);
  const songs=useMemo(()=>[...catalog].sort((a,b)=>
    (a.artistaId?.nombreArtistico||a.artistaNombre||'').localeCompare(
      b.artistaId?.nombreArtistico||b.artistaNombre||'','es')||
    a.nombre.localeCompare(b.nombre,'es')
  ),[catalog]);
  const count=Object.keys(filesByKey).length;
  useEffect(()=>{
    let active=true;
    request('/referencias/electronica',{token}).then(data=>{
      if(active)setCatalog(Array.isArray(data)?data:[]);
    }).catch(e=>{if(active)setError(e.message)})
      .finally(()=>{if(active)setLoading(false)});
    return()=>{active=false};
  },[token]);
  useEffect(()=>()=>{if(objectUrlRef.current)URL.revokeObjectURL(objectUrlRef.current)},[]);

  function stopAudio(){
    if(audioRef.current){audioRef.current.pause();audioRef.current.removeAttribute('src');audioRef.current.load();}
    if(objectUrlRef.current){URL.revokeObjectURL(objectUrlRef.current);objectUrlRef.current=null;}
    setActiveKey(null);
  }
  function loadFiles(event){
    const selected=Array.from(event.target.files||[]);
    event.target.value='';
    if(!selected.length)return;
    stopAudio();
    const next={},missing=[];
    selected.forEach((file,index)=>{
      if(!/\.(mp3|m4a|wav|ogg|flac)$/i.test(file.name)){
        missing.push({id:'unsupported-'+index,file,reason:'Formato no compatible con esta demo'});
        return;
      }
      const key=matchedTrack(file.name,catalog);
      if(key&&!next[key])next[key]=file;
      else missing.push({id:'missing-'+index,file,reason:key?'Archivo repetido':'Nombre no reconocido'});
    });
    setFilesByKey(next);
    setUnmatched(missing);
    setNotice(`${Object.keys(next).length} de ${catalog.length} canciones vinculadas. ${missing.length} archivos por revisar.`);
    setError('');
  }
  function attachFile(id,key){
    if(!key)return;
    const entry=unmatched.find(item=>item.id===id);
    if(!entry||!/\.(mp3|m4a|wav|ogg|flac)$/i.test(entry.file.name))return;
    setFilesByKey(map=>({...map,[key]:entry.file}));
    setUnmatched(prev=>prev.filter(item=>item.id!==id));
    setNotice('Archivo asociado únicamente a esta sesión del navegador.');
  }
  function play(key){
    const file=filesByKey[key];
    if(!file)return;
    if(objectUrlRef.current)URL.revokeObjectURL(objectUrlRef.current);
    const objectUrl=URL.createObjectURL(file);
    objectUrlRef.current=objectUrl;
    setActiveKey(key);
    setError('');
    if(audioRef.current){
      audioRef.current.src=objectUrl;
      audioRef.current.load();
      const playing=audioRef.current.play();
      if(playing?.catch)playing.catch(()=>setNotice('Presiona ▶ en el reproductor para comenzar.'));
    }
  }
  function next(){
    if(!activeKey)return;
    const i=songs.findIndex(item=>item.clave===activeKey);
    const follow=songs.slice(i+1).find(item=>filesByKey[item.clave])||
      songs.slice(0,i).find(item=>filesByKey[item.clave]);
    if(follow)play(follow.clave);
  }
  const current=songs.find(item=>item.clave===activeKey);
  return <MusicScreen innerMaxWidth={1070}>
    <TouchableOpacity onPress={()=>{stopAudio();router.back()}} style={styles.back}>
      <Text style={{color:c.aqua,fontWeight:'900'}}>‹  Volver a Explorar</Text>
    </TouchableOpacity>
    <PageTitle eyebrow="PROYECTO ESCOLAR · SOLO LAPTOP" title="Reproductor local de prueba"
      subtitle="Escucha tus propios archivos desde la laptop. Los MP3 nunca se suben a MusicAlg, MongoDB ni Backblaze."/>
    <View style={styles.card}>
      <Text style={styles.heading}>1. Abre la carpeta de tus MP3</Text>
      <Text style={styles.sub}>Ya los guardaste en MusicAlg. Pulsa «Elegir carpeta demo-audio» y selecciona backend → local-assets → demo-audio desde el Explorador de Windows. No hace falta seleccionar uno por uno.</Text>
      {loading?<Text style={styles.sub}>Cargando fichas del catálogo…</Text>:<>
        <Text style={styles.filePickerLabel}>Elegir carpeta demo-audio</Text>
        <input aria-label="Abrir carpeta con los MP3 de MusicAlg" type="file"
          webkitdirectory="" directory="" multiple disabled={!catalog.length}
          onChange={loadFiles} style={{width:'100%',boxSizing:'border-box',padding:14,borderRadius:11,
            border:'1px solid #3a7f70',background:'#112c2a',color:'#dcfff4',fontSize:14}}/>
        <Text style={[styles.sub,{marginTop:13}]}>¿Prefieres elegir archivos sueltos? También puedes abrir varios MP3 individuales:</Text>
        <input aria-label="Elegir MP3 individuales desde mi laptop" type="file" multiple
          disabled={!catalog.length} accept=".mp3,.m4a,.wav,.ogg,.flac,audio/*"
          onChange={loadFiles} style={{width:'100%',boxSizing:'border-box',padding:10,borderRadius:11,
            border:'1px solid #31594e',background:'#0d2525',color:'#dcfff4',fontSize:12,marginTop:7}}/>
      </>}
      {!!error&&<Text style={styles.error}>{error}</Text>}
      {!!notice&&<Text style={styles.notice}>{notice}</Text>}
      <Text style={styles.disclaimer}>Por seguridad, el navegador pide que elijas la carpeta al abrir la demo. Aunque Windows pueda mostrar la palabra «Cargar», MusicAlg no envía los archivos a ningún servidor: los reproduce desde esta laptop. Al recargar o cerrar tendrás que volver a seleccionarla.</Text>
    </View>
    {unmatched.length>0&&<View style={styles.card}>
      <Text style={styles.heading}>Archivos que necesitan revisión ({unmatched.length})</Text>
      <Text style={styles.sub}>Si algún archivo tiene un nombre distinto, asígnalo manualmente a su canción. No cambia la base de datos.</Text>
      {unmatched.map(({id,file,reason})=><View key={id} style={styles.manualRow}>
        <View style={{flex:1,minWidth:0}}>
          <Text style={styles.fileName} numberOfLines={2}>{file.name}</Text>
          <Text style={styles.sub}>{reason}</Text>
        </View>
        {!id.startsWith('unsupported')&&<select aria-label={'Asignar '+file.name}
          value="" onChange={e=>attachFile(id,e.target.value)}
          style={{minWidth:200,maxWidth:'100%',padding:10,borderRadius:9,
            background:'#133732',color:'#ecfff8',border:'1px solid #317a6a'}}>
          <option value="">Asignar a canción…</option>
          {songs.map(song=><option key={song.clave} value={song.clave}>
            {song.artistaId?.nombreArtistico||song.artistaNombre} - {song.nombre}
          </option>)}
        </select>}
      </View>)}
    </View>}
    <View style={styles.card}>
      <Text style={styles.heading}>2. Escucha y prueba el reproductor</Text>
      <View style={styles.stats}>
        <Text style={styles.number}>{count}/{songs.length}</Text>
        <Text style={styles.sub}>Canciones con archivo local seleccionado</Text>
      </View>
      <View style={styles.player}>
        <Cover uri={current?.albumId?.portadaUrl||current?.artistaId?.fotoUrl} size={81}/>
        <View style={{flex:1,minWidth:0}}>
          <Text style={styles.playing} numberOfLines={1}>{current?.nombre||'Selecciona una canción'}</Text>
          <Text style={styles.sub} numberOfLines={1}>{current?.artistaId?.nombreArtistico||'Lista de electrónica'}</Text>
        </View>
        <Button secondary disabled={!activeKey} onPress={next}>Siguiente ›</Button>
      </View>
      <audio ref={audioRef} controls preload="metadata" onEnded={next}
        aria-label="Audio local de demostración" style={{width:'100%',marginTop:13}}/>
      <Text style={styles.sub}>Este reproductor funciona solo aquí, en tu navegador. No reemplaza al reproductor de canciones publicadas.</Text>
    </View>
    <View style={styles.card}>
      <Text style={styles.heading}>3. Tus canciones de electrónica</Text>
      {!loading&&!catalog.length&&<EmptyPanel title="No se encontraron las fichas"
        description="Comprueba que el backend está encendido y que las 25 fichas están registradas en MongoDB."/>}
      {songs.map((song,i)=>{
        const selected=!!filesByKey[song.clave],active=song.clave===activeKey;
        return <View key={song.clave} style={[styles.song,active&&styles.songActive]}>
          <Cover uri={song.albumId?.portadaUrl||song.artistaId?.fotoUrl} size={53} index={i}/>
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.songTitle} numberOfLines={1}>{song.nombre}</Text>
            <Text style={styles.sub} numberOfLines={1}>{song.artistaId?.nombreArtistico||song.artistaNombre}</Text>
            <Text style={[styles.state,selected&&styles.stateReady]}>
              {selected?'MP3 local listo':'Sin archivo seleccionado'}
            </Text>
          </View>
          <Button disabled={!selected} onPress={()=>play(song.clave)}>
            {active?'▶ Repetir':'▶ Escuchar'}
          </Button>
        </View>;
      })}
    </View>
  </MusicScreen>;
}
const styles=StyleSheet.create({
  back:{alignSelf:'flex-start',paddingVertical:12,marginBottom:10},
  card:{borderWidth:1,borderColor:'#29564d',backgroundColor:'#0c2022',borderRadius:19,padding:20,marginBottom:18},
  heading:{fontSize:19,fontWeight:'900',color:c.ink,marginBottom:9},
  filePickerLabel:{fontSize:13,color:'#83f6d6',fontWeight:'900',marginTop:15,marginBottom:8},
  sub:{fontSize:12,color:ink.muted,lineHeight:19,marginTop:5},
  disclaimer:{fontSize:11,color:'#b7d0ca',marginTop:14,lineHeight:19},
  error:{fontSize:12,color:'#ffb5bd',marginTop:11},
  notice:{fontSize:12,color:'#70f1c7',marginTop:11,fontWeight:'800'},
  stats:{flexDirection:'row',alignItems:'center',gap:14,marginTop:10,marginBottom:16},
  number:{fontSize:25,color:c.aqua,fontWeight:'900'},
  player:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:14,
    backgroundColor:'#123532',padding:12,borderRadius:14},
  playing:{fontSize:16,color:c.ink,fontWeight:'900'},
  button:{paddingVertical:10,paddingHorizontal:13,backgroundColor:c.aqua,
    borderRadius:11,minHeight:39,alignItems:'center',justifyContent:'center'},
  secondary:{backgroundColor:'#173a35',borderColor:'#3d8a78',borderWidth:1},
  buttonText:{color:'#012c25',fontWeight:'900',fontSize:12},
  secondaryText:{color:c.aqua},
  disabled:{opacity:.36},
  manualRow:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:13,
    paddingVertical:12,borderBottomColor:'#1f4f45',borderBottomWidth:1},
  fileName:{fontSize:12,color:c.ink,fontWeight:'800'},
  song:{flexDirection:'row',gap:13,alignItems:'center',paddingVertical:13,
    borderBottomColor:'#24493e',borderBottomWidth:1},
  songActive:{backgroundColor:'#12473d',borderRadius:10,paddingHorizontal:9},
  songTitle:{fontSize:14,color:c.ink,fontWeight:'900'},
  state:{fontSize:10,color:'#caada5',fontWeight:'800',marginTop:5},
  stateReady:{color:'#73efc6'}
});
