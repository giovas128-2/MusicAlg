import React,{useEffect,useState} from 'react';
import {View,Text,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {MusicScreen} from '../../src/ui';
import {Cover,ArtistLogo,Hero,Section,SongLine,EmptyPanel,ErrorText,Hoverable,GradientButton,OutlineButton,Badge,ink} from '../../src/design';
import {colors as c} from '../../src/theme';
import {useLocalAudio} from '../../src/local-audio';
import ReferencePlay from '../../src/reference-play';
import Icon from '../../src/icons';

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
   try{await playSong(songs[0],songs);}
   catch(e){setError(e.message)}
 }
 const wide=width>=750;
 const releaseType=typeName[album?.tipo]||'Álbum';
 const total=songs.length+references.length;
 return <MusicScreen innerMaxWidth={1080}>
   <Hoverable onPress={()=>router.back()} hoverStyle={{opacity:.7}} style={styles.back}>
     <Icon name="left" size={18} color={c.aqua}/><Text style={styles.backText}>Volver</Text>
   </Hoverable>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginTop:30}}/>}
   <ErrorText message={error}/>
   {!!album&&<>
     <Hero wide={wide} tint={3} eyebrow={`${releaseType} · ${album.origen==='referencia'?'Catálogo informativo':'MusicAlg'}`} title={album.nombre}
       cover={<Cover uri={album.portadaUrl} size={wide?236:200} style={{borderRadius:18}}/>}
       meta={`${album.anio||''}${album.anio?' · ':''}${releaseType} · ${total} ${total===1?'canción':'canciones'} del catálogo`}>
       <Hoverable disabled={!album.artistaId?._id} hoverStyle={{opacity:.8}} style={styles.artistIdentity}
         accessibilityLabel={'Abrir perfil del artista '+(album.artistaId?.nombreArtistico||'')}
         onPress={()=>album.artistaId?._id&&router.push({pathname:'/artist/[id]',params:{id:album.artistaId._id}})}>
         {!!album.artistaId?.logoUrl&&<ArtistLogo uri={album.artistaId.logoUrl} size={54}/>}
         <View style={{flex:1,minWidth:0}}>
           <Text style={styles.artist}>{album.artistaId?.nombreArtistico||'Artista'}</Text>
           <Text style={styles.artistLink}>Ver su perfil y discografía ›</Text>
         </View>
       </Hoverable>
       {!!album.portadaConceptual&&<Text style={styles.coverNote}>✦ Portada conceptual de MusicAlg · No es la carátula oficial</Text>}
       {!!album.descripcion&&album.origen!=='referencia'&&<Text style={styles.description}>{album.descripcion}</Text>}
       <View style={styles.actions}>
         {!!localTracks.length&&<GradientButton icon="play" onPress={()=>local.playTrack(localTracks[0],references)}>Reproducir · MP3 locales</GradientButton>}
         {!!songs.length&&<GradientButton icon="play" onPress={play}>Reproducir {releaseType.toLowerCase()}</GradientButton>}
         {!songs.length&&!localTracks.length&&<Badge tone="muted">Sin audio publicado</Badge>}
       </View>
     </Hero>
     {!songs.length&&!localTracks.length&&!!references.length&&<View style={styles.noAudio}>
       <Icon name="info" size={18} color="#A5E3C4"/><Text style={styles.noAudioText}>Selecciona la carpeta demo-audio en Explorar para escuchar estos temas en tu laptop.</Text>
     </View>}
     {!!references.length&&<Section title="Canciones de este lanzamiento"
       subtitle="Escucha los MP3 de tu laptop con el botón de reproducir. Las grabaciones comerciales no se publican.">
       {references.map((item,i)=><View key={item.clave} style={styles.referenceEntry}>
         <Hoverable accessibilityLabel={`Abrir información sobre ${item.nombre}`}
          hoverStyle={{backgroundColor:'rgba(42,242,208,.07)'}}
          onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:item.clave}})}
          style={styles.referenceRow}>
          <Text style={styles.rowIndex}>{String(i+1).padStart(2,'0')}</Text>
          <Cover uri={album.portadaUrl} size={52} index={i}/>
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.trackTitle} numberOfLines={1}>{item.nombre}</Text>
            <Text style={styles.trackArtist} numberOfLines={1}>{item.artistaNombre}</Text>
            <Text style={styles.noAudioLabel}>{local.hasFile(item.clave)?'♫  MP3 local disponible':'Ficha informativa · Sin archivo conectado'}</Text>
          </View>
          <Icon name="right" size={20} color={c.aqua}/>
       </Hoverable>
       <ReferencePlay track={item} queue={references} compact/>
       </View>)}
     </Section>}
     {!!songs.length&&<Section title="Canciones disponibles para escuchar">
       {songs.map((song,i)=><SongLine key={song._id} song={song} queue={songs} index={i} numbered onError={setError}/>)}
     </Section>}
     {!references.length&&!songs.length&&<EmptyPanel title="Este lanzamiento aún no tiene canciones"
       description="Cuando se agreguen canciones a este álbum, aparecerán aquí."/>}
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:6,paddingVertical:11,marginBottom:12},backText:{color:c.aqua,fontWeight:'850',fontSize:14},
 artistIdentity:{flexDirection:'row',alignItems:'center',gap:12,marginTop:14,alignSelf:'flex-start'},
 artist:{color:c.aqua,fontWeight:'900',fontSize:17},
 artistLink:{color:'#A7D6CB',fontWeight:'800',fontSize:12,marginTop:5},
 coverNote:{fontSize:12,color:'#A6D9CD',marginTop:12,lineHeight:17},
 description:{color:'#BBD6D0',lineHeight:21,fontSize:14,marginTop:12,maxWidth:600},
 actions:{flexDirection:'row',gap:12,flexWrap:'wrap',alignItems:'center',marginTop:20},
 noAudio:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:14,borderWidth:1,borderColor:'rgba(165,227,196,.35)',backgroundColor:'rgba(28,54,47,.7)',padding:14,marginBottom:26},
 noAudioText:{color:'#A5E3C4',fontWeight:'800',fontSize:14,flex:1,lineHeight:18},
 referenceEntry:{flexDirection:'row',alignItems:'center',gap:11,borderBottomWidth:1,borderBottomColor:'rgba(42,242,208,.1)'},
 referenceRow:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:13,paddingVertical:10,paddingHorizontal:6,borderRadius:12},
 rowIndex:{width:23,fontSize:14,color:ink.muted,textAlign:'center',fontWeight:'800'},
 trackTitle:{color:c.ink,fontSize:14,fontWeight:'900'},trackArtist:{color:ink.muted,fontSize:14,marginTop:4},
 noAudioLabel:{color:'#A6EAD7',fontSize:12,fontWeight:'800',marginTop:7}
});

