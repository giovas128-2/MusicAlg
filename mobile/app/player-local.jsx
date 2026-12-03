import React,{useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet,useWindowDimensions,Platform} from 'react-native';
import {router,Redirect} from 'expo-router';
import {useSession} from '../src/session';
import {useLocalAudio} from '../src/local-audio';
import {MusicScreen} from '../src/ui';
import {Cover,EmptyPanel,Section,Hoverable,IconButton,PlayFab,Equalizer,duration,ink} from '../src/design';
import Slider from '../src/slider';
import Icon from '../src/icons';
import {colors as c} from '../src/theme';

function Touch({children,onPress,selected=false}){
 return <Hoverable onPress={onPress} hoverStyle={{borderColor:c.aqua,backgroundColor:'rgba(42,242,208,.1)'}}
   style={[styles.touch,selected&&styles.touchSelected]}>
   <Text style={styles.touchText}>{children}</Text>
 </Hoverable>;
}
export default function LocalPlayerPage(){
 const {token,ready,user}=useSession(),player=useLocalAudio();
 const {width}=useWindowDimensions(),[barWidth,setBarWidth]=useState(1);
 if(ready&&!token)return <Redirect href="/login"/>;
 const song=player.active;
 if(!song)return <MusicScreen innerMaxWidth={720}>
   <EmptyPanel title="No hay un MP3 local reproduciéndose"
     description="Conecta la carpeta demo-audio en Explorar y pulsa ▶ junto a una canción de Electrónica."
     button="Ir a Explorar" onPress={()=>router.push('/(tabs)/search')}/>
 </MusicScreen>;
 const length=Math.max(1,player.status.duration||1),time=player.status.currentTime||0;
 const progress=Math.max(0,Math.min(100,time/length*100));
 const items=player.queue.map(key=>player.catalog.find(x=>x.clave===key)).filter(Boolean);
 const wide=width>=860;
 function onSeek(event){
   const x=event?.nativeEvent?.locationX;
   if(Number.isFinite(x))player.seek(length*Math.max(0,Math.min(1,x/Math.max(1,barWidth))));
 }
 return <MusicScreen innerMaxWidth={1080}>
   <Hoverable onPress={()=>router.back()} hoverStyle={{opacity:.7}} style={styles.back}>
     <Icon name="down" size={18} color={c.aqua}/><Text style={styles.backText}>Volver a MusicAlg</Text>
   </Hoverable>
   <View style={{flexDirection:'row',alignItems:'center',gap:9,marginBottom:14}}>{player.status.playing?<Equalizer size={13}/>:<Icon name="music" size={13} color={c.aqua}/>}
     <Text style={styles.eyebrow}>REPRODUCIENDO EN TU LAPTOP · DEMO LOCAL</Text></View>
   <View style={[styles.hero,wide&&styles.heroWide]}>
     <View style={[styles.art,{width:wide?390:'100%',maxWidth:390}]}>
       <Cover uri={song.albumId?.portadaUrl||song.artistaId?.fotoUrl} size="100%"
         style={{height:undefined,aspectRatio:1,borderRadius:22}}/>
     </View>
     <View style={styles.content}>
       <Text style={styles.heading}>{song.nombre}</Text>
       <Text style={styles.artist}>{song.artistaNombre}</Text>
       <Text style={styles.album}>{song.albumId?.nombre||song.album||'Electrónica'}</Text>
       <View style={styles.tag}><Text style={styles.tagText}>Archivo MP3 local · No publicado</Text></View>
       <Slider value={time} max={length} height={7} label="Cambiar posición de reproducción" onChange={x=>player.seek(x*length)}/>
       <View style={styles.timeRow}><Text style={styles.time}>{duration(time)}</Text><Text style={styles.time}>{duration(length)}</Text></View>
       <View style={styles.controls}>
         <IconButton name="shuffle" size={46} iconSize={20} active={player.shuffle} onPress={()=>player.setShuffle(!player.shuffle)} label="Aleatorio"/>
         <IconButton name="prev" size={54} iconSize={26} onPress={player.previous} label="Anterior"/>
         <PlayFab size={76} playing={player.status.playing} onPress={player.toggle}/>
         <IconButton name="next" size={54} iconSize={26} onPress={player.next} label="Siguiente"/>
         <IconButton name="repeat" size={46} iconSize={20} active={player.loop} onPress={()=>player.setLoop(!player.loop)} label="Repetir"/>
       </View>
       <Text style={styles.info}>La reproducción continúa mientras exploras MusicAlg. Los MP3 se quedan en tu computadora y no forman parte de las canciones publicadas.</Text>
       {!!player.error&&<Text style={styles.error}>{player.error}</Text>}
       <View style={styles.links}>
         {!!song.artistaId?._id&&<Touch onPress={()=>router.push({pathname:'/artist/[id]',params:{id:song.artistaId._id}})}>Ver artista</Touch>}
         {!!song.albumId?._id&&<Touch onPress={()=>router.push({pathname:'/album/[id]',params:{id:song.albumId._id}})}>Ver álbum</Touch>}
         <Touch onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:song.clave}})}>Ficha y QR</Touch>
       </View>
     </View>
   </View>
   <Section title="A continuación" subtitle={`${items.length} canciones conectadas a esta cola local`}>
     {items.map((item,i)=><Hoverable key={item.clave}
       onPress={()=>player.playTrack(item,items)}
       hoverStyle={{backgroundColor:'rgba(42,242,208,.07)'}}
       style={[styles.queueRow,item.clave===song.clave&&styles.current]}>
       <Text style={styles.index}>{i+1}</Text>
       <Cover size={49} uri={item.albumId?.portadaUrl||item.artistaId?.fotoUrl}/>
       <View style={{flex:1,minWidth:0}}>
         <Text numberOfLines={1} style={[styles.queueTitle,item.clave===song.clave&&{color:c.aqua}]}>{item.nombre}</Text>
         <Text numberOfLines={1} style={styles.queueArtist}>{item.artistaNombre}</Text>
       </View>
       {item.clave===song.clave&&player.status.playing?<Equalizer size={16}/>:<Icon name="play" size={16} color={c.aqua}/>}
     </Hoverable>)}
   </Section>
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{paddingVertical:10,marginBottom:17,alignSelf:'flex-start'},backText:{color:c.aqua,fontSize:14,fontWeight:'900'},
 eyebrow:{color:c.aqua,letterSpacing:1.7,fontWeight:'900',fontSize:12,marginBottom:22},
 hero:{gap:24,marginBottom:38},heroWide:{flexDirection:'row',gap:40,alignItems:'center'},
 art:{alignSelf:'center',borderWidth:1,borderColor:'#2F6B61',borderRadius:23,overflow:'hidden'},
 content:{flex:1,minWidth:0,justifyContent:'center'},heading:{color:c.ink,fontSize:32,fontWeight:'900'},
 artist:{fontSize:17,color:'#B7D5CE',marginTop:8},album:{fontSize:14,color:ink.muted,marginTop:7},
 tag:{borderRadius:15,backgroundColor:'#174D40',alignSelf:'flex-start',padding:9,marginTop:19},
 tagText:{color:'#8BFFE1',fontSize:12,fontWeight:'900'},
 track:{height:10,borderRadius:10,backgroundColor:'#33514B',marginTop:27,overflow:'hidden'},
 progress:{height:10,borderRadius:10,backgroundColor:c.aqua},
 timeRow:{flexDirection:'row',justifyContent:'space-between',marginTop:10},
 time:{fontSize:12,color:'#A6C8BD'},
 controls:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:12,marginTop:22,flexWrap:'wrap'},
 touch:{paddingVertical:11,paddingHorizontal:12,backgroundColor:'#22332E',borderRadius:22,borderWidth:1,borderColor:'#33675A'},
 touchSelected:{borderColor:c.aqua,backgroundColor:'#1D6955'},touchMain:{backgroundColor:c.aqua,borderColor:c.aqua,paddingHorizontal:22},
 touchText:{color:c.aqua,fontWeight:'900',fontSize:16},
 info:{color:ink.muted,fontSize:14,lineHeight:19,marginTop:26},
 error:{color:'#FFC5C8',fontSize:14,marginTop:11},
 links:{flexDirection:'row',gap:8,flexWrap:'wrap',marginTop:18},
 queueRow:{flexDirection:'row',alignItems:'center',gap:13,borderBottomWidth:1,borderColor:'#244541',paddingVertical:11},
 current:{backgroundColor:'#13372E',paddingHorizontal:9,borderRadius:12},
 index:{width:19,textAlign:'center',color:'#A8AFBA',fontSize:12},
 queueTitle:{color:c.ink,fontSize:14,fontWeight:'900'},
 queueArtist:{color:'#ACBFB8',fontSize:14,marginTop:5}
});

