import React,{useCallback,useState} from 'react';
import {View,Text,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useFocusEffect,Redirect} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useSession} from '../src/session';
import {request} from '../src/api';
import {useMusicPlayer} from '../src/player';
import {useLibrary} from '../src/library';
import {MusicScreen} from '../src/ui';
import {Hero,Section,SongLine,EmptyPanel,ErrorText,GradientButton,OutlineButton,duration} from '../src/design';
import Icon from '../src/icons';
import {colors as c,gradients} from '../src/theme';

export default function Favorites(){
 const {token,ready}=useSession();
 const {playSong}=useMusicPlayer();
 const {favorites}=useLibrary();
 const {width}=useWindowDimensions();
 const [songs,setSongs]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useFocusEffect(useCallback(()=>{if(!token)return;let active=true;
   setLoading(true);request('/me/favorites',{token}).then(r=>{if(active)setSongs(r||[])})
     .catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};},[token]));
 if(ready&&!token)return <Redirect href="/login"/>;
 // Si quitas el corazón aquí mismo, la canción desaparece de la lista al instante.
 const visible=songs.filter(s=>favorites.has(String(s._id)));
 const total=visible.reduce((n,s)=>n+(Number(s.duracion)||0),0);
 const wide=width>=720;
 async function play(shuffle){
   if(!visible.length)return;
   const first=shuffle?visible[Math.floor(Math.random()*visible.length)]:visible[0];
   try{await playSong(first,visible);}catch(e){setError(e.message);}
 }
 return <MusicScreen innerMaxWidth={1040}>
   <Hero wide={wide} tint={2} eyebrow="Tu colección" title="Mis favoritos" subtitle="Todas las canciones que has guardado con el corazón."
     coverNode={<LinearGradient colors={gradients.aqua} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.heart}><Icon name="heart" size={wide?84:70} color="#00302A" fill/></LinearGradient>}
     meta={`${visible.length} canciones${total?' · '+Math.max(1,Math.round(total/60))+' min':''}`}>
     <View style={styles.actions}>
       <GradientButton icon="play" disabled={!visible.length} onPress={()=>play(false)}>Reproducir</GradientButton>
       <OutlineButton icon="shuffle" disabled={!visible.length} onPress={()=>play(true)}>Aleatorio</OutlineButton>
     </View>
   </Hero>
   <ErrorText message={error}/>{loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:18}}/>}
   <Section title={`${visible.length} canciones favoritas`}>
     {visible.map((s,i)=><SongLine key={s._id} song={s} index={i} numbered queue={visible} onError={setError}/>)}
     {!loading&&!visible.length&&<EmptyPanel icon="♡" title="Tus favoritos están esperando" description="Pulsa el corazón en cualquier canción para guardarla aquí."
       button="Explorar canciones" onPress={()=>router.push('/(tabs)/search')}/>}
   </Section>
 </MusicScreen>;
}
const styles=StyleSheet.create({
 heart:{width:200,height:200,borderRadius:22,alignItems:'center',justifyContent:'center',alignSelf:'flex-start'},
 actions:{flexDirection:'row',gap:12,marginTop:20,flexWrap:'wrap'}
});
