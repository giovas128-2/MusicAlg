import React,{useCallback,useState} from 'react';
import {View,Text,TouchableOpacity,ActivityIndicator,StyleSheet} from 'react-native';
import {router,useFocusEffect,Redirect} from 'expo-router';
import {useSession} from '../src/session';
import {request} from '../src/api';
import {MusicScreen} from '../src/ui';
import {PageTitle,EmptyPanel,ErrorText,ink} from '../src/design';
import {colors as c} from '../src/theme';
export default function Notifications(){
 const {token,ready}=useSession();const [entries,setEntries]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useFocusEffect(useCallback(()=>{if(!token)return;let active=true;setLoading(true);
   request('/me/notifications',{token}).then(r=>{if(active)setEntries(r||[])}).catch(e=>{if(active)setError(e.message)})
     .finally(()=>{if(active)setLoading(false)});return()=>{active=false;};},[token]));
 if(ready&&!token)return <Redirect href="/login"/>;
 async function markRead(item){if(item.leida)return;try{await request(`/me/notifications/${item._id}/read`,{token,method:'PATCH'});
   setEntries(prev=>prev.map(x=>x._id===item._id?{...x,leida:true}:x));}catch(e){setError(e.message)}}
 return <MusicScreen innerMaxWidth={860}>
   <PageTitle eyebrow="MANTENTE AL DÍA" title="Notificaciones" subtitle="Avisos y novedades importantes de tu cuenta."/>
   <ErrorText message={error}/>{loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:25}}/>}
   {entries.map(item=><TouchableOpacity onPress={()=>markRead(item)} key={item._id} style={[styles.item,!item.leida&&styles.unread]}>
     <View style={styles.icon}><Text style={{fontSize:23,color:c.aqua}}>♧</Text></View>
     <View style={{flex:1,minWidth:0}}><Text style={styles.title}>{item.titulo||'Aviso MusicAlg'}</Text>
       <Text style={styles.message}>{item.mensaje||''}</Text>
       <Text style={styles.time}>{item.createdAt?new Date(item.createdAt).toLocaleDateString('es-MX'):''}{!item.leida?' · Sin leer':''}</Text>
     </View>
     {!item.leida&&<View style={styles.dot}/>}
   </TouchableOpacity>)}
   {!loading&&!entries.length&&<EmptyPanel icon="♧" title="Estás al día" description="Cuando tengas notificaciones, aparecerán aquí."/>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 item:{flexDirection:'row',alignItems:'center',gap:14,padding:17,borderWidth:1,borderColor:ink.border,backgroundColor:ink.panel,borderRadius:16,marginBottom:10},
 unread:{borderColor:'#2C7768',backgroundColor:'#102E2B'},
 icon:{width:45,height:45,borderRadius:13,backgroundColor:'#184239',alignItems:'center',justifyContent:'center'},
 title:{color:c.ink,fontWeight:'900',fontSize:14},message:{color:ink.muted,fontSize:12,lineHeight:19,marginTop:5},
 time:{color:c.aqua,fontSize:10,fontWeight:'800',marginTop:8},dot:{width:8,height:8,borderRadius:4,backgroundColor:c.aqua}
});
