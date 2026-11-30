import React,{useCallback,useState} from 'react';
import {View,Text,ActivityIndicator,StyleSheet} from 'react-native';
import {useFocusEffect,Redirect} from 'expo-router';
import {useSession} from '../src/session';
import {request} from '../src/api';
import {MusicScreen} from '../src/ui';
import {PageTitle,EmptyPanel,ErrorText,Hoverable,ink} from '../src/design';
import Icon from '../src/icons';
import {colors as c} from '../src/theme';

export default function Notifications(){
 const {token,ready}=useSession();const [entries,setEntries]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useFocusEffect(useCallback(()=>{if(!token)return;let active=true;setLoading(true);
   request('/me/notifications',{token}).then(r=>{if(active)setEntries(r||[])}).catch(e=>{if(active)setError(e.message)})
     .finally(()=>{if(active)setLoading(false)});return()=>{active=false;};},[token]));
 if(ready&&!token)return <Redirect href="/login"/>;
 async function markRead(item){if(item.leida)return;try{await request(`/me/notifications/${item._id}/read`,{token,method:'PATCH'});
   setEntries(prev=>prev.map(x=>x._id===item._id?{...x,leida:true}:x));}catch(e){setError(e.message)}}
 const unread=entries.filter(x=>!x.leida).length;
 return <MusicScreen innerMaxWidth={860}>
   <PageTitle eyebrow="MANTENTE AL DÍA" title="Notificaciones" subtitle={unread?`Tienes ${unread} sin leer. Toca un aviso para marcarlo como leído.`:'Avisos y novedades importantes de tu cuenta.'}/>
   <ErrorText message={error}/>{loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:25}}/>}
   {entries.map(item=><Hoverable onPress={()=>markRead(item)} key={item._id} hoverStyle={{borderColor:c.aqua}} style={[styles.item,!item.leida&&styles.unread]}>
     <View style={styles.icon}><Icon name="bell" size={21} color={c.aqua}/></View>
     <View style={{flex:1,minWidth:0}}><Text style={styles.title}>{item.titulo||'Aviso MusicAlg'}</Text>
       <Text style={styles.message}>{item.mensaje||''}</Text>
       <Text style={styles.time}>{item.createdAt?new Date(item.createdAt).toLocaleDateString('es-MX'):''}{!item.leida?' · Sin leer':''}</Text>
     </View>
     {!item.leida&&<View style={styles.dot}/>}
   </Hoverable>)}
   {!loading&&!entries.length&&<EmptyPanel icon="♧" title="Estás al día" description="Cuando tengas notificaciones, aparecerán aquí."/>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 item:{flexDirection:'row',alignItems:'center',gap:14,padding:17,borderWidth:1,borderColor:'rgba(42,242,208,.12)',backgroundColor:'rgba(14,28,33,.72)',borderRadius:18,marginBottom:10},
 unread:{borderColor:'rgba(42,242,208,.45)',backgroundColor:'rgba(16,52,48,.6)'},
 icon:{width:46,height:46,borderRadius:14,backgroundColor:'rgba(42,242,208,.12)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(42,242,208,.25)'},
 title:{color:c.ink,fontWeight:'900',fontSize:14.5},message:{color:ink.muted,fontSize:12.5,lineHeight:19,marginTop:5},
 time:{color:c.aqua,fontSize:10.5,fontWeight:'800',marginTop:8},dot:{width:9,height:9,borderRadius:5,backgroundColor:c.aqua}
});
