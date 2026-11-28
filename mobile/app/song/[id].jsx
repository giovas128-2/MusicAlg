import React,{useEffect,useState} from 'react';
import {View,Text,Image,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect} from 'expo-router';
import {useSession} from '../../src/session';
import {request,API_URL} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {MusicScreen} from '../../src/ui';
import {Cover,Section,EmptyPanel,ErrorText,ink,duration} from '../../src/design';
import {colors as c} from '../../src/theme';
export default function SongDetail(){
 const {id}=useLocalSearchParams(),{token,ready}=useSession(),{playSong}=useMusicPlayer(),{width}=useWindowDimensions();
 const [qrDisponible,setQrDisponible]=useState(false);
 const [song,setSong]=useState(null),[saved,setSaved]=useState(false),[playlists,setPlaylists]=useState([]),[addOpen,setAddOpen]=useState(false);
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{if(!token||typeof id!=='string')return;let active=true;setLoading(true);
   Promise.allSettled([request(`/songs/${encodeURIComponent(id)}`,{token}),request('/me/favorites',{token}),request('/me/playlists',{token})])
     .then(r=>{if(!active)return;
       if(r[0].status==='fulfilled'){setSong(r[0].value.song);setQrDisponible(!!r[0].value.qrDisponible);}else setError(r[0].reason?.message||'No se pudo cargar la canción.');
       if(r[1].status==='fulfilled')setSaved(r[1].value.some(s=>String(s._id)===String(id)));
       if(r[2].status==='fulfilled')setPlaylists(r[2].value||[]);
     }).finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};
 },[id,token]);
 if(ready&&!token)return <Redirect href="/login"/>;
 async function play(){if(!song)return;try{await playSong(song);router.push('/player')}catch(e){setError(e.message)}}
 async function favorite(){
   try{await request(`/me/favorites/${song._id}`,{token,method:saved?'DELETE':'PUT'});setSaved(!saved)}
   catch(e){setError(e.message)}
 }
 async function add(p){
   try{await request(`/me/playlists/${p._id}/songs/${song._id}`,{token,method:'POST'});setNotice('Canción añadida a '+p.nombre+'.');setAddOpen(false)}
   catch(e){setError(e.message)}
 }
 return <MusicScreen innerMaxWidth={980}>
   <TouchableOpacity onPress={()=>router.back()} style={{marginBottom:19}}><Text style={{color:c.aqua,fontWeight:'900'}}>‹  Volver</Text></TouchableOpacity>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginTop:35}}/>}<ErrorText message={error}/>
   {!!notice&&<Text style={styles.notice}>{notice}</Text>}
   {!!song&&<>
     <View style={[styles.hero,width>=700&&styles.wide]}>
       <Cover uri={song.portadaUrl} size={width>=700?235:205}/>
       <View style={{flex:1,minWidth:0}}>
         <Text style={styles.kicker}>CANCIÓN · MUSICALG</Text><Text style={styles.title}>{song.nombre}</Text>
         <Text style={styles.artist}>{song.artistaNombre}</Text>
         <Text style={styles.meta}>{song.generoId?.nombre||'Música'} · {duration(song.duracion)}{song.clasificacion==='explicita'?' · Explícita':''}</Text>
         <View style={styles.actions}>
           <TouchableOpacity onPress={play} style={styles.mainButton}><Text style={styles.mainButtonText}>▶  Escuchar ahora</Text></TouchableOpacity>
           <TouchableOpacity onPress={favorite} style={styles.smallButton}><Text style={styles.smallIcon}>{saved?'♥':'♡'}</Text></TouchableOpacity>
           <TouchableOpacity onPress={()=>setAddOpen(!addOpen)} style={styles.smallButton}><Text style={styles.smallIcon}>＋</Text></TouchableOpacity>
         </View>
       </View>
     </View>
     {addOpen&&<Section title="Guardar en playlist">{playlists.map(p=><TouchableOpacity key={p._id} onPress={()=>add(p)} style={styles.option}>
       <Text style={styles.optionText}>♬  {p.nombre}</Text><Text style={{color:c.aqua,fontSize:22}}>＋</Text>
     </TouchableOpacity>)}{!playlists.length&&<EmptyPanel title="Aún no tienes playlists" description="Crea una en tu biblioteca para añadir esta canción."
       button="Ir a Biblioteca" onPress={()=>router.push('/(tabs)/library')}/>}</Section>}
     <View style={styles.qrCard}>
       <Text style={styles.qrTitle}>QR de esta canción</Text>
       {qrDisponible?<View style={styles.qrArea}>
         <Image style={styles.qrImage} source={{uri:`${API_URL}/songs/${song._id}/qr.png`}}/>
         <Text style={styles.qrCaption}>Escanéalo para abrir esta canción en MusicAlg. La reproducción requiere iniciar sesión.</Text>
       </View>:<Text style={styles.qrCaption}>Disponible cuando configuremos una URL pública de MusicAlg en el backend.</Text>}
     </View>
     {!!song.artistaId&&<TouchableOpacity onPress={()=>router.push({pathname:'/artist/[id]',params:{id:String(song.artistaId)}})}
       style={styles.artistLink}><Text style={styles.artistLinkText}>Ver perfil del artista  ›</Text></TouchableOpacity>}
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 qrCard:{padding:19,borderRadius:17,backgroundColor:ink.panel,borderWidth:1,borderColor:ink.border,marginVertical:20},
 qrTitle:{fontWeight:'900',color:c.ink,fontSize:17,marginBottom:13},
 qrArea:{alignItems:'center',gap:11},qrImage:{width:198,height:198,backgroundColor:'#FFFFFF',borderRadius:11},
 qrCaption:{color:ink.muted,fontSize:12,lineHeight:19,textAlign:'center'},
 hero:{borderWidth:1,borderColor:ink.border,backgroundColor:'#102326',borderRadius:23,padding:24,gap:22,alignItems:'center',marginBottom:25},
 wide:{flexDirection:'row'},kicker:{fontSize:10,color:c.aqua,letterSpacing:2,fontWeight:'900'},
 title:{fontSize:31,color:c.ink,fontWeight:'900',marginTop:10},artist:{fontSize:16,color:c.aqua,fontWeight:'800',marginTop:9},
 meta:{fontSize:12,color:ink.muted,marginTop:12},actions:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:10,marginTop:20},
 mainButton:{backgroundColor:c.aqua,borderRadius:13,paddingHorizontal:18,paddingVertical:14},mainButtonText:{color:'#002B25',fontWeight:'900'},
 smallButton:{width:48,height:48,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:'#21433D',borderWidth:1,borderColor:'#357D69'},
 smallIcon:{fontSize:25,color:c.aqua},option:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:15,backgroundColor:ink.panel,borderBottomWidth:1,borderColor:ink.border},
 optionText:{fontWeight:'800',color:c.ink},notice:{color:c.aqua,fontWeight:'800',marginBottom:16},
 artistLink:{padding:17,backgroundColor:ink.panel,borderRadius:15,borderWidth:1,borderColor:ink.border},
 artistLinkText:{color:c.aqua,fontWeight:'900'}
});
