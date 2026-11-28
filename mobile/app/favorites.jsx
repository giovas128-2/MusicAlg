import React,{useCallback,useState} from 'react';
import {Text,TouchableOpacity,ActivityIndicator} from 'react-native';
import {router,useFocusEffect,Redirect} from 'expo-router';
import {useSession} from '../src/session';
import {request} from '../src/api';
import {MusicScreen} from '../src/ui';
import {PageTitle,Section,SongLine,EmptyPanel,ErrorText} from '../src/design';
import {colors as c} from '../src/theme';
export default function Favorites(){
 const {token,ready}=useSession();
 const [songs,setSongs]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useFocusEffect(useCallback(()=>{if(!token)return;let active=true;
   setLoading(true);request('/me/favorites',{token}).then(r=>{if(active)setSongs(r||[])})
     .catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};},[token]));
 if(ready&&!token)return <Redirect href="/login"/>;
 return <MusicScreen innerMaxWidth={1040}>
   <PageTitle eyebrow="TU COLECCIÓN" title="Mis favoritos" subtitle="Todas las canciones que has guardado con el corazón."/>
   <ErrorText message={error}/>{loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:18}}/>}
   <Section title={`${songs.length} canciones favoritas`}>
     {songs.map((s,i)=><SongLine key={s._id} song={s} index={i} queue={songs} onError={setError}/>)}
     {!loading&&!songs.length&&<EmptyPanel icon="♡" title="Tus favoritos están esperando" description="Abre una canción y pulsa el corazón para guardarla aquí."
       button="Explorar canciones" onPress={()=>router.push('/(tabs)/search')}/>}
   </Section>
 </MusicScreen>;
}
