import React,{useEffect,useState} from 'react';
import {View,Text,Image,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions,Platform} from 'react-native';
import {router,useLocalSearchParams} from 'expo-router';
import {request,API_URL} from '../../src/api';
import {MusicScreen} from '../../src/ui';
import {Cover,ArtistLogo,PageTitle,ErrorText,ink} from '../../src/design';
import {colors as c} from '../../src/theme';
import {useLocalAudio} from '../../src/local-audio';

export default function ReferenceDetail(){
 const {clave}=useLocalSearchParams(),{width}=useWindowDimensions(),local=useLocalAudio();
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{
   if(typeof clave!=='string'){setLoading(false);return;}
   let active=true;
   request(`/referencias/electronica/${encodeURIComponent(clave)}`).then(r=>{if(active)setData(r)})
     .catch(e=>{if(active)setError(e.message)})
     .finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};
 },[clave]);
 const item=data?.referencia;
 const cover=item?.estadoPortada==='autorizada'&&item.portadaUrl?item.portadaUrl:(item?.albumId?.portadaUrl||null);
 const qrUrl=item?`${API_URL}/referencias/electronica/${encodeURIComponent(item.clave)}/qr.png`:null;
 const localReady=item&&local.hasFile(item.clave);
 return <MusicScreen innerMaxWidth={870}>
   <TouchableOpacity accessibilityRole="button" onPress={()=>router.back()} style={styles.back}>
     <Text style={{color:c.aqua,fontWeight:'900'}}>‹  Volver a electrónica</Text>
   </TouchableOpacity>
   <PageTitle eyebrow="CATÁLOGO MUSICAL" title="Ficha de canción"
     subtitle="Ficha del catálogo y reproducción de prueba con archivos de tu laptop, sin publicar audio."/>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:30}}/>}
   <ErrorText message={error}/>
   {!!item&&<>
     <View style={[styles.hero,width>=700&&styles.heroWide]}>
       <Cover uri={cover} size={width>=700?205:176}/>
       <View style={styles.heroInfo}>
         <Text style={styles.kicker}>ELECTRÓNICA</Text>
         <Text style={styles.title}>{item.nombre}</Text>
         <Text style={styles.artist}>{item.artistaNombre}</Text>
         {!!item.album&&<Text style={styles.metadata}>Lanzamiento: {item.album}{item.anio?' · '+item.anio:''}</Text>}
         {!!item.albumId?.portadaConceptual&&<Text style={styles.coverNote}>Portada conceptual de MusicAlg · No oficial</Text>}
         <View style={[styles.status,localReady&&styles.statusReady]}>
           <Text style={[styles.statusText,localReady&&{color:'#81F7CF'}]}>
             {localReady?'♫  MP3 local conectado':'Ficha informativa · Sin audio publicado'}
           </Text>
         </View>
         {!!localReady&&<TouchableOpacity accessibilityRole="button" style={styles.play}
            onPress={()=>{if(local.playTrack(item))router.push('/player-local')}}>
           <Text style={styles.playText}>▶  Reproducir en MusicAlg</Text>
         </TouchableOpacity>}
         {!localReady&&Platform.OS==='web'&&<TouchableOpacity accessibilityRole="button"
            onPress={()=>router.push('/(tabs)/search')} style={styles.connect}>
           <Text style={styles.connectText}>♫  Conectar carpeta demo-audio</Text>
         </TouchableOpacity>}
       </View>
     </View>
     {!!item.artistaId?._id&&<TouchableOpacity accessibilityRole="button"
       accessibilityLabel={`Abrir perfil de ${item.artistaId.nombreArtistico}`}
       onPress={()=>router.push({pathname:'/artist/[id]',params:{id:item.artistaId._id}})}
       style={styles.artistCard}>
       <View style={styles.artistPreview}>
         <Cover uri={item.artistaId.fotoUrl} size={66} shape="circle"/>
         {!!item.artistaId.logoUrl&&<View style={styles.artistMiniLogo}>
           <ArtistLogo uri={item.artistaId.logoUrl} size={43}/>
         </View>}
       </View>
       <View style={{flex:1,minWidth:0}}>
         <Text style={styles.artistCardKicker}>PERFIL DEL ARTISTA</Text>
         <Text style={styles.artistCardName}>{item.artistaId.nombreArtistico}</Text>
       </View>
       <Text style={styles.artistCardArrow}>›</Text>
     </TouchableOpacity>}
     {!!item.albumId?._id&&<TouchableOpacity accessibilityRole="button"
       accessibilityLabel={`Ver el lanzamiento ${item.albumId.nombre}`}
       onPress={()=>router.push({pathname:'/album/[id]',params:{id:item.albumId._id}})}
       style={styles.albumCard}>
       <Cover uri={item.albumId.portadaUrl} size={76}/>
       <View style={{flex:1,minWidth:0}}>
         <Text style={styles.artistCardKicker}>ÁLBUM / LANZAMIENTO</Text>
         <Text style={styles.artistCardName}>{item.albumId.nombre}</Text>
         <Text style={styles.albumYear}>{item.albumId.anio||''} · Ver otras canciones</Text>
       </View>
       <Text style={styles.artistCardArrow}>›</Text>
     </TouchableOpacity>}
     <View style={styles.panel}>
       <Text style={styles.heading}>Licencias y contenido</Text>
       <Text style={styles.description}>Esta ficha no tiene audio comercial publicado en el servidor. Puedes escuchar una copia local seleccionada por ti desde tu laptop, sin distribuirla.
         {item.estadoPortada!=='autorizada'?' La imagen es una ilustración de MusicAlg, no la carátula comercial oficial.':''}
       </Text>
       <Text style={styles.description}>Este registro nos ayuda a organizar el catálogo sin distribuir archivos protegidos ni asumir permisos que aún no tenemos.</Text>
     </View>
     <View style={styles.panel}>
       <Text style={styles.heading}>Código QR de la ficha</Text>
       {data.qrDisponible?<View style={styles.qrArea}>
          <Image source={{uri:qrUrl}} style={{width:200,height:200,backgroundColor:'#FFFFFF',borderRadius:12}}/>
          <Text style={styles.qrHint}>Al escanearlo se abre esta ficha informativa de MusicAlg, no un audio de terceros.</Text>
        </View>:
        <Text style={styles.description}>El código QR se generará sin costo en cuanto configuremos la dirección pública de MusicAlg (PUBLIC_APP_URL). Por ahora, el identificador de la ficha ya está guardado.</Text>}
       <Text style={styles.ref}>Referencia: {item.qrCodigo}</Text>
     </View>
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{paddingVertical:12,marginBottom:14},
 hero:{padding:24,backgroundColor:'#0E2928',borderRadius:21,borderWidth:1,borderColor:ink.border,alignItems:'center',gap:19,marginBottom:22},
 heroWide:{flexDirection:'row',alignItems:'center'},heroInfo:{flex:1,minWidth:0},kicker:{fontSize:10,color:c.aqua,letterSpacing:2,fontWeight:'900'},
 title:{fontWeight:'900',fontSize:31,color:c.ink,marginTop:10},artist:{fontSize:18,color:ink.muted,marginTop:11,fontWeight:'750'},
 metadata:{color:ink.muted,marginTop:12,fontSize:12},
 coverNote:{color:'#9DF2DA',fontSize:11,marginTop:10,lineHeight:18},
 status:{backgroundColor:'#423326',padding:11,borderRadius:10,alignSelf:'flex-start',marginTop:18},
 statusText:{fontSize:12,color:'#FFD7A7',fontWeight:'850'},
 statusReady:{backgroundColor:'#0E3C35'},
 play:{marginTop:15,backgroundColor:c.aqua,paddingHorizontal:19,paddingVertical:14,borderRadius:14,alignSelf:'flex-start'},
 playText:{fontSize:13,color:'#00392C',fontWeight:'900'},
 connect:{padding:13,borderRadius:13,marginTop:12,backgroundColor:'#183E38',borderWidth:1,borderColor:'#328470'},
 connectText:{color:c.aqua,fontSize:12,fontWeight:'900'},
 artistCard:{flexDirection:'row',alignItems:'center',gap:17,backgroundColor:'#11322E',borderColor:'#2A7969',borderWidth:1,padding:15,borderRadius:17,marginBottom:18},
 artistPreview:{position:'relative',paddingRight:12,paddingBottom:10},
 artistMiniLogo:{position:'absolute',right:0,bottom:0},
 artistCardKicker:{color:c.aqua,fontWeight:'900',fontSize:10,letterSpacing:1.1},
 artistCardName:{color:c.ink,fontWeight:'900',fontSize:16,marginTop:5},
 artistCardArrow:{color:c.aqua,fontSize:29},
 albumCard:{flexDirection:'row',alignItems:'center',gap:13,backgroundColor:'#142B32',borderColor:ink.border,borderWidth:1,padding:14,borderRadius:17,marginBottom:18},
 albumYear:{fontSize:11,color:ink.muted,marginTop:6},
 panel:{backgroundColor:ink.panel,borderRadius:18,borderWidth:1,borderColor:ink.border,padding:21,marginBottom:17},
 heading:{color:c.ink,fontSize:18,fontWeight:'900',marginBottom:11},
 description:{color:ink.muted,fontSize:13,lineHeight:21,marginBottom:10},
 qrArea:{alignItems:'center',gap:13},qrHint:{color:ink.muted,fontSize:11,textAlign:'center'},
 ref:{color:c.aqua,fontSize:11,fontWeight:'800',marginTop:12}
});
