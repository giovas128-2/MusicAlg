import React from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {router,Redirect} from 'expo-router';
import {useSession} from '../src/session';
import {MusicScreen} from '../src/ui';
import {PageTitle,Section,ink} from '../src/design';
import {colors as c} from '../src/theme';
const panels=[
  {icon:'♫',title:'Reproducción',value:'Streaming desde MusicAlg',detail:'Las canciones publicadas se reproducen mediante enlaces temporales seguros.'},
  {icon:'♧',title:'Privacidad',value:'Sesión privada',detail:'Tu biblioteca y tus favoritos pertenecen a tu cuenta.'},
  {icon:'⌁',title:'Modo sin conexión',value:'En preparación',detail:'Aún no se pueden descargar canciones para escucharlas sin Internet.'},
  {icon:'▤',title:'Calidad de audio',value:'Original disponible',detail:'La calidad depende del audio publicado por cada creador.'}
];
export default function Settings(){
 const {token,ready}=useSession();
 if(ready&&!token)return <Redirect href="/login"/>;
 return <MusicScreen innerMaxWidth={850}>
   <PageTitle eyebrow="PERSONALIZA TU EXPERIENCIA" title="Preferencias" subtitle="Configuración e información de MusicAlg."/>
   <Section title="Tu experiencia de escucha">
     {panels.map(item=><View key={item.title} style={styles.panel}>
       <View style={styles.icon}><Text style={{fontSize:23,color:c.aqua}}>{item.icon}</Text></View>
       <View style={{flex:1,minWidth:0}}><Text style={styles.title}>{item.title}</Text>
         <Text style={styles.value}>{item.value}</Text><Text style={styles.detail}>{item.detail}</Text></View>
     </View>)}
   </Section>
   <TouchableOpacity onPress={()=>router.push('/(tabs)/profile')} style={styles.back}><Text style={styles.backText}>‹  Volver a mi perfil</Text></TouchableOpacity>
 </MusicScreen>;
}
const styles=StyleSheet.create({
 panel:{borderRadius:17,padding:19,borderColor:ink.border,borderWidth:1,backgroundColor:ink.panel,flexDirection:'row',gap:14,marginBottom:11},
 icon:{width:44,height:44,borderRadius:13,backgroundColor:'#16483F',alignItems:'center',justifyContent:'center'},
 title:{fontSize:16,fontWeight:'900',color:c.ink},value:{fontSize:12,color:c.aqua,fontWeight:'800',marginTop:6},
 detail:{fontSize:12,color:ink.muted,lineHeight:20,marginTop:7},back:{padding:16,alignItems:'center'},
 backText:{color:c.aqua,fontWeight:'900'}
});
