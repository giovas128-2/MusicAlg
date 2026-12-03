import React,{useCallback,useState} from 'react';
import {View,Text,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect,useFocusEffect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {useLibrary} from '../../src/library';
import {MusicScreen} from '../../src/ui';
import {Cover,Hero,Section,SongLine,EmptyPanel,ErrorText,Hoverable,GradientButton,OutlineButton,Badge,ink,duration} from '../../src/design';
import {colors as c} from '../../src/theme';
import Icon from '../../src/icons';

export default function PlaylistDetail(){
 const {id}=useLocalSearchParams(),{token,ready}=useSession(),{playSong}=useMusicPlayer(),{width}=useWindowDimensions();
 const {reload:reloadLibrary}=useLibrary();
 const [playlist,setPlaylist]=useState(null),[available,setAvailable]=useState([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[adding,setAdding]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const load=useCallback(()=>{if(!token||typeof id!=='string')return;let active=true;setLoading(true);
   Promise.all([request(`/me/playlists/${encodeURIComponent(id)}`,{token}),request('/songs?limit=50',{token})])
     .then(([p,s])=>{if(active){setPlaylist(p.playlist);setAvailable(s.songs||[]);}})
     .catch(e=>{if(active)setError(e.message)})
     .finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};},[token,id]);
 useFocusEffect(load);
 if(ready&&!token)return <Redirect href="/login"/>;
 const songs=playlist?.canciones||[],ids=new Set(songs.map(x=>String(x._id)));
 const total=songs.reduce((sum,s)=>sum+(Number(s.duracion)||0),0);
 async function play(){if(!songs.length)return;try{await playSong(songs[0],songs)}catch(e){setError(e.message)}}
 async function shuffle(){if(!songs.length)return;const pick=songs[Math.floor(Math.random()*songs.length)];try{await playSong(pick,songs)}catch(e){setError(e.message)}}
 async function add(song){
   if(!playlist||busy)return;setBusy(true);setError('');setNotice('');
   try{await request(`/me/playlists/${playlist._id}/songs/${song._id}`,{token,method:'POST'});
      const current=await request(`/me/playlists/${playlist._id}`,{token});setPlaylist(current.playlist);setNotice('Canción añadida a la playlist.');reloadLibrary();
   }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 const wide=width>=720;
 return <MusicScreen innerMaxWidth={1030}>
   <Hoverable onPress={()=>router.back()} hoverStyle={{opacity:.7}} style={styles.back}><Icon name="left" size={18} color={c.aqua}/><Text style={styles.backText}>Mi biblioteca</Text></Hoverable>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:25}}/>}<ErrorText message={error}/>
   {!!notice&&<Text style={styles.notice}>{notice}</Text>}
   {!!playlist&&<>
    <Hero wide={wide} tint={1} eyebrow="Tu playlist" title={playlist.nombre} subtitle={playlist.descripcion}
      cover={<Cover size={wide?200:170} uri={songs[0]?.portadaUrl} index={2} style={{borderRadius:18}}/>}
      meta={`${songs.length} canciones${total?' · '+Math.max(1,Math.round(total/60))+' min':''}`}>
      <View style={styles.actions}>
        <GradientButton icon="play" disabled={!songs.length} onPress={play}>Reproducir</GradientButton>
        <OutlineButton icon="shuffle" disabled={!songs.length} onPress={shuffle}>Aleatorio</OutlineButton>
        <OutlineButton icon={adding?'close':'plus'} onPress={()=>setAdding(!adding)}>{adding?'Cerrar':'Agregar canciones'}</OutlineButton>
      </View>
    </Hero>
    {adding&&<Section title="Agrega música a tu playlist" subtitle="Elige canciones publicadas en MusicAlg">
      {available.filter(s=>!ids.has(String(s._id))).map((s,i)=><View key={s._id} style={styles.addRow}>
        <Cover uri={s.portadaUrl} size={44} index={i}/>
        <View style={{flex:1,minWidth:0}}><Text style={styles.rowTitle} numberOfLines={1}>{s.nombre}</Text><Text style={styles.rowMeta}>{s.artistaNombre}</Text></View>
        <OutlineButton small icon="plus" disabled={busy} onPress={()=>add(s)}>Añadir</OutlineButton>
      </View>)}
      {!available.some(s=>!ids.has(String(s._id)))&&<EmptyPanel title="No hay más canciones por agregar" description="Cuando se publiquen nuevas canciones, aparecerán aquí."/>}
    </Section>}
    <Section title="Canciones de esta playlist">
      {songs.length?songs.map((s,i)=><SongLine key={s._id} song={s} index={i} numbered queue={songs} onError={setError}/>):
        <EmptyPanel icon="♫" title="Tu playlist está vacía" description="Agrega canciones para comenzar a escucharla." button="Agregar canciones" onPress={()=>setAdding(true)}/>}
    </Section>
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:6,paddingVertical:11,marginBottom:12},backText:{color:c.aqua,fontWeight:'850',fontSize:14},
 actions:{flexDirection:'row',gap:12,marginTop:20,flexWrap:'wrap'},
 addRow:{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:10,borderBottomColor:'rgba(42,242,208,.1)',borderBottomWidth:1},
 rowTitle:{color:c.ink,fontWeight:'850'},rowMeta:{color:ink.muted,fontSize:14,marginTop:4},
 notice:{color:c.aqua,marginBottom:12,fontWeight:'850'}
});

