import React,{useState} from 'react';
import {View,Text,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {router,Redirect} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useMusicPlayer} from '../src/player';
import {useSession} from '../src/session';
import {useLibrary} from '../src/library';
import {MusicScreen} from '../src/ui';
import {Cover,Section,SongLine,EmptyPanel,ErrorText,Hoverable,IconButton,PlayFab,OutlineButton,Equalizer,ink,duration} from '../src/design';
import Slider from '../src/slider';
import Icon from '../src/icons';
import {colors as c,gradients} from '../src/theme';

const web=Platform.OS==='web';
export default function Player(){
  const {token,ready}=useSession();
  const {song,status,toggle,previous,next,seek,queue,shuffle,repeat,volume,toggleShuffle,cycleRepeat,setVolume}=useMusicPlayer();
  const {favorites,toggleFavorite,openPicker}=useLibrary();
  const {width}=useWindowDimensions();
  const desktop=width>=1180;
  const [error,setError]=useState('');
  const [drag,setDrag]=useState(null);
  if(ready&&!token)return <Redirect href="/login"/>;
  if(!song)return <MusicScreen innerMaxWidth={560}>
    <EmptyPanel icon="♫" title="No estás reproduciendo música" description="Elige una canción de MusicAlg y aparecerá aquí."
      button="Buscar canciones" onPress={()=>router.push('/(tabs)/search')}/>
  </MusicScreen>;
  const length=Math.max(1,Number(status?.duration)||Number(song.duracion)||1);
  const current=Math.max(0,Number(status?.currentTime)||0);
  const shown=drag!=null?drag*length:current;
  const liked=favorites.has(String(song._id));
  const playing=!!status?.playing;
  async function skip(fn){try{await fn();}catch(e){setError(e.message);}}
  const upcoming=(queue||[]).filter(s=>String(s._id)!==String(song._id));
  return <MusicScreen innerMaxWidth={1100} contentContainerStyle={{paddingTop:19}}>
    <Hoverable onPress={()=>router.back()} hoverStyle={{opacity:.7}} style={styles.back}>
      <Icon name="down" size={18} color={c.aqua}/><Text style={styles.backText}>Volver a MusicAlg</Text>
    </Hoverable>
    <ErrorText message={error}/>
    <View style={[styles.stage,width<500&&{padding:16},desktop&&styles.stageDesktop]}>
      <LinearGradient colors={['rgba(42,242,208,.26)','rgba(8,38,42,.5)','rgba(5,12,15,0)']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <View style={styles.artColumn}>
        <View style={[styles.coverGlow,playing&&styles.coverGlowOn]}>
          <Cover uri={song.portadaUrl} size="100%" index={4} style={styles.cover}/>
        </View>
      </View>
      <View style={styles.details}>
        <View style={styles.kicker}>{playing?<Equalizer playing size={13}/>:<Icon name="music" size={13} color={c.aqua}/>}
          <Text style={styles.kickerText}>{playing?'REPRODUCIENDO AHORA':'EN PAUSA'}</Text></View>
        <View style={styles.trackTitleRow}>
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.title} numberOfLines={3}>{song.nombre}</Text>
            <Hoverable onPress={()=>song.artistaId&&router.push({pathname:'/artist/[id]',params:{id:String(song.artistaId._id||song.artistaId)}})} disabled={!song.artistaId}
              hoverStyle={{opacity:.8}}><Text style={styles.artist}>{song.artistaNombre}{song.generoId?.nombre?'  ·  '+song.generoId.nombre:''}</Text></Hoverable>
          </View>
          <IconButton name="heart" size={50} iconSize={23} active={liked} label={liked?'Quitar de favoritos':'Agregar a favoritos'} onPress={()=>toggleFavorite(song)}/>
        </View>
        <Slider value={current} max={length} height={7} label="Posición de reproducción"
          onSlide={x=>setDrag(x)} onChange={x=>{setDrag(null);seek(x*length).catch(e=>setError(e.message));}}/>
        <View style={styles.times}><Text style={styles.time}>{duration(shown)}</Text><Text style={styles.time}>{duration(length)}</Text></View>
        <View style={[styles.controls,width<500&&{gap:4}]}>
          <IconButton name="shuffle" size={width<500?40:46} iconSize={20} active={shuffle} onPress={toggleShuffle} label="Aleatorio"/>
          <IconButton name="prev" size={width<500?44:54} iconSize={26} onPress={()=>skip(previous)} label="Canción anterior"/>
          <PlayFab size={width<500?60:78} playing={playing} onPress={toggle}/>
          <IconButton name="next" size={width<500?44:54} iconSize={26} onPress={()=>skip(next)} label="Siguiente canción"/>
          <View>
            <IconButton name="repeat" size={width<500?40:46} iconSize={20} active={repeat!=='off'} onPress={cycleRepeat} label={`Repetir: ${repeat==='off'?'desactivado':repeat==='all'?'cola':'una'}`}/>
            {repeat==='one'&&<View pointerEvents="none" style={styles.one}><Text style={styles.oneText}>1</Text></View>}
          </View>
        </View>
        <View style={styles.volumeRow}>
          <Icon name={volume===0?'mute':'volume'} size={18} color="#A4ADB8"/>
          <Slider style={{width:170}} value={volume} max={1} onChange={x=>setVolume(x)} onSlide={x=>setVolume(x)} label="Volumen"/>
        </View>
        <View style={styles.actions}>
          <OutlineButton small icon="plus" onPress={()=>openPicker(song)}>Añadir a playlist</OutlineButton>
          <OutlineButton small icon="qr" onPress={()=>router.push({pathname:'/song/[id]',params:{id:song._id}})}>Detalles y QR</OutlineButton>
        </View>
      </View>
    </View>
    {upcoming.length>0&&<Section title="Cola de reproducción" subtitle={`${upcoming.length} canciones siguientes`}>
      {upcoming.map((s,i)=><SongLine key={s._id} song={s} index={i} numbered queue={queue} onError={setError}/>)}
    </Section>}
  </MusicScreen>;
}
const styles=StyleSheet.create({
  back:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:6,paddingVertical:10,marginBottom:16},backText:{color:c.aqua,fontWeight:'850',fontSize:14},
  stage:{gap:28,marginBottom:38,padding:26,borderRadius:30,borderWidth:1,borderColor:'rgba(42,242,208,.2)',overflow:'hidden',backgroundColor:'rgba(24,28,33,.9)'},
  stageDesktop:{flexDirection:'row',alignItems:'center',gap:56,padding:40},
  artColumn:{width:'100%',maxWidth:440,alignSelf:'center',flexShrink:1},
  coverGlow:{borderRadius:26,...(web?{boxShadow:'0 30px 80px rgba(0,0,0,.65)',transitionProperty:'box-shadow, transform',transitionDuration:'400ms'}:{elevation:14})},
  coverGlowOn:web?{boxShadow:'0 30px 90px rgba(0,0,0,.65), 0 0 70px rgba(42,242,208,.3)'}:{},
  cover:{width:'100%',height:undefined,aspectRatio:1,borderRadius:26},
  details:{flex:1,minWidth:0,justifyContent:'center'},
  kicker:{flexDirection:'row',alignItems:'center',gap:9,alignSelf:'flex-start',paddingVertical:6,paddingHorizontal:13,borderRadius:15,backgroundColor:'rgba(42,242,208,.1)',borderWidth:1,borderColor:'rgba(42,242,208,.3)',marginBottom:20},
  kickerText:{fontSize:12,color:c.aqua,letterSpacing:1.9,fontWeight:'900'},
  trackTitleRow:{flexDirection:'row',alignItems:'center',gap:14,marginBottom:26},
  title:{color:c.ink,fontSize:38,lineHeight:42,fontWeight:'900',letterSpacing:-1.2},
  artist:{color:'#A9CBC5',fontSize:15,marginTop:9,fontWeight:'600'},
  times:{flexDirection:'row',justifyContent:'space-between',marginTop:4},time:{fontSize:14,color:ink.muted,fontWeight:'700'},
  controls:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:20,marginTop:18,marginBottom:22,flexWrap:'wrap'},
  one:{position:'absolute',right:2,top:4,width:15,height:15,borderRadius:8,backgroundColor:c.aqua,alignItems:'center',justifyContent:'center'},oneText:{color:'#00302A',fontSize:9,fontWeight:'900'},
  volumeRow:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:12,marginBottom:22},
  actions:{flexDirection:'row',gap:12,justifyContent:'center',flexWrap:'wrap'}
});

