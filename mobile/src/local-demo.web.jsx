import React from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {router} from 'expo-router';
import {MusicScreen} from './ui';
import {Cover,PageTitle,Section,ink} from './design';
import LocalAudioSetup from './local-audio-setup';
import {useLocalAudio} from './local-audio';
import {colors as c} from './theme';

export default function LocalDemo(){
 const player=useLocalAudio();
 return <MusicScreen innerMaxWidth={1040}>
   <TouchableOpacity accessibilityRole="button" onPress={()=>router.back()} style={styles.back}>
     <Text style={styles.backText}>‹  Regresar a Explorar</Text>
   </TouchableOpacity>
   <PageTitle eyebrow="AUDIO PRIVADO DE LA LAPTOP" title="Tus 25 MP3 en MusicAlg"
     subtitle="Conecta la carpeta demo-audio una vez y escúchalos desde las listas normales de canciones, álbumes y artistas."/>
   <LocalAudioSetup/>
   <View style={styles.info}><Text style={styles.infoText}>
     Los archivos permanecen únicamente en tu navegador. Esta pantalla usa el mismo reproductor que el resto de MusicAlg: cambiar de sección no corta la música.
   </Text></View>
   <Section title={`Biblioteca local · ${player.count}/${player.catalog.length}`} subtitle="Selecciona una canción para reproducirla aquí o desde su artista y álbum.">
     {player.catalog.map((item,i)=><View key={item.clave} style={styles.row}>
       <TouchableOpacity style={styles.meta} accessibilityRole="button"
         onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:item.clave}})}>
         <Cover uri={item.albumId?.portadaUrl||item.artistaId?.fotoUrl} size={54} index={i}/>
         <View style={{flex:1,minWidth:0}}>
           <Text style={styles.name} numberOfLines={1}>{item.nombre}</Text>
           <Text style={styles.artist} numberOfLines={1}>{item.artistaNombre} · {item.albumId?.nombre||'Electrónica'}</Text>
           <Text style={styles.state}>{player.hasFile(item.clave)?'♫  MP3 listo':'Conecta la carpeta para escuchar'}</Text>
         </View>
       </TouchableOpacity>
       <TouchableOpacity accessibilityRole="button" disabled={!player.hasFile(item.clave)}
         onPress={()=>player.playTrack(item,player.catalog)}
         style={[styles.play,!player.hasFile(item.clave)&&styles.disabled]}>
         <Text style={styles.playText}>▶</Text>
       </TouchableOpacity>
     </View>)}
   </Section>
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{paddingVertical:10,marginBottom:15,alignSelf:'flex-start'},backText:{color:c.aqua,fontWeight:'900',fontSize:14},
 info:{padding:15,borderRadius:14,borderWidth:1,borderColor:'#235B52',backgroundColor:'#0D2828',marginBottom:26},
 infoText:{fontSize:14,color:ink.muted,lineHeight:19},
 row:{flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:1,borderBottomColor:ink.border,paddingVertical:12},
 meta:{flex:1,flexDirection:'row',alignItems:'center',gap:13,minWidth:0},
 name:{fontSize:14,fontWeight:'900',color:c.ink},
 artist:{fontSize:14,color:ink.muted,marginTop:5},
 state:{fontSize:12,fontWeight:'800',color:c.aqua,marginTop:6},
 play:{backgroundColor:c.aqua,width:43,height:43,borderRadius:23,alignItems:'center',justifyContent:'center'},
 disabled:{opacity:.35},playText:{color:'#003428',fontWeight:'900',fontSize:18}
});

