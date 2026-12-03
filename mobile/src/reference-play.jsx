import React from 'react';
import {Text,TouchableOpacity,Platform,StyleSheet} from 'react-native';
import {router} from 'expo-router';
import {useLocalAudio} from './local-audio';
import {colors as c} from './theme';

export default function ReferencePlay({track,queue,compact=false,showMissing=false}){
  const local=useLocalAudio(),canPlay=Platform.OS==='web'&&!!track?.clave&&local.hasFile(track.clave);
  if(!canPlay&&!showMissing)return null;
  const handle=()=>{
    if(canPlay)local.playTrack(track,queue);
    else if(Platform.OS==='web')router.push('/(tabs)/search');
  };
  return <TouchableOpacity accessibilityRole="button" onPress={handle}
    disabled={Platform.OS!=='web'} accessibilityLabel={canPlay?'Reproducir '+track?.nombre:'Conectar audio local'}
    style={[styles.base,compact&&styles.compact,!canPlay&&styles.inactive]}>
    <Text style={[styles.label,!canPlay&&{color:'#B4CEC7'}]}>
      {canPlay?'▶':compact?'♫':'Conectar MP3'}
    </Text>
  </TouchableOpacity>;
}
const styles=StyleSheet.create({
 base:{paddingHorizontal:14,paddingVertical:11,borderRadius:22,backgroundColor:c.aqua,
   minHeight:40,alignItems:'center',justifyContent:'center'},
 compact:{width:42,height:42,padding:0,borderRadius:25},
 inactive:{borderWidth:1,borderColor:'#355A53',backgroundColor:'#18302C'},
 label:{fontSize:14,fontWeight:'900',color:'#00382C'}
});

