import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {MusicScreen} from '../../src/ui';
import {Cover,ArtistLogo,Section,SongLine,EmptyPanel,ErrorText,ink} from '../../src/design';
import {colors as c} from '../../src/theme';
import {useLocalAudio} from '../../src/local-audio';
import ReferencePlay from '../../src/reference-play';

const typeName={album:'Álbum',ep:'EP',sencillo:'Sencillo'};
export default function AlbumDetail(){
 const {id}=useLocalSearchParams(),{token,ready}=useSession();
 const {playSong}=useMusicPlayer(),{width}=useWindowDimensions(),local=useLocalAudio();
 const [record,setRecord]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{
   if(!token||typeof id!=='string')return;
   let active=true;setLoading(true);setError('');
   request(`/albums/${encodeURIComponent(id)}`,{token})
     .then(x=>{if(active)setRecord(x)})
     .catch(e=>{if(active)setError(e.message)})
     .finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};
 },[id,token]);
 if(ready&&!token)return <Redirect href="/login"/>;
 const album=record?.album,songs=record?.songs||[],references=record?.references||[];
 const localTracks=references.filter(x=>local.hasFile(x.clave));
 async function play(){
   if(!songs.length)return;
   try{await playSong(songs[0],songs);router.push('/player')}
   catch(e){setError(e.message)}
 }
 const wide=width>=750;
 const releaseType=typeName[album?.tipo]||'Álbum';
 return <MusicScreen innerMaxWidth={1080}>
   <TouchableOpacity accessibilityRole="button" onPress={()=>router.back()} style={styles.back}>
     <Text style={styles.backText}>‹  Volver a descubrir música</Text>
   </TouchableOpacity>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginTop:30}}/>}
   <ErrorText message={error}/>
   {!!album&&<>
     <View style={[styles.hero,wide&&styles.heroWide]}>
       <Cover uri={album.portadaUrl} size={wide?248:214} style={styles.artwork}/>
       <View style={styles.heroInfo}>
         <Text style={styles.kicker}>{releaseType.toUpperCase()} · {album.origen==='referencia'?'CATÁLOGO INFORMATIVO':'MUSICALG'}</Text>
         <Text style={styles.title}>{album.nombre}</Text>
         <TouchableOpacity accessibilityRole="button" disabled={!album.artistaId?._id}
           style={styles.artistIdentity}
           accessibilityLabel={'Abrir perfil del artista '+(album.artistaId?.nombreArtistico||'')}
           onPress={()=>album.artistaId?._id&&router.push({pathname:'/artist/[id]',params:{id:album.artistaId._id}})}>
           {!!album.artistaId?.logoUrl&&<ArtistLogo uri={album.artistaId.logoUrl} size={62}/>}
           <View style={{flex:1,minWidth:0}}>
             <Text style={styles.artist}>{album.artistaId?.nombreArtistico||'Artista'}</Text>
             <Text style={styles.artistLink}>Ver su perfil y discografía ›</Text>
           </View>
         </TouchableOpacity>
         <Text style={styles.meta}>{album.anio||''}{album.anio?' · ':''}{releaseType} · {songs.length+references.length} {songs.length+references.length===1?'canción':'canciones'} del catálogo</Text>
         {!!album.portadaConceptual&&<Text style={styles.coverNote}>✦ Portada conceptual de MusicAlg · No es la carátula oficial</Text>}
         {!!album.descripcion&&album.origen!=='referencia'&&<Text style={styles.description}>{album.descripcion}</Text>}
         {!!localTracks.length&&<TouchableOpacity accessibilityRole="button"
           onPress={()=>local.playTrack(localTracks[0],references)} style={styles.play}>
           <Text style={styles.playLabel}>▶  Reproducir {releaseType.toLowerCase()} · MP3 locales</Text>
         </TouchableOpacity>}
         {!!songs.length&&<TouchableOpacity accessibilityRole="button" onPress={play} style={styles.play}>
           <Text style={styles.playLabel}>▶  Reproducir {releaseType.toLowerCase()}</Text>
         </TouchableOpacity>}
         {!songs.length&&!localTracks.length&&<View style={styles.noAudio}>
           <Text style={styles.noAudioText}>♫  Selecciona la carpeta demo-audio en Explorar para escuchar estos temas en tu laptop.</Text>
         </View>}
       </View>
     </View>
     {!!references.length&&<Section title="Canciones de este lanzamiento"
       subtitle="Escucha los MP3 de tu laptop con ▶. Las grabaciones comerciales no se publican.">
       {references.map((item,i)=><View key={item.clave} style={styles.referenceEntry}>
         <TouchableOpacity accessibilityRole="button"
          accessibilityLabel={`Abrir información sobre ${item.nombre}`}
          onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:item.clave}})}
          style={styles.referenceRow}>
          <Text style={styles.rowIndex}>{String(i+1).padStart(2,'0')}</Text>
          <Cover uri={album.portadaUrl} size={56} index={i}/>
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.trackTitle} numberOfLines={1}>{item.nombre}</Text>
            <Text style={styles.trackArtist} numberOfLines={1}>{item.artistaNombre}</Text>
            <Text style={styles.noAudioLabel}>{local.hasFile(item.clave)?'♫  MP3 local disponible':'Ficha informativa · Sin archivo conectado'}</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
       </TouchableOpacity>
       <ReferencePlay track={item} queue={references} compact/>
       </View>)}
     </Section>}
     {!!songs.length&&<Section title="Canciones disponibles para escuchar">
       {songs.map((song,i)=><SongLine key={song._id} song={song} queue={songs} index={i} onError={setError}/>)}
     </Section>}
     {!references.length&&!songs.length&&<EmptyPanel title="Este lanzamiento aún no tiene canciones"
       description="Cuando se agreguen canciones a este álbum, aparecerán aquí."/>}
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{alignSelf:'flex-start',paddingVertical:11,marginBottom:15},backText:{color:c.aqua,fontWeight:'850',fontSize:13},
 hero:{backgroundColor:'#102528',borderWidth:1,borderColor:'#2B6059',padding:25,borderRadius:24,marginBottom:30,gap:23,alignItems:'center'},
 heroWide:{flexDirection:'row',alignItems:'center',gap:28},
 artwork:{borderRadius:19},
 heroInfo:{flex:1,minWidth:0,justifyContent:'center',alignItems:'flex-start'},
 kicker:{fontSize:11,letterSpacing:1.6,fontWeight:'900',color:c.aqua},
 title:{fontSize:30,fontWeight:'900',color:c.ink,letterSpacing:-.5,marginTop:10},
 artistIdentity:{flexDirection:'row',alignItems:'center',gap:12,marginTop:10},
 artist:{color:c.aqua,fontWeight:'850',fontSize:17},
 artistLink:{color:'#A7D6CB',fontWeight:'800',fontSize:11,marginTop:5},
 meta:{color:ink.muted,fontSize:12,marginTop:12},
 coverNote:{fontSize:11,color:'#A6D9CD',marginTop:11,lineHeight:17},
 description:{color:ink.muted,lineHeight:21,fontSize:12,marginTop:12},
 play:{backgroundColor:c.aqua,paddingVertical:13,paddingHorizontal:19,borderRadius:13,marginTop:19},
 playLabel:{color:'#002D26',fontWeight:'900',fontSize:13},
 noAudio:{borderRadius:12,borderWidth:1,borderColor:'#557251',backgroundColor:'#1C362F',padding:12,marginTop:18},
 noAudioText:{color:'#A5E3C4',fontWeight:'800',fontSize:12},
 referenceEntry:{flexDirection:'row',alignItems:'center',gap:11,borderBottomWidth:1,borderBottomColor:ink.border},
 referenceRow:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:13,paddingVertical:11},
 rowIndex:{width:23,fontSize:12,color:ink.muted,textAlign:'center',fontWeight:'800'},
 trackTitle:{color:c.ink,fontSize:14,fontWeight:'900'},trackArtist:{color:ink.muted,fontSize:12,marginTop:4},
 noAudioLabel:{color:'#A6EAD7',fontSize:10,fontWeight:'800',marginTop:7},
 arrow:{color:c.aqua,fontSize:25}
});
