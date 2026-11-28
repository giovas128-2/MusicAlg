import React,{useState,useEffect} from 'react';
import {View,Text,TextInput,ScrollView,Alert,StyleSheet,ActivityIndicator} from 'react-native';
import {request} from '../../src/api';
import {useSession} from '../../src/session';
import {MusicScreen,SongRow,Heading,Empty,Tag} from '../../src/ui';
import {colors as c} from '../../src/theme';
export default function Search(){
 const {token}=useSession();const [query,setQuery]=useState(''),[genres,setGenres]=useState([]),[selected,setSelected]=useState(''),[songs,setSongs]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{request('/genres').then(setGenres).catch(e=>setError(e.message));},[]);
 useEffect(()=>{let live=true;const timeout=setTimeout(()=>{let path=`/songs?q=${encodeURIComponent(query)}`;if(selected)path+=`&generoId=${encodeURIComponent(selected)}`;setLoading(true);request(path,{token}).then(r=>{if(live){setSongs(r.songs||[]);setError('');}}).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setLoading(false);});},280);return()=>{live=false;clearTimeout(timeout);};},[query,selected,token]);
 return <MusicScreen><Heading subtitle="Encuentra canciones por nombre, artista o género.">Explorar música</Heading><View style={styles.search}><Text style={styles.searchIcon}>⌕</Text><TextInput placeholder="Buscar canción o artista..." placeholderTextColor={c.muted} style={styles.input} value={query} onChangeText={setQuery} autoCorrect={false}/></View>
  <Text style={styles.label}>Géneros</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0,maxHeight:68,marginBottom:20}} contentContainerStyle={{alignItems:"center",paddingRight:18,paddingBottom:4}} keyboardShouldPersistTaps="always"><Tag active={!selected} onPress={()=>setSelected('')}>Todos</Tag>{genres.map(g=><Tag key={g._id} active={selected===g._id} onPress={()=>setSelected(g._id)}>{g.nombre}</Tag>)}</ScrollView>
  <Text style={styles.label}>Resultados</Text>{loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:20}}/>}{!!error&&<Text style={{color:c.danger,marginBottom:10}}>{error}</Text>}
  {songs.map(s=><SongRow key={s._id} song={s} onPress={m=>Alert.alert('MusicAlg',m)}/>)}{!loading&&!songs.length&&<Empty icon="⌕">No encontramos canciones con esos filtros. Prueba con otro género o nombre.</Empty>}
 </MusicScreen>;
}
const styles=StyleSheet.create({search:{maxWidth:780,backgroundColor:c.surface,borderWidth:1,borderColor:c.border,borderRadius:15,flexDirection:'row',alignItems:'center',paddingHorizontal:14,marginBottom:25},searchIcon:{fontSize:28,color:c.aqua,marginRight:8},input:{flex:1,paddingVertical:14,color:c.ink,fontSize:15},label:{color:c.ink,fontSize:18,fontWeight:'900',marginBottom:13}});
