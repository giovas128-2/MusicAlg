import React from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {router} from 'expo-router';
import {MusicScreen} from './ui';
import {PageTitle} from './design';
import {colors as c} from './theme';

// La prueba local con los MP3 de la laptop se activa solo en Expo Web.
export default function LocalDemo(){
  return <MusicScreen innerMaxWidth={750}>
    <PageTitle eyebrow="PRUEBA PRIVADA" title="Reproductor local"
      subtitle="Esta función está disponible únicamente en el navegador de tu laptop."/>
    <View style={styles.panel}>
      <Text style={styles.title}>♫ Solo demostración en computadora</Text>
      <Text style={styles.info}>Abre MusicAlg desde tu laptop con la tecla w de Expo y entra a Explorar → Probar mis MP3 locales. Tus archivos no se suben al servidor.</Text>
      <TouchableOpacity onPress={()=>router.back()} style={styles.button}>
        <Text style={styles.buttonText}>Volver</Text>
      </TouchableOpacity>
    </View>
  </MusicScreen>;
}
const styles=StyleSheet.create({
  panel:{backgroundColor:'#102625',borderWidth:1,borderColor:'#2d7467',borderRadius:18,padding:24},
  title:{color:c.ink,fontSize:17,fontWeight:'900',marginBottom:12},
  info:{color:c.muted,fontSize:14,lineHeight:22},
  button:{backgroundColor:c.aqua,padding:14,borderRadius:12,marginTop:22,alignSelf:'flex-start'},
  buttonText:{color:'#012a24',fontWeight:'900'}
});

