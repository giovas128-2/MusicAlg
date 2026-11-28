import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity,ActivityIndicator,StyleSheet} from 'react-native';
import {router} from 'expo-router';
import {request} from '../src/api';
import {MusicScreen} from '../src/ui';
import {Cover,PageTitle,EmptyPanel,ErrorText,ink} from '../src/design';
import {colors as c} from '../src/theme';

// Estas fichas NO son pistas reproducibles: no contienen audio ni portadas sin permiso.
export default function Electronica(){
 const [entries,setEntries]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{
   let active=true;
   request('/referencias/electronica').then(x=>{if(active)setEntries(Array.isArray(x)?x:[])})
    .catch(e=>{if(active)setError(e.message)})
    .finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};
 },[]);
 return <MusicScreen innerMaxWidth={1070}>
   <TouchableOpacity onPress={()=>router.back()} accessibilityRole="button" style={styles.back}>
     <Text style={styles.backText}>‹  Volver a explorar</Text>
   </TouchableOpacity>
   <PageTitle eyebrow="SELECCIÓN MUSICAL" title="Clásicos de electrónica"
     subtitle="Fichas informativas de artistas y canciones conocidas. El audio no está incluido: solo reproducimos música cuando tenemos autorización."/>
   <View style={styles.info}><Text style={styles.infoIcon}>♫</Text><Text style={styles.infoText}>
     Referencias para organizar el catálogo de MusicAlg. Las portadas originales y las grabaciones necesitan permiso de uso.
   </Text></View>
   <ErrorText message={error}/>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:22}}/>}
   <View style={styles.grid}>
     {entries.map((song,i)=><TouchableOpacity accessibilityRole="button" key={song.clave}
        onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:song.clave}})}
        style={styles.card}>
        <Cover size="100%" uri={song.estadoPortada==='autorizada'?song.portadaUrl:song.artistaId?.fotoUrl}
          style={styles.cover} index={i}/>
        <Text numberOfLines={2} style={styles.songTitle}>{song.nombre}</Text>
        <Text numberOfLines={2} style={styles.artist}>{song.artistaNombre}</Text>
        <View style={styles.badge}><Text style={styles.badgeText}>Ficha informativa · sin audio</Text></View>
       </TouchableOpacity>)}
   </View>
   {!loading&&!entries.length&&!error&&<EmptyPanel title="El catálogo de electrónica está listo para cargar"
     description="Ejecuta la carga inicial de referencias desde el backend. No se descargan canciones ni imágenes de terceros."/>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{alignSelf:'flex-start',paddingVertical:10,marginBottom:14},backText:{fontSize:13,fontWeight:'850',color:c.aqua},
 info:{backgroundColor:'#12322D',borderWidth:1,borderColor:'#296957',borderRadius:15,padding:17,flexDirection:'row',gap:13,alignItems:'center',marginBottom:24},
 infoIcon:{fontSize:26,color:c.aqua},infoText:{flex:1,fontSize:12,color:ink.muted,lineHeight:19},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:15},
 card:{width:'46%',flexGrow:1,maxWidth:240,borderRadius:17,padding:12,backgroundColor:ink.panel,borderColor:ink.border,borderWidth:1},
 cover:{height:undefined,aspectRatio:1},
 songTitle:{color:c.ink,fontSize:14,fontWeight:'900',marginTop:11},
 artist:{color:ink.muted,fontSize:12,marginTop:5},
 badge:{backgroundColor:'#243735',paddingHorizontal:9,paddingVertical:7,borderRadius:8,marginTop:10},
 badgeText:{color:'#AEDBD0',fontSize:10,fontWeight:'800'}
});
