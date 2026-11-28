import React from 'react';
import {View,Text,TouchableOpacity,StyleSheet,useWindowDimensions} from 'react-native';
import {router,usePathname} from 'expo-router';
import {useLocalAudio} from './local-audio';
import {Cover,duration} from './design';
import {colors as c} from './theme';

export default function LocalAudioDock(){
 const player=useLocalAudio(),path=usePathname(),{width}=useWindowDimensions();
 if(!player.active||path==='/player-local')return null;
 const song=player.active;
 const length=Math.max(1,player.status.duration||1),time=player.status.currentTime||0;
 return <View style={[styles.root,{left:width>=1000?260:12,right:width>=1000?26:12}]}>
   <TouchableOpacity onPress={()=>router.push('/player-local')} accessibilityRole="button"
      style={styles.info}>
     <Cover uri={song.albumId?.portadaUrl||song.artistaId?.fotoUrl} size={50}/>
     <View style={{flex:1,minWidth:0}}>
       <Text style={styles.title} numberOfLines={1}>{song.nombre}</Text>
       <Text style={styles.artist} numberOfLines={1}>{song.artistaNombre} · Audio local</Text>
     </View>
   </TouchableOpacity>
   {width>=690&&<Text style={styles.time}>{duration(time)} / {duration(length)}</Text>}
   <TouchableOpacity onPress={player.previous} accessibilityLabel="Anterior" style={styles.skip}><Text style={styles.skipLabel}>Ⅰ◀</Text></TouchableOpacity>
   <TouchableOpacity onPress={player.toggle} accessibilityLabel={player.status.playing?'Pausar':'Reproducir'} style={styles.play}>
     <Text style={styles.playText}>{player.status.playing?'Ⅱ':'▶'}</Text>
   </TouchableOpacity>
   <TouchableOpacity onPress={player.next} accessibilityLabel="Siguiente" style={styles.skip}><Text style={styles.skipLabel}>▶Ⅰ</Text></TouchableOpacity>
   {width>=760&&<TouchableOpacity onPress={()=>router.push('/player-local')} accessibilityLabel="Abrir reproductor completo" style={styles.skip}>
      <Text style={styles.skipLabel}>⤢</Text>
   </TouchableOpacity>}
   <View style={[styles.progress,{width:`${Math.max(0,Math.min(100,time/length*100))}%`}]}/>
 </View>;
}
const styles=StyleSheet.create({
 root:{position:'absolute',bottom:14,zIndex:500,backgroundColor:'#09221F',borderWidth:1,
   borderColor:'#2DD8B1',borderRadius:18,minHeight:77,paddingHorizontal:13,paddingVertical:10,
   flexDirection:'row',alignItems:'center',gap:11,
   boxShadow:'0 12px 35px rgba(0,0,0,.60)'},
 info:{flex:1,flexDirection:'row',alignItems:'center',gap:11,minWidth:0},
 title:{fontSize:13,fontWeight:'900',color:c.ink},
 artist:{fontSize:10,color:'#ACC9C0',marginTop:5},
 time:{fontSize:10,color:'#B2DED1'},
 skip:{padding:8},skipLabel:{color:c.ink,fontSize:15,fontWeight:'900'},
 play:{backgroundColor:c.aqua,width:42,height:42,borderRadius:22,alignItems:'center',justifyContent:'center'},
 playText:{color:'#003128',fontWeight:'900',fontSize:19},
 progress:{position:'absolute',left:0,bottom:0,height:3,backgroundColor:c.aqua,borderBottomLeftRadius:16}
});
