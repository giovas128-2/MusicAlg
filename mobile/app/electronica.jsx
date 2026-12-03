import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity,ActivityIndicator,StyleSheet} from 'react-native';
import {router} from 'expo-router';
import {request} from '../src/api';
import {MusicScreen} from '../src/ui';
import {Cover,PageTitle,EmptyPanel,ErrorText,Hoverable,ink} from '../src/design';
import Icon from '../src/icons';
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
   <Hoverable onPress={()=>router.back()} hoverStyle={{opacity:.7}} style={styles.back}>
     <Icon name="left" size={18} color={c.aqua}/><Text style={styles.backText}>Volver</Text>
   </Hoverable>
   <PageTitle eyebrow="SELECCIÓN MUSICAL" title="Clásicos de electrónica"
     subtitle="Fichas informativas de artistas y canciones conocidas. El audio no está incluido: solo reproducimos música cuando tenemos autorización."/>
   <View style={styles.info}><Icon name="wave" size={26} color={c.aqua}/><Text style={styles.infoText}>
     Referencias para organizar el catálogo de MusicAlg. Las portadas originales y las grabaciones necesitan permiso de uso.
   </Text></View>
   <ErrorText message={error}/>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:22}}/>}
   <View style={styles.grid}>
     {entries.map((song,i)=><Hoverable key={song.clave} accessibilityLabel={`Abrir ficha de ${song.nombre}`}
        onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:song.clave}})}
        hoverStyle={{backgroundColor:'#292E35',borderColor:'#48535B',transform:[{translateY:-4}]}}
        style={styles.card}>
        <Cover size="100%" uri={song.estadoPortada==='autorizada'?song.portadaUrl:song.artistaId?.fotoUrl}
          style={styles.cover} index={i}/>
        <Text numberOfLines={2} style={styles.songTitle}>{song.nombre}</Text>
        <Text numberOfLines={2} style={styles.artist}>{song.artistaNombre}</Text>
        <View style={styles.badge}><Text style={styles.badgeText}>Ficha informativa · sin audio</Text></View>
       </Hoverable>)}
   </View>
   {!loading&&!entries.length&&!error&&<EmptyPanel title="El catálogo de electrónica está listo para cargar"
     description="Ejecuta la carga inicial de referencias desde el backend. No se descargan canciones ni imágenes de terceros."/>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:6,paddingVertical:10,marginBottom:12},backText:{fontSize:14,fontWeight:'850',color:c.aqua},
 info:{backgroundColor:'rgba(42,242,208,.07)',borderWidth:1,borderColor:'rgba(42,242,208,.28)',borderRadius:18,padding:17,flexDirection:'row',gap:13,alignItems:'center',marginBottom:24},
 infoIcon:{fontSize:26,color:c.aqua},infoText:{flex:1,fontSize:14,color:ink.muted,lineHeight:19},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:15},
 card:{width:'46%',flexGrow:1,maxWidth:240,borderRadius:18,padding:12,backgroundColor:'rgba(29,33,38,.8)',borderColor:'rgba(42,242,208,.1)',borderWidth:1},
 cover:{height:undefined,aspectRatio:1},
 songTitle:{color:c.ink,fontSize:14,fontWeight:'900',marginTop:11},
 artist:{color:ink.muted,fontSize:14,marginTop:5},
 badge:{backgroundColor:'rgba(255,255,255,.06)',paddingHorizontal:9,paddingVertical:7,borderRadius:10,marginTop:10,alignSelf:'flex-start'},
 badgeText:{color:'#AEDBD0',fontSize:12,fontWeight:'800'}
});

