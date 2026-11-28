import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {MusicScreen} from '../../src/ui';
import {Cover,PageTitle,Section,SongLine,EmptyPanel,ErrorText,ink,duration} from '../../src/design';
import {colors as c} from '../../src/theme';
export default function AlbumDetail(){
 const {id}=useLocalSearchParams(),{token,ready}=useSession(),{playSong}=useMusicPlayer();const {width}=useWindowDimensions();
 const [record,setRecord]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{if(!token||typeof id!=='string')return;let active=true;
   request(`/albums/${encodeURIComponent(id)}`,{token}).then(x=>{if(active)setRecord(x)}).catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};},[id,token]);
 if(ready&&!token)return <Redirect href="/login"/>;
 const album=record?.album,songs=record?.songs||[];
 async function play(){if(!songs.length)return;try{await playSong(songs[0],songs);router.push('/player')}catch(e){setError(e.message)}}
 return <MusicScreen innerMaxWidth={1060}>
   <TouchableOpacity onPress={()=>router.back()} style={{marginBottom:18}}><Text style={styles.back}>‹  Volver</Text></TouchableOpacity>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginTop:30}}/>}<ErrorText message={error}/>
   {!!album&&<>
    <View style={[styles.hero,width>=740&&styles.wide]}>
      <Cover uri={album.portadaUrl} size={width>=740?205:190}/>
      <View style={{flex:1,minWidth:0,alignItems:width>=740?'flex-start':'center'}}>
        <Text style={styles.eyebrow}>ÁLBUM · MUSICALG</Text><Text style={styles.title}>{album.nombre}</Text>
        <TouchableOpacity disabled={!album.artistaId?._id} onPress={()=>album.artistaId?._id&&router.push({pathname:'/artist/[id]',params:{id:album.artistaId._id}})}>
          <Text style={styles.artist}>{album.artistaId?.nombreArtistico||'Artista'}</Text>
        </TouchableOpacity>
        <Text style={styles.meta}>{songs.length} canciones{album.fechaLanzamiento?' · '+new Date(album.fechaLanzamiento).getFullYear():''}</Text>
        {!!album.descripcion&&<Text style={styles.desc}>{album.descripcion}</Text>}
        <TouchableOpacity disabled={!songs.length} onPress={play} style={[styles.button,!songs.length&&{opacity:.45}]}><Text style={styles.buttonText}>▶  Reproducir álbum</Text></TouchableOpacity>
      </View>
    </View>
    <Section title="Lista de canciones">{songs.length?songs.map((song,i)=><SongLine song={song} key={song._id} index={i} queue={songs} onError={setError}/>):
      <EmptyPanel title="Sin canciones publicadas" description="Este álbum todavía no tiene canciones disponibles."/>}</Section>
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{color:c.aqua,fontWeight:'800',fontSize:13},hero:{backgroundColor:'#0E2728',borderWidth:1,borderColor:ink.border,padding:23,borderRadius:21,marginBottom:28,alignItems:'center',gap:24},
 wide:{flexDirection:'row',alignItems:'center'},eyebrow:{fontSize:10,letterSpacing:1.8,fontWeight:'900',color:c.aqua},
 title:{fontWeight:'900',fontSize:29,color:c.ink,marginTop:9,textAlign:'left'},artist:{color:c.aqua,fontSize:15,fontWeight:'850',marginTop:10},
 meta:{color:ink.muted,fontSize:12,marginTop:7},desc:{color:ink.muted,lineHeight:20,fontSize:12,marginTop:12},
 button:{paddingHorizontal:19,paddingVertical:14,backgroundColor:c.aqua,borderRadius:13,marginTop:21},buttonText:{color:'#002C27',fontWeight:'900'}
});
