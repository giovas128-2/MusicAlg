import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {MusicScreen} from '../../src/ui';
import {Cover,PageTitle,Section,AlbumTile,SongLine,EmptyPanel,ErrorText,Grid,ink} from '../../src/design';
import {colors as c} from '../../src/theme';
export default function ArtistDetail(){
 const {id}=useLocalSearchParams(),{token,ready}=useSession();const {width}=useWindowDimensions();
 const [record,setRecord]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState('');
 useEffect(()=>{if(!token||typeof id!=='string')return;let active=true;setBusy(true);
   request(`/artists/${encodeURIComponent(id)}`,{token}).then(x=>{if(active)setRecord(x)}).catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setBusy(false)});
   return()=>{active=false;};},[id,token]);
 if(ready&&!token)return <Redirect href="/login"/>;
 const artist=record?.artist,albums=record?.albums||[],songs=record?.songs||[],references=record?.references||[];
 return <MusicScreen innerMaxWidth={1100}>
   <TouchableOpacity onPress={()=>router.back()} style={styles.back}><Text style={styles.backText}>‹  Volver a explorar</Text></TouchableOpacity>
   {busy&&<ActivityIndicator color={c.aqua} style={{marginTop:35}}/>}<ErrorText message={error}/>
   {!!artist&&<>
     <View style={[styles.hero,width>=760&&styles.heroWide]}>
       <Cover uri={artist.fotoUrl} shape="circle" size={width>=760?190:128}/>
       <View style={styles.heroInfo}><Text style={styles.eyebrow}>ARTISTA EN MUSICALG</Text><Text style={styles.name}>{artist.nombreArtistico}</Text>
         {!!artist.descripcion&&<Text style={styles.description}>{artist.descripcion}</Text>}
         <Text style={styles.count}>{songs.length} canciones con audio · {references.length} fichas informativas · {albums.length} álbumes</Text>
       </View>
     </View>
     <Section title="Canciones del artista">{songs.length?songs.map((s,i)=><SongLine key={s._id} song={s} index={i} queue={songs} onError={setError}/>):
       <EmptyPanel title="Aún no hay canciones publicadas" description="Las publicaciones de este artista aparecerán aquí."/>}</Section>
     {!!references.length&&<Section title="Canciones conocidas de este artista" subtitle="Fichas de referencia sin audio comercial">
       {references.map((item,i)=><TouchableOpacity key={item.clave} accessibilityRole="button"
         onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:item.clave}})}
         style={styles.referenceRow}>
         <Cover size={49} index={i} uri={artist.fotoUrl}/>
         <View style={{flex:1,minWidth:0}}>
           <Text style={styles.referenceName} numberOfLines={1}>{item.nombre}</Text>
           <Text style={styles.referenceSub}>Electrónica · Información, sin audio</Text>
         </View>
         <Text style={styles.referenceArrow}>›</Text>
       </TouchableOpacity>)}
     </Section>}
     {!!albums.length&&<Section title="Álbumes"><Grid>{albums.map((a,i)=><AlbumTile key={a._id} album={{...a,artistaId:artist}} index={i}
        onPress={()=>router.push({pathname:'/album/[id]',params:{id:a._id}})}/>)}</Grid></Section>}
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{marginBottom:18},backText:{color:c.aqua,fontSize:13,fontWeight:'800'},
 hero:{borderRadius:22,padding:24,backgroundColor:'#10282A',borderWidth:1,borderColor:'#28574E',marginBottom:29,alignItems:'center',gap:21},
 heroWide:{flexDirection:'row',alignItems:'center'},heroInfo:{flex:1,minWidth:0},eyebrow:{color:c.aqua,fontSize:11,letterSpacing:1.5,fontWeight:'900'},
 name:{fontSize:34,fontWeight:'900',letterSpacing:-.7,color:c.ink,marginTop:8},description:{color:ink.muted,fontSize:13,lineHeight:21,marginTop:12},
 count:{color:'#9AE8D7',fontWeight:'700',fontSize:12,marginTop:16},
 referenceRow:{flexDirection:'row',alignItems:'center',gap:13,paddingVertical:12,borderBottomWidth:1,borderBottomColor:ink.border},
 referenceName:{color:c.ink,fontWeight:'900',fontSize:14},
 referenceSub:{color:ink.muted,fontSize:11,marginTop:5},
 referenceArrow:{fontSize:25,color:c.aqua,paddingHorizontal:8}
});
