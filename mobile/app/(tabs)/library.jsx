import React,{useState,useCallback} from 'react';
import {View,Text,TextInput,TouchableOpacity,StyleSheet,Alert,useWindowDimensions} from 'react-native';
import {useFocusEffect} from 'expo-router';
import {request} from '../../src/api';
import {useSession} from '../../src/session';
import {MusicScreen,Panel,Heading,SongRow,Empty,ActionButton} from '../../src/ui';
import {colors as c} from '../../src/theme';
export default function Library(){
 const {width}=useWindowDimensions();const wide=width>=960;
 const {token}=useSession();const [favorites,setFavorites]=useState([]),[playlists,setPlaylists]=useState([]),[name,setName]=useState('');
 const load=useCallback(()=>{if(!token)return;request('/me/favorites',{token}).then(setFavorites).catch(()=>{});request('/me/playlists',{token}).then(setPlaylists).catch(()=>{});},[token]);
 useFocusEffect(useCallback(()=>{load();},[load]));
 async function create(){if(!name.trim())return Alert.alert('MusicAlg','Escribe un nombre para la playlist.');try{await request('/me/playlists',{token,method:'POST',body:{nombre:name.trim()}});setName('');load();}catch(e){Alert.alert('MusicAlg',e.message)}}
 return <MusicScreen><Heading subtitle="Tu colección personal, organizada a tu manera.">Mi biblioteca</Heading>
  <View style={[styles.sections,wide&&styles.sectionsWide]}><View style={styles.sectionColumn}><Panel><Text style={styles.title}>♬  Tus playlists</Text><Text style={styles.info}>Agrupa las canciones que más te gustan.</Text><View style={styles.form}><TextInput style={styles.input} placeholder="Nombre de una playlist" placeholderTextColor={c.muted} value={name} onChangeText={setName}/><TouchableOpacity accessibilityLabel="Crear playlist" style={styles.add} onPress={create}><Text style={{color:'#002922',fontSize:25,fontWeight:'900'}}>＋</Text></TouchableOpacity></View>{playlists.map(p=><View style={styles.item} key={p._id}><View style={styles.playlistIcon}><Text style={{color:c.aqua,fontSize:21}}>♫</Text></View><View><Text style={styles.itemTitle}>{p.nombre}</Text><Text style={styles.light}>{p.canciones?.length||0} canciones</Text></View></View>)}{!playlists.length&&<Text style={styles.info}>Aún no has creado playlists.</Text>}</Panel></View>
  <View style={styles.sectionColumn}><Panel><Text style={styles.title}>♡  Canciones favoritas</Text><Text style={styles.info}>Tu música más especial.</Text>
  {favorites.map(s=><SongRow key={s._id} song={s} onPress={m=>Alert.alert('MusicAlg',m)}/>)}{!favorites.length&&<Empty icon="♡">Tu lista de favoritos está vacía. Puedes agregar canciones desde el reproductor.</Empty>}</Panel></View></View>
 </MusicScreen>;
}
const styles=StyleSheet.create({sections:{gap:17},sectionsWide:{flexDirection:'row',alignItems:'flex-start'},sectionColumn:{flex:1,minWidth:0},title:{color:c.ink,fontSize:20,fontWeight:'900',marginBottom:10},info:{color:c.muted,fontSize:13,marginBottom:14,lineHeight:20},form:{flexDirection:'row',gap:9,marginBottom:13},input:{flex:1,backgroundColor:c.bg,color:c.ink,borderWidth:1,borderColor:c.border,borderRadius:12,paddingHorizontal:13,minHeight:49},add:{backgroundColor:c.aqua,borderRadius:12,justifyContent:'center',paddingHorizontal:13},item:{padding:12,backgroundColor:c.bg,borderRadius:13,marginTop:9,flexDirection:'row',alignItems:'center',gap:11},playlistIcon:{height:42,width:42,borderRadius:12,backgroundColor:c.surface2,alignItems:'center',justifyContent:'center'},itemTitle:{color:c.ink,fontWeight:'800'},light:{color:c.muted,marginTop:5,fontSize:12}});
