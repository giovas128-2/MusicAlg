import React,{useState,useEffect} from 'react';
import {View,Text,StyleSheet,ActivityIndicator,Alert,useWindowDimensions} from 'react-native';
import {router} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {MusicScreen,Panel,ActionButton,SongRow,Heading,Empty} from '../../src/ui';
import {colors as c} from '../../src/theme';
export default function Home(){
 const {width}=useWindowDimensions();
 const {token,user}=useSession();const [songs,setSongs]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{let live=true;setLoading(true);request('/songs?limit=20',{token}).then(r=>{if(live)setSongs(r.songs||[]);}).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[token]);
 return <MusicScreen><View style={styles.top}><Text style={styles.brand}>♫ Music<Text style={{color:c.aqua}}>Alg</Text></Text><Text style={styles.welcome}>¡Hola, {user?.nombre||'melómano'}!</Text><Text style={styles.sub}>Bienvenido a tu espacio musical.</Text></View>
  <Panel style={[styles.hero,width>=850&&styles.heroWide]}><Text style={styles.kicker}>DESCUBRE TU SONIDO</Text><Text style={[styles.heroTitle,width>=850&&{maxWidth:700,fontSize:34,lineHeight:43}]}>La música que te acompaña.</Text><Text style={styles.heroSub}>Explora canciones, encuentra artistas y crea algo único.</Text><ActionButton style={{alignSelf:'flex-start',paddingHorizontal:19}} onPress={()=>router.push('/(tabs)/search')}>Explorar canciones  →</ActionButton></Panel>
  <Heading subtitle="Últimas canciones publicadas">Nuevos lanzamientos</Heading>
  {loading&&<ActivityIndicator color={c.aqua}/>}
  {!!error&&<Text style={styles.error}>{error}</Text>}
  {songs.map(s=><SongRow key={s._id} song={s} onPress={m=>Alert.alert('MusicAlg',m)}/>)}
  {!loading&&!songs.length&&<Empty icon="♫">Todavía no hay canciones publicadas. Los usuarios pueden subir música desde «Mis canciones» para su revisión.</Empty>}
 </MusicScreen>;
}
const styles=StyleSheet.create({top:{marginBottom:22},brand:{fontSize:18,fontWeight:'900',color:c.ink,marginBottom:21},welcome:{fontSize:27,fontWeight:'900',color:c.ink},sub:{fontSize:14,color:c.muted,marginTop:6},hero:{padding:25,borderColor:'#209C88',backgroundColor:'rgba(7,55,52,.88)'},heroWide:{padding:38,minHeight:258,justifyContent:'center'},kicker:{color:c.aqua,fontSize:11,fontWeight:'900',letterSpacing:1.7},heroTitle:{fontSize:27,fontWeight:'900',color:c.ink,marginTop:12,maxWidth:255,lineHeight:33},heroSub:{color:c.muted,fontSize:13,marginTop:11,marginBottom:21,lineHeight:21},error:{color:c.danger,marginBottom:15}});
