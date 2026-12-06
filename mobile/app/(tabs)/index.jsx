import React,{useCallback,useState} from 'react';
import {View,Text,Image,TouchableOpacity,ActivityIndicator,StyleSheet,Platform,useWindowDimensions,ScrollView} from 'react-native';
import {router,useFocusEffect} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {useLibrary} from '../../src/library';
import {useShell} from '../../src/shell-context';
import {MusicScreen} from '../../src/ui';
import {Cover,Section,SongLine,GenreTile,AlbumTile,PlaylistTile,ArtistCard,EmptyPanel,ErrorText,HorizontalRail,Grid,Hoverable,GradientButton,IconButton,PlayFab,Pill,ink,duration} from '../../src/design';
import {colors as c,gradients} from '../../src/theme';
import Icon from '../../src/icons';

import SoundArt from '../../src/sound-art';
const web=Platform.OS==='web';

function greeting(){
  const h=new Date().getHours();
  return h<6?'Buenas noches':h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches';
}
// Tarjeta de canción con botón de reproducción que aparece al pasar el cursor.
// Cada acción tiene su propio botón. Así React Native Web no anida <button>.
function SongTile({song,index,onPlay}){
  const open=()=>router.push({pathname:'/song/[id]',params:{id:song._id}});
  return <View style={styles.railTile}>
    <View style={{position:'relative'}}>
      <Hoverable onPress={open} accessibilityLabel={`Abrir ${song.nombre}`}
        hoverStyle={{opacity:.88,transform:[{scale:1.02}]}} style={{borderRadius:12}}>
        <Cover uri={song.portadaUrl} size={176} index={index}/>
      </Hoverable>
      <View style={styles.tileFab}><PlayFab size={40} onPress={()=>onPlay(song)} label={`Reproducir ${song.nombre}`}/></View>
    </View>
    <Hoverable onPress={open} accessibilityLabel={`Ver detalles de ${song.nombre}`}
      hoverStyle={{opacity:.8}} style={{borderRadius:10,paddingVertical:2}}>
      <Text numberOfLines={1} style={styles.railTitle}>{song.nombre}</Text>
      <Text numberOfLines={1} style={styles.railMeta}>{song.artistaNombre}</Text>
    </Hoverable>
  </View>;
}
function Quick({icon,title,subtitle,onPress,tint,cover,index}){
  return <Hoverable onPress={onPress} hoverStyle={{backgroundColor:'rgba(42,242,208,.12)',borderColor:'rgba(42,242,208,.4)'}} style={styles.quick} accessibilityLabel={title}>
    {cover?<Cover uri={cover} size={76} index={index} style={{borderRadius:0,borderWidth:0}}/>:
      <LinearGradient colors={tint||gradients.aquaDeep} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.quickIcon}><Icon name={icon} size={24} color="#E9FFFB"/></LinearGradient>}
    <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={styles.quickTitle}>{title}</Text>{!!subtitle&&<Text numberOfLines={1} style={styles.quickSub}>{subtitle}</Text>}</View>
  </Hoverable>;
}
export default function Home(){
  const {token,user}=useSession();
  const {width}=useWindowDimensions();
  const {desktop}=useShell();
  const wide=width>=1200;
  const [spotlight,setSpotlight]=useState(0),[feed,setFeed]=useState('Todo');
  const {playSong}=useMusicPlayer();
  const {toggleFavorite,favorites,openPicker,playlists:libPlaylists}=useLibrary();
  const [songs,setSongs]=useState([]),[genres,setGenres]=useState([]),[recent,setRecent]=useState([]),[albums,setAlbums]=useState([]),[artists,setArtists]=useState([]);
  const [loading,setLoading]=useState(true),[error,setError]=useState('');
  const load=useCallback(()=>{
    if(!token)return;
    let live=true;
    setLoading(true);setError('');
    Promise.allSettled([
      request('/songs?limit=50',{token}),request('/genres',{token}),request('/me/recent',{token}),
      request('/albums',{token}),request('/artists',{token})
    ]).then(result=>{
      if(!live)return;
      const val=i=>result[i].status==='fulfilled'?result[i].value:null;
      setSongs(val(0)?.songs||[]);setGenres(val(1)||[]);
      setRecent(val(2)||[]);setAlbums(val(3)||[]);setArtists(val(4)||[]);
      if(result[0].status==='rejected')setError(result[0].reason?.message||'No se pudo cargar el catálogo.');
    }).finally(()=>{if(live)setLoading(false);});
    return ()=>{live=false;};
  },[token]);
  useFocusEffect(load);
  const featured=songs.slice(0,6);
  const top=featured[spotlight%Math.max(1,featured.length)];
  const showSongs=feed==='Todo'||feed==='Canciones';
  const showArtists=feed==='Todo'||feed==='Artistas';
  const showAlbums=feed==='Todo'||feed==='Álbumes';
  const trending=[...songs].sort((a,b)=>(b.reproducciones||0)-(a.reproducciones||0)).slice(0,6);
  const play=async(song,list)=>{try{await playSong(song,list||songs);}catch(e){setError(e.message);}};
  const name=user?.nombre?.trim()?.split(' ')[0]||'melómano';
  const liked=top&&favorites.has(String(top._id));
  return <MusicScreen innerMaxWidth={1240}>
    {!desktop&&<View style={styles.topBar}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Icon name="wave" size={28} color={c.aqua} stroke={2.4}/>
        <Text style={styles.logo}>Music<Text style={{color:c.aqua}}>Alg</Text></Text></View>
      <View style={{flexDirection:'row',gap:10}}>
        <IconButton name="search" size={40} iconSize={19} label="Buscar" onPress={()=>router.push('/(tabs)/search')}/>
        <IconButton name="bell" size={40} iconSize={19} label="Notificaciones" onPress={()=>router.push('/notifications')}/>
      </View>
    </View>}
    <View style={styles.welcome}>
      <View style={{flex:1,minWidth:0}}>
        <Text style={styles.greetingSub}>{greeting()}, {name}</Text>
        <Text style={[styles.greeting,width<500&&{fontSize:32}]}>Dale play a tu día.</Text>
      </View>
      {desktop&&<View style={styles.editorialTag}><Icon name="wave" size={17} color={c.aqua}/><Text style={styles.editorialText}>A TU RITMO</Text></View>}
    </View>

    {!!libPlaylists.length&&<View style={styles.picks}>
      <View style={styles.picksHeading}>
        <View>
          <Text style={styles.picksTitle}>Tu música, a un toque</Text>
          <Text style={styles.picksSub}>Retoma tus playlists sin perder el ritmo</Text>
        </View>
        <Hoverable onPress={()=>router.push('/(tabs)/library')} hoverStyle={{opacity:.7}} style={styles.picksMore}>
          <Text style={styles.picksMoreText}>Ver biblioteca</Text><Icon name="right" size={15} color={c.aqua}/>
        </Hoverable>
      </View>
      <View style={styles.picksGrid}>
        {libPlaylists.slice(0,wide?6:4).map((playlist,i)=><Hoverable key={playlist._id}
          onPress={()=>router.push({pathname:'/playlist/[id]',params:{id:playlist._id}})}
          hoverStyle={{backgroundColor:'#3A3F43',borderColor:'rgba(107,245,207,.4)'}} style={styles.pick}>
          <Cover uri={playlist.portadaUrl} size={65} index={i} style={{borderRadius:11}}/>
          <View style={{flex:1,minWidth:0}}>
            <Text numberOfLines={2} style={styles.pickName}>{playlist.nombre}</Text>
            <Text style={styles.pickSub}>Playlist · Abrir</Text>
          </View>
          <View style={styles.pickArrow}><Icon name="play" size={18} color="#052B24"/></View>
        </Hoverable>)}
      </View>
    </View>}

    <View style={[styles.hero,wide&&styles.heroWide]}>
      <LinearGradient colors={['#393348','#25453E','#19262B']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <View pointerEvents="none" style={styles.heroOrbit}/>
      <View style={[styles.heroContent,wide&&{flex:1,paddingRight:24}]}>
        <Text style={styles.heroKicker}>{top?'DESCUBRE TU PRÓXIMO FAVORITO':'EL SONIDO EMPIEZA CONTIGO'}</Text>
        <Text style={[styles.heroTitle,!wide&&{fontSize:34,lineHeight:39}]} numberOfLines={3}>{top?top.nombre:'Un mundo de música.\nTu propio ritmo.'}</Text>
        <Text style={styles.heroSub}>{top?`${top.artistaNombre}${top.generoId?.nombre?' · '+top.generoId.nombre:''}${top.duracion?' · '+duration(top.duracion):''}`:'Encuentra nuevos sonidos, crea tus playlists y dale un lugar a tus canciones.'}</Text>
        <View style={styles.heroActions}>
          <GradientButton icon={top?'play':'compass'} onPress={()=>top?play(top):router.push('/(tabs)/search')}>{top?'Escuchar ahora':'Encuentra tu sonido'}</GradientButton>
          {!!top&&<IconButton name="heart" size={48} iconSize={21} active={liked} label={liked?'Quitar de favoritos':'Añadir a favoritos'} onPress={()=>toggleFavorite(top)}/>}
          {!!top&&<IconButton name="plus" size={48} iconSize={21} label="Añadir a una playlist" onPress={()=>openPicker(top)}/>}
        </View>
        {featured.length>1&&<View style={styles.spotlightControls}>
          <Text style={styles.spotlightCount}>{spotlight%featured.length+1} / {featured.length} · En el catálogo</Text>
          <IconButton name="left" size={36} label="Canción destacada anterior" onPress={()=>setSpotlight(n=>(n-1+featured.length)%featured.length)}/>
          <IconButton name="right" size={36} label="Siguiente canción destacada" onPress={()=>setSpotlight(n=>(n+1)%featured.length)}/>
        </View>}
      </View>
      <View style={[styles.heroCover,!wide&&styles.heroCoverSmall]}>
        {top?<Cover uri={top.portadaUrl} size={wide?240:174} index={spotlight} style={{borderRadius:18}}/>:<SoundArt size={wide?230:170}/>}
      </View>
    </View>

    <View style={styles.quickGrid}>
      <Quick title="Tus favoritos" subtitle={`${favorites.size} canciones que te encantan`} icon="heart" tint={['#8161B5','#43315E']} onPress={()=>router.push('/favorites')}/>
      <Quick title="Hecho por ti" subtitle="Tus canciones y publicaciones" icon="upload" tint={['#B66F55','#664134']} onPress={()=>router.push('/my-music')}/>
      <Quick title="Descubrir canciones" subtitle="Explora música publicada" icon="compass" tint={['#357B8B','#24414F']} onPress={()=>router.push('/(tabs)/search')}/>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0,marginBottom:24}} contentContainerStyle={{padding:3}}>
      {['Todo','Canciones','Álbumes','Artistas'].map(item=><Pill key={item} label={item} active={feed===item} onPress={()=>setFeed(item)}/>)}
    </ScrollView>

    <ErrorText message={error}/>
    {loading&&<ActivityIndicator style={{marginVertical:22}} color={c.aqua}/>}

    {showSongs&&!!recent.length&&<Section title="Escuchadas recientemente" onMore={()=>router.push({pathname:'/(tabs)/library',params:{tab:'recientes'}})}>
      <HorizontalRail>{recent.slice(0,10).map((song,i)=><SongTile key={song._id} song={song} index={i} onPlay={s=>play(s,recent)}/>)}</HorizontalRail>
    </Section>}

    {showSongs&&<Section title="Recién llegadas" subtitle="Nuevos sonidos de la comunidad" onMore={()=>router.push('/(tabs)/search')}>
      {songs.length?<HorizontalRail>{songs.slice(0,12).map((song,i)=><SongTile key={song._id} song={song} index={i} onPlay={item=>play(item,songs)}/>)}</HorizontalRail>
        :!loading&&<EmptyPanel title="El próximo descubrimiento está por llegar" description="Aquí encontrarás las canciones que publique la comunidad." button="Explorar géneros" onPress={()=>router.push('/(tabs)/search')}/>}
    </Section>}
    {!loading&&feed==='Artistas'&&!artists.length&&<EmptyPanel title="Los artistas están por llegar" description="Los perfiles del catálogo aparecerán aquí cuando estén disponibles."/>}
    {!loading&&feed==='Álbumes'&&!albums.length&&<EmptyPanel title="Aún no hay álbumes" description="Explora las canciones mientras llegan nuevos lanzamientos." button="Ver canciones" onPress={()=>setFeed('Canciones')}/>}

    {showArtists&&!!artists.length&&<Section title="Artistas en MusicAlg" subtitle="Abre un perfil para escuchar y seguir">
      <HorizontalRail>{artists.slice(0,12).map((a,i)=><ArtistCard key={a._id} artist={a} index={i}
        onPress={()=>router.push({pathname:'/artist/[id]',params:{id:a._id}})}/>)}</HorizontalRail>
    </Section>}

    {feed==='Todo'&&!!genres.length&&<Section title="Explora tus géneros" subtitle="Encuentra el estilo que va contigo" onMore={()=>router.push('/(tabs)/search')}>
      <Grid>{genres.slice(0,8).map((g,i)=><GenreTile key={g._id} genre={g} index={i}
        onPress={()=>router.push({pathname:'/(tabs)/search',params:{genre:g._id}})}/>)}</Grid>
    </Section>}

    {showSongs&&!!trending.length&&<Section title="Lo más escuchado" subtitle="Clasificación según reproducciones reales">
      <View style={[wide&&styles.twoCol]}>
        <View style={{flex:1,minWidth:0}}>{trending.slice(0,wide?3:6).map((song,i)=><SongLine key={song._id} song={song} index={i} numbered queue={trending} onError={setError}/>)}</View>
        {wide&&<View style={{flex:1,minWidth:0}}>{trending.slice(3,6).map((song,i)=><SongLine key={song._id} song={song} index={i+3} numbered queue={trending} onError={setError}/>)}</View>}
      </View>
    </Section>}

    {feed==='Todo'&&!!libPlaylists.length&&<Section title="Tus playlists" onMore={()=>router.push('/(tabs)/library')}>
      <HorizontalRail>{libPlaylists.slice(0,10).map((p,i)=><View key={p._id} style={styles.cardSlot}>
        <PlaylistTile playlist={p} index={i} onPress={()=>router.push({pathname:'/playlist/[id]',params:{id:p._id}})}/></View>)}</HorizontalRail>
    </Section>}
    {showAlbums&&!!albums.length&&<Section title="Álbumes en MusicAlg" onMore={()=>router.push('/(tabs)/search')}>
      <HorizontalRail>{albums.slice(0,10).map((album,i)=><View key={album._id} style={styles.cardSlot}>
        <AlbumTile album={album} index={i} onPress={()=>router.push({pathname:'/album/[id]',params:{id:album._id}})}/></View>)}</HorizontalRail>
    </Section>}

    <Hoverable onPress={()=>router.push('/my-music')} hoverStyle={{borderColor:c.aqua}} style={styles.creator} accessibilityLabel="Crear música">
      <LinearGradient colors={['rgba(42,242,208,.22)','rgba(42,242,208,.03)']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <LinearGradient colors={gradients.aqua} style={styles.creatorIcon}><Icon name="upload" size={26} color="#00302A"/></LinearGradient>
      <View style={{flex:1,minWidth:0}}><Text style={styles.creatorTitle}>Tu música merece ser escuchada</Text>
        <Text style={styles.creatorSub}>Sube tus canciones originales, consigue su código QR y sigue su revisión.</Text></View>
      <Icon name="right" size={24} color={c.aqua}/>
    </Hoverable>
  </MusicScreen>;
}
const styles=StyleSheet.create({
  topBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:22},
  logo:{fontSize:22,color:c.ink,fontWeight:'900',letterSpacing:-.5},
  greeting:{fontSize:42,fontWeight:'900',color:c.ink,letterSpacing:-1.5},
  greetingSub:{color:ink.muted,fontSize:15,marginBottom:8},
  picks:{marginBottom:27},
  picksHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:14},
  picksTitle:{color:c.ink,fontWeight:'900',fontSize:21,letterSpacing:-.5},
  picksSub:{color:ink.muted,fontSize:13,marginTop:5},
  picksMore:{flexDirection:'row',alignItems:'center',gap:6,padding:10},
  picksMoreText:{color:c.aqua,fontWeight:'900',fontSize:13},
  picksGrid:{flexDirection:'row',flexWrap:'wrap',gap:11},
  pick:{flexDirection:'row',alignItems:'center',gap:13,width:'45%',minWidth:230,flexGrow:1,
    backgroundColor:'#292C31',borderRadius:14,overflow:'hidden',borderWidth:1,borderColor:'rgba(255,255,255,.06)',paddingRight:12,minHeight:74},
  pickName:{fontWeight:'900',fontSize:14,color:c.ink},pickSub:{fontSize:12,color:'#AEB8B8',marginTop:4},
  pickArrow:{width:31,height:31,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:c.aqua},
  quickGrid:{flexDirection:'row',flexWrap:'wrap',gap:12,marginBottom:28},
  quick:{flexGrow:1,flexBasis:'30%',minWidth:200,flexDirection:'row',alignItems:'center',gap:14,height:76,borderRadius:15,backgroundColor:'#22262A',borderWidth:1,borderColor:'rgba(255,255,255,.08)',overflow:'hidden',paddingRight:12},
  quickIcon:{width:72,height:76,alignItems:'center',justifyContent:'center'},
  quickTitle:{color:c.ink,fontWeight:'900',fontSize:14},quickSub:{color:ink.muted,fontSize:12,marginTop:3},
  welcome:{flexDirection:'row',alignItems:'center',gap:16,marginBottom:26},
  editorialTag:{flexDirection:'row',alignItems:'center',gap:8},editorialText:{fontSize:12,letterSpacing:2,color:c.muted,fontWeight:'700'},
  hero:{position:'relative',borderRadius:24,overflow:'hidden',padding:26,marginBottom:26,gap:25,borderWidth:1,borderColor:'rgba(255,255,255,.08)'},
  heroWide:{minHeight:332,flexDirection:'row',alignItems:'center',padding:36},
  heroOrbit:{position:'absolute',width:540,height:540,borderRadius:270,right:-100,top:-160,borderWidth:1,borderColor:'rgba(255,255,255,.09)'},
  heroContent:{zIndex:1,justifyContent:'center',minWidth:0},
  heroKicker:{fontSize:12,letterSpacing:2,color:'#AAEBD7',fontWeight:'800'},
  heroTitle:{color:c.ink,fontSize:46,fontWeight:'900',letterSpacing:-1.6,marginTop:18,lineHeight:50},
  heroSub:{color:'#D5DAE2',fontSize:16,marginTop:14,marginBottom:24,lineHeight:24,maxWidth:500},
  heroActions:{flexDirection:'row',alignItems:'center',gap:10,flexWrap:'wrap'},
  heroCover:{marginHorizontal:18,transform:[{rotate:'5deg'}],...(web?{boxShadow:'0 26px 60px rgba(0,0,0,.4)'}:{})},
  heroCoverSmall:{alignSelf:'center',marginTop:4,marginBottom:10},
  spotlightControls:{flexDirection:'row',alignItems:'center',gap:8,marginTop:24},
  spotlightCount:{color:'#C4CCD2',fontSize:12,marginRight:8},
  twoCol:{flexDirection:'row',gap:28},
  railTile:{width:200,padding:11,borderRadius:17,backgroundColor:'#22262B',borderWidth:1,borderColor:'rgba(255,255,255,.07)'},
  tileFab:{position:'absolute',right:8,bottom:8},
  railTitle:{fontSize:14,fontWeight:'900',color:c.ink,marginTop:11},railMeta:{fontSize:14,color:ink.muted,marginTop:4},
  cardSlot:{width:200},
  creator:{flexDirection:'row',alignItems:'center',gap:16,padding:20,borderWidth:1,borderColor:'rgba(42,242,208,.3)',borderRadius:22,marginTop:6,marginBottom:5,overflow:'hidden',backgroundColor:'#1C2427'},
  creatorIcon:{width:58,height:58,borderRadius:16,alignItems:'center',justifyContent:'center'},
  creatorTitle:{color:c.ink,fontWeight:'900',fontSize:17},creatorSub:{color:ink.muted,marginTop:6,fontSize:14,lineHeight:19}
});

