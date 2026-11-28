import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet,useWindowDimensions,ActivityIndicator} from 'react-native';
import {router,Redirect} from 'expo-router';
import {useMusicPlayer} from '../src/player';
import {useSession} from '../src/session';
import {request} from '../src/api';
import {MusicScreen} from '../src/ui';
import {Cover,Section,SongLine,EmptyPanel,ErrorText,ink,duration} from '../src/design';
import {colors as c} from '../src/theme';

export default function Player(){
 const {token,ready}=useSession();
 const {song,status,toggle,previous,next,seek,queue,playSong}=useMusicPlayer();
 const {width}=useWindowDimensions();
 const desktop=width>=880;
 const [favorite,setFavorite]=useState(false),[error,setError]=useState('');
 const [barWidth,setBarWidth]=useState(1),[playlists,setPlaylists]=useState([]),[showPlaylists,setShowPlaylists]=useState(false);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{
   if(!song||!token)return;
   let active=true;setError('');setNotice('');
   Promise.allSettled([request('/me/favorites',{token}),request('/me/playlists',{token})])
     .then(r=>{if(!active)return;
       if(r[0].status==='fulfilled')setFavorite(r[0].value.some(s=>String(s._id)===String(song._id)));
       if(r[1].status==='fulfilled')setPlaylists(r[1].value||[]);
     });
   return()=>{active=false;};
 },[song?._id,token]);
 if(ready&&!token)return <Redirect href="/login"/>;
 if(!song)return <MusicScreen innerMaxWidth={560}>
   <EmptyPanel title="No estás reproduciendo música" description="Elige una canción de MusicAlg y aparecerá aquí."
     button="Buscar canciones" onPress={()=>router.push('/(tabs)/search')}/>
 </MusicScreen>;
 const length=Math.max(1,Number(status?.duration)||Number(song.duracion)||1);
 const current=Math.max(0,Number(status?.currentTime)||0);
 const progress=Math.max(0,Math.min(100,current/length*100));
 async function favoriteToggle(){
   if(busy)return;setBusy(true);setError('');
   try{await request(`/me/favorites/${song._id}`,{token,method:favorite?'DELETE':'PUT'});setFavorite(!favorite);}
   catch(e){setError(e.message)}finally{setBusy(false)}
 }
 async function addPlaylist(p){
   if(busy)return;setBusy(true);setError('');
   try{await request(`/me/playlists/${p._id}/songs/${song._id}`,{token,method:'POST'});
     setNotice('Canción añadida a '+p.nombre);setShowPlaylists(false);}
   catch(e){setError(e.message)}finally{setBusy(false)}
 }
 function seekPress(e){
   const x=Number(e?.nativeEvent?.locationX);
   if(Number.isFinite(x))seek(length*Math.min(1,Math.max(0,x/Math.max(barWidth,1)))).catch(err=>setError(err.message));
 }
 async function skip(fn){try{await fn()}catch(e){setError(e.message)}}
 return <MusicScreen innerMaxWidth={1100} contentContainerStyle={{paddingTop:19}}>
   <TouchableOpacity onPress={()=>router.back()} accessibilityRole="button" style={styles.back}>
     <Text style={styles.backText}>⌄  Volver a MusicAlg</Text>
   </TouchableOpacity>
   <ErrorText message={error}/>
   {!!notice&&<Text style={styles.notice}>{notice}</Text>}
   <View style={[styles.layout,desktop&&styles.desktop]}>
     <View style={styles.artColumn}>
       <Cover uri={song.portadaUrl} size="100%" index={4} style={styles.cover}/>
     </View>
     <View style={styles.details}>
       <Text style={styles.kicker}>♫  REPRODUCIENDO AHORA</Text>
       <View style={styles.trackTitleRow}>
         <View style={{flex:1,minWidth:0}}><Text style={styles.title}>{song.nombre}</Text><Text style={styles.artist}>{song.artistaNombre}</Text></View>
         <TouchableOpacity accessibilityRole="button" accessibilityLabel={favorite?'Quitar de favoritos':'Agregar a favoritos'}
           onPress={favoriteToggle} disabled={busy} style={styles.favorite}>
           <Text style={[styles.heart,favorite&&{color:c.aqua}]}>{favorite?'♥':'♡'}</Text>
         </TouchableOpacity>
       </View>
       <TouchableOpacity accessibilityRole="adjustable" accessibilityLabel="Posición de reproducción"
         onLayout={e=>setBarWidth(e.nativeEvent.layout.width)} onPress={seekPress} style={styles.track}>
         <View style={[styles.progress,{width:`${progress}%`}]}/>
       </TouchableOpacity>
       <View style={styles.times}><Text style={styles.time}>{duration(current)}</Text><Text style={styles.time}>{duration(length)}</Text></View>
       <View style={styles.controls}>
         <TouchableOpacity accessibilityLabel="Canción anterior" onPress={()=>skip(previous)} style={styles.skip}>
           <Text style={styles.skipText}>Ⅰ◀</Text>
         </TouchableOpacity>
         <TouchableOpacity accessibilityLabel={status?.playing?'Pausar':'Reproducir'} onPress={toggle} style={styles.play}>
           <Text style={styles.playText}>{status?.playing?'Ⅱ':'▶'}</Text>
         </TouchableOpacity>
         <TouchableOpacity accessibilityLabel="Siguiente canción" onPress={()=>skip(next)} style={styles.skip}>
           <Text style={styles.skipText}>▶Ⅰ</Text>
         </TouchableOpacity>
       </View>
       <View style={styles.actions}>
         <TouchableOpacity style={styles.action} onPress={()=>setShowPlaylists(!showPlaylists)}>
           <Text style={styles.actionText}>＋  Añadir a playlist</Text>
         </TouchableOpacity>
         <TouchableOpacity style={styles.action} onPress={()=>router.push({pathname:'/song/[id]',params:{id:song._id}})}>
           <Text style={styles.actionText}>▤  Detalles</Text>
         </TouchableOpacity>
       </View>
       {showPlaylists&&<View style={styles.playlists}>
         <Text style={styles.playlistTitle}>Guardar canción en</Text>
         {playlists.map(p=><TouchableOpacity key={p._id} disabled={busy} style={styles.option} onPress={()=>addPlaylist(p)}>
           <Text style={styles.optionText}>{p.nombre}</Text><Text style={{color:c.aqua,fontSize:23}}>＋</Text>
         </TouchableOpacity>)}
         {!playlists.length&&<EmptyPanel title="No tienes playlists" description="Crea una playlist desde tu biblioteca para guardar canciones."
           button="Ir a Biblioteca" onPress={()=>router.push('/(tabs)/library')}/>}
       </View>}
     </View>
   </View>
   {!!queue?.length&&queue.length>1&&<Section title="Cola de reproducción" subtitle="Tus siguientes canciones">
     {queue.filter(s=>String(s._id)!==String(song._id)).map((s,i)=><SongLine key={s._id} song={s} index={i} queue={queue} onError={setError}/>)}
   </Section>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{alignSelf:'flex-start',paddingVertical:10,marginBottom:20},backText:{color:c.aqua,fontWeight:'850',fontSize:13},
 layout:{gap:27,marginBottom:36},desktop:{flexDirection:'row',alignItems:'center',gap:55},
 artColumn:{width:'100%',maxWidth:480,alignSelf:'center',flexShrink:1},
 cover:{width:'100%',height:undefined,aspectRatio:1,borderRadius:24},
 details:{flex:1,minWidth:0,justifyContent:'center'},
 kicker:{fontSize:11,color:c.aqua,letterSpacing:1.8,fontWeight:'900',marginBottom:17},
 trackTitleRow:{flexDirection:'row',alignItems:'center',gap:14,marginBottom:29},
 title:{color:c.ink,fontSize:30,fontWeight:'900',letterSpacing:-.6},
 artist:{color:ink.muted,fontSize:15,marginTop:8},favorite:{padding:9},heart:{fontSize:31,color:c.ink},
 track:{width:'100%',height:10,borderRadius:8,backgroundColor:'#2C494A',overflow:'hidden'},
 progress:{height:10,backgroundColor:c.aqua,borderRadius:8},
 times:{flexDirection:'row',justifyContent:'space-between',marginTop:10},
 time:{fontSize:11,color:ink.muted,fontWeight:'700'},
 controls:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:40,marginVertical:28},
 skip:{padding:13},skipText:{fontSize:22,fontWeight:'900',color:c.ink},
 play:{width:74,height:74,borderRadius:40,backgroundColor:c.aqua,alignItems:'center',justifyContent:'center'},
 playText:{fontSize:30,fontWeight:'900',color:'#002E28'},
 actions:{flexDirection:'row',gap:10,justifyContent:'center',flexWrap:'wrap'},
 action:{backgroundColor:'#102E2A',borderRadius:14,paddingVertical:13,paddingHorizontal:16,borderColor:'#276B61',borderWidth:1},
 actionText:{fontSize:12,color:c.aqua,fontWeight:'900'},
 playlists:{backgroundColor:ink.panel,borderRadius:16,borderWidth:1,borderColor:ink.border,padding:15,marginTop:20},
 playlistTitle:{color:c.ink,fontWeight:'900',fontSize:15,marginBottom:12},
 option:{borderTopWidth:1,borderTopColor:ink.border,padding:13,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 optionText:{color:c.ink,fontWeight:'800',fontSize:13},notice:{color:c.aqua,fontWeight:'800',marginBottom:12}
});
