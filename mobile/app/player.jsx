import React,{useState} from 'react';
import {View,Text,TouchableOpacity,Image,StyleSheet,Alert} from 'react-native';
import {useMusicPlayer} from '../src/player';
import {request} from '../src/api';
import {useSession} from '../src/session';
import {MusicScreen,Panel,ActionButton,Empty} from '../src/ui';
import {colors as c} from '../src/theme';
const asTime=n=>`${Math.floor((n||0)/60)}:${String(Math.floor((n||0)%60)).padStart(2,'0')}`;
export default function Player(){
 const {song,status,toggle,seek}=useMusicPlayer();const {token}=useSession();const [favorite,setFavorite]=useState(false);
 if(!song)return <MusicScreen><Empty>Selecciona una canción para escucharla.</Empty></MusicScreen>;
 async function mark(){try{await request(`/me/favorites/${song._id}`,{token,method:favorite?'DELETE':'PUT'});setFavorite(!favorite);}catch(e){Alert.alert('MusicAlg',e.message)}}
 const length=status?.duration||song.duracion||1,progress=Math.min(1,(status?.currentTime||0)/length);
 return <MusicScreen innerMaxWidth={580} contentContainerStyle={{paddingTop:27}}>
  <Text style={styles.kicker}>♫  REPRODUCIENDO AHORA</Text>
  <View style={styles.art}>{song.portadaUrl?<Image source={{uri:song.portadaUrl}} style={styles.cover}/>:<Text style={styles.note}>♫</Text>}</View>
  <Text style={styles.title}>{song.nombre}</Text><Text style={styles.artist}>{song.artistaNombre}</Text>
  <Panel style={styles.controlsPanel}><TouchableOpacity accessibilityLabel="Cambiar posición de reproducción" onPress={()=>seek(Math.max(0,length*.5))} style={styles.progress}><View style={[styles.fill,{width:`${progress*100}%`}]}/></TouchableOpacity><View style={styles.times}><Text style={styles.time}>{asTime(status?.currentTime)}</Text><Text style={styles.time}>{asTime(length)}</Text></View>
   <View style={styles.controls}><TouchableOpacity accessibilityLabel="Reiniciar canción" style={styles.secondaryButton} onPress={()=>seek(0)}><Text style={styles.controlIcon}>↺</Text></TouchableOpacity><TouchableOpacity accessibilityLabel={status?.playing?'Pausar':'Reproducir'} style={styles.play} onPress={toggle}><Text style={styles.playText}>{status?.playing?'Ⅱ':'▶'}</Text></TouchableOpacity><TouchableOpacity accessibilityLabel="Agregar o quitar de favoritos" style={styles.secondaryButton} onPress={mark}><Text style={styles.controlIcon}>{favorite?'♥':'♡'}</Text></TouchableOpacity></View>
  </Panel><Text style={styles.caption}>MusicAlg · Reproducción de música autorizada</Text>
 </MusicScreen>;
}
const styles=StyleSheet.create({kicker:{color:c.aqua,fontWeight:'900',letterSpacing:1.2,fontSize:12,textAlign:'center',marginBottom:22},art:{alignSelf:'center',width:'92%',maxWidth:470,aspectRatio:1,borderRadius:26,backgroundColor:'#12423F',borderWidth:1,borderColor:c.border,justifyContent:'center',alignItems:'center',overflow:'hidden'},cover:{width:'100%',height:'100%'},note:{fontSize:110,color:c.aqua},title:{fontSize:26,fontWeight:'900',color:c.ink,marginTop:29,textAlign:'center'},artist:{fontSize:16,color:c.muted,marginTop:7,textAlign:'center',marginBottom:22},controlsPanel:{padding:22},progress:{height:9,backgroundColor:'#1C4D48',width:'100%',borderRadius:10,overflow:'hidden'},fill:{backgroundColor:c.aqua,height:9},times:{flexDirection:'row',justifyContent:'space-between',width:'100%',marginTop:8},time:{color:c.muted,fontSize:12},controls:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:25,marginTop:22},play:{backgroundColor:c.aqua,width:67,height:67,borderRadius:40,alignItems:'center',justifyContent:'center'},playText:{color:'#002A25',fontSize:27,fontWeight:'900'},secondaryButton:{width:53,height:53,alignItems:'center',justifyContent:'center',backgroundColor:'#12423F',borderWidth:1,borderColor:c.border,borderRadius:27},controlIcon:{color:c.aqua,fontSize:30},caption:{color:c.muted,fontSize:12,marginTop:13,textAlign:'center'}});
