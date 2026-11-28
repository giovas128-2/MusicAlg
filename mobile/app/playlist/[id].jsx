import React,{useCallback,useState} from 'react';
import {View,Text,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect,useFocusEffect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {MusicScreen} from '../../src/ui';
import {Cover,Section,SongLine,EmptyPanel,ErrorText,ink} from '../../src/design';
import {colors as c} from '../../src/theme';
export default function PlaylistDetail(){
 const {id}=useLocalSearchParams(),{token,ready}=useSession(),{playSong}=useMusicPlayer(),{width}=useWindowDimensions();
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
 async function play(){if(!songs.length)return;try{await playSong(songs[0],songs);router.push('/player')}catch(e){setError(e.message)}}
 async function add(song){
   if(!playlist||busy)return;setBusy(true);setError('');setNotice('');
   try{await request(`/me/playlists/${playlist._id}/songs/${song._id}`,{token,method:'POST'});
      const current=await request(`/me/playlists/${playlist._id}`,{token});setPlaylist(current.playlist);setNotice('Canción añadida a la playlist.');
   }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <MusicScreen innerMaxWidth={1030}>
   <TouchableOpacity onPress={()=>router.back()} style={{marginBottom:18}}><Text style={styles.back}>‹  Mi biblioteca</Text></TouchableOpacity>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:25}}/>}<ErrorText message={error}/>
   {!!notice&&<Text style={styles.notice}>{notice}</Text>}
   {!!playlist&&<>
    <View style={[styles.hero,width>=720&&styles.wide]}>
      <Cover size={width>=720?176:155}/>
      <View style={{flex:1,minWidth:0}}><Text style={styles.eyebrow}>TU PLAYLIST</Text>
        <Text style={styles.title}>{playlist.nombre}</Text>
        {!!playlist.descripcion&&<Text style={styles.desc}>{playlist.descripcion}</Text>}
        <Text style={styles.meta}>{songs.length} canciones</Text>
        <View style={styles.actions}>
          <TouchableOpacity onPress={play} disabled={!songs.length} style={[styles.button,!songs.length&&{opacity:.5}]}><Text style={styles.buttonText}>▶  Reproducir</Text></TouchableOpacity>
          <TouchableOpacity onPress={()=>setAdding(!adding)} style={styles.secondary}><Text style={styles.secondaryText}>{adding?'Cerrar':'＋ Agregar canciones'}</Text></TouchableOpacity>
        </View>
      </View>
    </View>
    {adding&&<Section title="Agrega música a tu playlist" subtitle="Elige canciones publicadas en MusicAlg">
      {available.filter(s=>!ids.has(String(s._id))).map((s,i)=><View key={s._id} style={styles.addRow}>
        <View style={{flex:1,minWidth:0}}><Text style={styles.rowTitle} numberOfLines={1}>{s.nombre}</Text><Text style={styles.rowMeta}>{s.artistaNombre}</Text></View>
        <TouchableOpacity disabled={busy} style={styles.addBtn} onPress={()=>add(s)} accessibilityRole="button"><Text style={styles.addBtnText}>＋ Añadir</Text></TouchableOpacity>
      </View>)}
      {!available.some(s=>!ids.has(String(s._id)))&&<EmptyPanel title="No hay más canciones por agregar" description="Cuando se publiquen nuevas canciones, aparecerán aquí."/>}
    </Section>}
    <Section title="Canciones de esta playlist">
      {songs.length?songs.map((s,i)=><SongLine key={s._id} song={s} index={i} queue={songs} onError={setError}/>):
        <EmptyPanel icon="♫" title="Tu playlist está vacía" description="Agrega canciones para comenzar a escucharla." button="＋ Agregar canciones" onPress={()=>setAdding(true)}/>}
    </Section>
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{color:c.aqua,fontWeight:'800'},hero:{borderRadius:21,padding:24,borderWidth:1,borderColor:ink.border,backgroundColor:'#112829',marginBottom:27,gap:19,alignItems:'center'},
 wide:{flexDirection:'row',alignItems:'center'},eyebrow:{color:c.aqua,fontWeight:'900',fontSize:10,letterSpacing:1.8},
 title:{color:c.ink,fontWeight:'900',fontSize:29,marginTop:7},desc:{color:ink.muted,fontSize:13,lineHeight:19,marginTop:8},
 meta:{color:ink.muted,fontSize:12,marginTop:11},actions:{flexDirection:'row',gap:9,marginTop:18,flexWrap:'wrap'},
 button:{backgroundColor:c.aqua,borderRadius:12,paddingVertical:13,paddingHorizontal:17},buttonText:{color:'#002D27',fontWeight:'900',fontSize:12},
 secondary:{borderRadius:12,padding:13,borderWidth:1,borderColor:ink.border},secondaryText:{color:c.aqua,fontWeight:'850',fontSize:12},
 addRow:{flexDirection:'row',alignItems:'center',gap:15,paddingVertical:11,borderBottomColor:ink.border,borderBottomWidth:1},
 rowTitle:{color:c.ink,fontWeight:'850'},rowMeta:{color:ink.muted,fontSize:12,marginTop:4},addBtn:{padding:10,backgroundColor:'#17483F',borderRadius:10},
 addBtnText:{color:c.aqua,fontSize:12,fontWeight:'900'},notice:{color:c.aqua,marginBottom:12,fontWeight:'850'}
});
