import React from 'react';
import {View,Text,StyleSheet} from 'react-native';
import {colors as c} from './theme';
export default function LocalAudioSetup(){
 return <View style={styles.panel}>
  <Text style={styles.title}>♫ Música local en laptop</Text>
  <Text style={styles.description}>Para usar los MP3 de tu carpeta demo-audio, abre MusicAlg desde el navegador de la laptop. Esta prueba no está disponible en Android.</Text>
 </View>;
}
const styles=StyleSheet.create({
 panel:{backgroundColor:'#102A29',borderWidth:1,borderColor:'#327D6B',borderRadius:16,padding:16,marginBottom:17},
 title:{color:c.aqua,fontSize:14,fontWeight:'900'},description:{fontSize:14,color:c.muted,marginTop:8,lineHeight:20}
});

