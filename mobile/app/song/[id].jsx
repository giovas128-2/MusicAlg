import React,{useEffect,useState} from 'react';
import {View,Text,Image,Linking,ActivityIndicator,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useSession} from '../../src/session';
import {request,API_URL} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {useLibrary} from '../../src/library';
import {MusicScreen} from '../../src/ui';
import {Cover,Hero,Section,EmptyPanel,ErrorText,Hoverable,GradientButton,IconButton,OutlineButton,Badge,ink,duration} from '../../src/design';
import {colors as c} from '../../src/theme';
import Icon from '../../src/icons';

export default function SongDetail(){
 const {id}=useLocalSearchParams(),{token,ready}=useSession(),{playSong,song:current,status,toggle}=useMusicPlayer(),{width}=useWindowDimensions();
 const {favorites,toggleFavorite,openPicker}=useLibrary();
 const [qrDisponible,setQrDisponible]=useState(false),[qrFailed,setQrFailed]=useState(false);
 const [song,setSong]=useState(null);
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{if(!token||typeof id!=='string')return;let active=true;setLoading(true);setQrFailed(false);
   request(`/songs/${encodeURIComponent(id)}`,{token})
     .then(r=>{if(!active)return;setSong(r.song);setQrDisponible(!!r.qrDisponible);})
     .catch(e=>{if(active)setError(e.message||'No se pudo cargar la canción.');})
     .finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};
 },[id,token]);
 // Quien llega desde un código QR sin sesión inicia sesión y vuelve a esta canción.
 if(ready&&!token)return <Redirect href={{pathname:'/login',params:{next:`/song/${id}`}}}/>;
 const isCurrent=song&&current&&String(current._id)===String(song._id);
 const playing=isCurrent&&!!status?.playing;
 async function play(){if(!song)return;if(isCurrent){toggle();return;}try{await playSong(song)}catch(e){setError(e.message)}}
 const wide=width>=700;
 const saved=song&&favorites.has(String(song._id));
 return <MusicScreen innerMaxWidth={980}>
   <Hoverable onPress={()=>router.canGoBack()?router.back():router.replace('/(tabs)')} hoverStyle={{opacity:.7}} style={styles.back}>
     <Icon name="left" size={18} color={c.aqua}/><Text style={styles.backText}>Volver</Text></Hoverable>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginTop:35}}/>}<ErrorText message={error}/>
   {!!song&&<>
     <Hero wide={wide} tint={0} eyebrow="Canción · MusicAlg" title={song.nombre} subtitle={song.artistaNombre}
       cover={<Cover uri={song.portadaUrl} size={wide?230:200} style={{borderRadius:18}}/>}
       meta={`${song.generoId?.nombre||'Música'} · ${duration(song.duracion)}${song.clasificacion==='explicita'?' · Explícita':''}${song.reproducciones?' · '+song.reproducciones+' reproducciones':''}`}>
       <View style={styles.actions}>
         <GradientButton icon={playing?'pause':'play'} onPress={play}>{playing?'Pausar':'Escuchar ahora'}</GradientButton>
         <IconButton name="heart" size={50} iconSize={21} active={saved} label={saved?'Quitar de favoritos':'Añadir a favoritos'} onPress={()=>toggleFavorite(song)}/>
         <IconButton name="plus" size={50} iconSize={21} label="Añadir a una playlist" onPress={()=>openPicker(song)}/>
       </View>
     </Hero>
     <View style={[styles.qrCard,wide&&{flexDirection:'row',alignItems:'center',gap:28}]}>
       <LinearGradient pointerEvents="none" colors={['rgba(42,242,208,.14)','rgba(42,242,208,0)']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
       <View style={styles.qrFrame}>
         {qrDisponible&&!qrFailed?<Image style={styles.qrImage} source={{uri:`${API_URL}/songs/${song._id}/qr.png?v=3`}} onError={()=>setQrFailed(true)} accessibilityLabel={`Código QR de ${song.nombre}`}/>:
           <View style={[styles.qrImage,{alignItems:'center',justifyContent:'center',backgroundColor:'#0B1A1D'}]}><Icon name="qr" size={70} color="#2B6F66" stroke={1.4}/></View>}
       </View>
       <View style={{flex:1,minWidth:0}}>
         <Badge>Código QR</Badge>
         <Text style={styles.qrTitle}>Comparte esta canción</Text>
         <Text style={styles.qrCaption}>{!qrDisponible
           ?'El código QR estará disponible cuando se configure la URL pública de MusicAlg (PUBLIC_APP_URL) en el backend.'
           :qrFailed?'No se pudo mostrar el QR. Comprueba la conexión, PUBLIC_APP_URL y que el backend esté actualizado.'
           :'Escanea el código para abrir esta canción en MusicAlg. Quien lo escanee debe iniciar sesión para escucharla.'}</Text>
         {qrDisponible&&<OutlineButton small icon="download" style={{marginTop:12}} onPress={()=>Linking.openURL(`${API_URL}/songs/${song._id}/qr.png?v=3`)}>Abrir QR en otra pestaña</OutlineButton>}
       </View>
     </View>
     {!!song.artistaId&&<Hoverable onPress={()=>router.push({pathname:'/artist/[id]',params:{id:String(song.artistaId._id||song.artistaId)}})}
       hoverStyle={{borderColor:c.aqua}} style={styles.artistLink}><Icon name="mic" size={20} color={c.aqua}/>
       <Text style={styles.artistLinkText}>Ver perfil del artista</Text><View style={{flex:1}}/><Icon name="right" size={20} color={c.aqua}/></Hoverable>}
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:6,paddingVertical:11,marginBottom:12},backText:{color:c.aqua,fontWeight:'850',fontSize:14},
 actions:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:12,marginTop:20},
 qrCard:{padding:24,borderRadius:24,backgroundColor:'#08191B',borderWidth:1,borderColor:'rgba(42,242,208,.25)',marginBottom:18,overflow:'hidden',gap:20,alignItems:'center'},
 qrFrame:{padding:12,borderRadius:18,backgroundColor:'#FFFFFF',...(Platform.OS==='web'?{boxShadow:'0 14px 40px rgba(0,0,0,.5), 0 0 40px rgba(42,242,208,.18)'}:{elevation:8})},
 qrImage:{width:190,height:190,backgroundColor:'#FFFFFF',borderRadius:8},
 qrTitle:{fontWeight:'900',color:c.ink,fontSize:22,marginTop:12},
 qrCaption:{color:ink.muted,fontSize:14,lineHeight:21,marginTop:8,maxWidth:520},
 artistLink:{flexDirection:'row',alignItems:'center',gap:12,padding:18,backgroundColor:'rgba(29,33,38,.8)',borderRadius:18,borderWidth:1,borderColor:'rgba(42,242,208,.16)'},
 artistLinkText:{color:c.ink,fontWeight:'900',fontSize:14}
});

