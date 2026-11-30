import React,{useCallback,useState} from 'react';
import {View,Text,Image,TouchableOpacity,ActivityIndicator,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {router,useFocusEffect} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {useLibrary} from '../../src/library';
import {useShell} from '../../src/shell-context';
import {MusicScreen} from '../../src/ui';
import {Cover,Section,SongLine,GenreTile,AlbumTile,PlaylistTile,ArtistCard,EmptyPanel,ErrorText,HorizontalRail,Grid,Hoverable,GradientButton,IconButton,PlayFab,ink,duration} from '../../src/design';
import {colors as c,gradients} from '../../src/theme';
import {useLocalAudio} from '../../src/local-audio';
import ReferencePlay from '../../src/reference-play';
import Icon from '../../src/icons';

const rose=require('../../assets/rose.jpg');
const web=Platform.OS==='web';

function greeting(){
  const h=new Date().getHours();
  return h<6?'Buenas noches':h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches';
}
// Tarjeta de canción con botón de reproducción que aparece al pasar el cursor.
function SongTile({song,index,onPlay}){
  return <Hoverable onPress={()=>router.push({pathname:'/song/[id]',params:{id:song._id}})} style={styles.railTile}
    hoverStyle={{backgroundColor:'#10242A',borderColor:'#2A6C65',transform:[{translateY:-4}]}} accessibilityLabel={`Abrir ${song.nombre}`}>
    {({hovered})=><>
      <View>
        <Cover uri={song.portadaUrl} size={150} index={index}/>
        <View style={[styles.tileFab,{opacity:web?(hovered?1:0):1}]}><PlayFab size={40} onPress={()=>onPlay(song)}/></View>
      </View>
      <Text numberOfLines={1} style={styles.railTitle}>{song.nombre}</Text>
      <Text numberOfLines={1} style={styles.railMeta}>{song.artistaNombre}</Text>
    </>}
  </Hoverable>;
}
function Quick({icon,title,subtitle,onPress,tint,cover,index}){
  return <Hoverable onPress={onPress} hoverStyle={{backgroundColor:'rgba(42,242,208,.12)',borderColor:'rgba(42,242,208,.4)'}} style={styles.quick} accessibilityLabel={title}>
    {cover?<Cover uri={cover} size={58} index={index} style={{borderRadius:0,borderWidth:0}}/>:
      <LinearGradient colors={tint||gradients.aquaDeep} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.quickIcon}><Icon name={icon} size={24} color="#E9FFFB"/></LinearGradient>}
    <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={styles.quickTitle}>{title}</Text>{!!subtitle&&<Text numberOfLines={1} style={styles.quickSub}>{subtitle}</Text>}</View>
  </Hoverable>;
}
function LocalRow({item,index}){
  const local=useLocalAudio();
  return <View style={styles.localSong}>
    <TouchableOpacity accessibilityRole="button" style={styles.localInfo}
      onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:item.clave}})}>
      <Cover uri={item.albumId?.portadaUrl||item.artistaId?.fotoUrl} size={51} index={index}/>
      <View style={{flex:1,minWidth:0}}>
        <Text style={styles.localTitle} numberOfLines={1}>{item.nombre}</Text>
        <Text style={styles.localArtist} numberOfLines={1}>{item.artistaNombre}</Text>
      </View>
    </TouchableOpacity>
    <ReferencePlay track={item} queue={local.catalog} compact/>
  </View>;
}

export default function Home(){
  const {token,user}=useSession();
  const {width}=useWindowDimensions();
  const {desktop}=useShell();
  const wide=width>=1000;
  const {playSong}=useMusicPlayer(),local=useLocalAudio();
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
  const top=songs[0];
  const trending=[...songs].sort((a,b)=>(b.reproducciones||0)-(a.reproducciones||0)).slice(0,6);
  const play=async(song,list)=>{try{await playSong(song,list||songs);}catch(e){setError(e.message);}};
  const name=user?.nombre?.trim()?.split(' ')[0]||'melómano';
  const localTracks=local.catalog.filter(item=>local.hasFile(item.clave));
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
    <Text style={styles.greeting}>{greeting()}, {name}</Text>
    <Text style={styles.greetingSub}>Descubre, escucha y comparte tu propia música.</Text>

    <View style={styles.quickGrid}>
      <Quick title="Favoritos" subtitle={`${favorites.size} canciones`} icon="heart" tint={['#19B8A0','#0A5A57']} onPress={()=>router.push('/favorites')}/>
      <Quick title="Mis canciones" subtitle="Crea y publica" icon="upload" tint={['#1693A8','#0A3F55']} onPress={()=>router.push('/my-music')}/>
      <Quick title="Electrónica" subtitle="Catálogo musical" icon="wave" tint={['#12A58B','#0A4A42']} onPress={()=>router.push('/electronica')}/>
      {libPlaylists.slice(0,3).map((p,i)=><Quick key={p._id} title={p.nombre} subtitle={`${p.canciones?.length||0} canciones`} cover={p.portadaUrl} index={i+2}
        onPress={()=>router.push({pathname:'/playlist/[id]',params:{id:p._id}})}/>)}
    </View>

    <View style={[styles.hero,wide&&{minHeight:300}]}>
      <LinearGradient colors={['#0E5C57','#08262A','#050C0F']} locations={[0,.6,1]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <Image source={rose} resizeMode="cover" style={[StyleSheet.absoluteFillObject,{opacity:.16}]}/>
      <LinearGradient colors={['rgba(42,242,208,.30)','rgba(42,242,208,0)']} start={{x:0,y:1}} end={{x:.8,y:0}} style={StyleSheet.absoluteFill}/>
      <View style={styles.heroContent}>
        <View style={styles.kicker}><Icon name="star" size={12} color={c.aqua}/><Text style={styles.heroKicker}>{top?'NUEVO EN MUSICALG':'TU ESPACIO MUSICAL'}</Text></View>
        <Text style={styles.heroTitle} numberOfLines={3}>{top?top.nombre:'Tu próxima canción favorita te espera.'}</Text>
        <Text style={styles.heroSub}>{top?`${top.artistaNombre}${top.generoId?.nombre?' · '+top.generoId.nombre:''}${top.duracion?' · '+duration(top.duracion):''}`:'Explora los géneros y descubre las primeras publicaciones de la comunidad.'}</Text>
        <View style={styles.heroActions}>
          <GradientButton icon={top?'play':'search'} onPress={()=>top?play(top):router.push('/(tabs)/search')}>{top?'Escuchar ahora':'Explorar música'}</GradientButton>
          {!!top&&<IconButton name="heart" size={50} iconSize={21} active={liked} label="Añadir a favoritos" onPress={()=>toggleFavorite(top)}/>}
          {!!top&&<IconButton name="plus" size={50} iconSize={21} label="Añadir a una playlist" onPress={()=>openPicker(top)}/>}
        </View>
      </View>
      {wide&&top&&<View style={styles.heroCover}><Cover uri={top.portadaUrl} size={216}/></View>}
    </View>

    {!!local.count&&<Section title="Escucha tu electrónica" subtitle={`${local.count} MP3 seleccionados de tu laptop · Reproduce y sigue navegando`}
      onMore={()=>router.push('/(tabs)/search')}>
      <View style={wide&&styles.twoCol}>
        <View style={{flex:1,minWidth:0}}>{localTracks.slice(0,wide?3:6).map((item,i)=><LocalRow key={item.clave} item={item} index={i}/>)}</View>
        {wide&&<View style={{flex:1,minWidth:0}}>{localTracks.slice(3,6).map((item,i)=><LocalRow key={item.clave} item={item} index={i+3}/>)}</View>}
      </View>
    </Section>}
    <ErrorText message={error}/>
    {loading&&<ActivityIndicator style={{marginVertical:22}} color={c.aqua}/>}

    {!!recent.length&&<Section title="Escuchadas recientemente" onMore={()=>router.push({pathname:'/(tabs)/library',params:{tab:'recientes'}})}>
      <HorizontalRail>{recent.slice(0,10).map((song,i)=><SongTile key={song._id} song={song} index={i} onPlay={s=>play(s,recent)}/>)}</HorizontalRail>
    </Section>}

    <Section title="Nuevos lanzamientos" subtitle="Canciones publicadas en MusicAlg" onMore={()=>router.push('/(tabs)/search')}>
      {songs.length?<View style={[wide&&styles.twoCol]}>
        <View style={{flex:1,minWidth:0}}>{songs.slice(0,wide?4:6).map((song,i)=>
          <SongLine key={song._id} song={song} index={i} queue={songs} onError={setError}/>)}</View>
        {wide&&<View style={{flex:1,minWidth:0}}>{songs.slice(4,8).map((song,i)=>
          <SongLine key={song._id} song={song} index={i+4} queue={songs} onError={setError}/>)}</View>}
      </View>:!loading&&<EmptyPanel title="Aún no hay canciones publicadas" description="Cuando los creadores compartan su música y sea aprobada, la encontrarás aquí." button="Explorar géneros" onPress={()=>router.push('/(tabs)/search')}/>}
    </Section>

    {!!artists.length&&<Section title="Artistas en MusicAlg" subtitle="Abre un perfil para escuchar y seguir">
      <HorizontalRail>{artists.slice(0,12).map((a,i)=><ArtistCard key={a._id} artist={a} index={i}
        onPress={()=>router.push({pathname:'/artist/[id]',params:{id:a._id}})}/>)}</HorizontalRail>
    </Section>}

    {!!genres.length&&<Section title="Explora tus géneros" subtitle="Encuentra el estilo que va contigo" onMore={()=>router.push('/(tabs)/search')}>
      <Grid>{genres.slice(0,8).map((g,i)=><GenreTile key={g._id} genre={g} index={i}
        onPress={()=>router.push({pathname:'/(tabs)/search',params:{genre:g._id}})}/>)}</Grid>
    </Section>}

    {!!trending.length&&<Section title="Lo más escuchado" subtitle="Clasificación según reproducciones reales">
      <View style={[wide&&styles.twoCol]}>
        <View style={{flex:1,minWidth:0}}>{trending.slice(0,wide?3:6).map((song,i)=><SongLine key={song._id} song={song} index={i} numbered queue={trending} onError={setError}/>)}</View>
        {wide&&<View style={{flex:1,minWidth:0}}>{trending.slice(3,6).map((song,i)=><SongLine key={song._id} song={song} index={i+3} numbered queue={trending} onError={setError}/>)}</View>}
      </View>
    </Section>}

    {!!libPlaylists.length&&<Section title="Tus playlists" onMore={()=>router.push('/(tabs)/library')}>
      <HorizontalRail>{libPlaylists.slice(0,10).map((p,i)=><View key={p._id} style={styles.cardSlot}>
        <PlaylistTile playlist={p} index={i} onPress={()=>router.push({pathname:'/playlist/[id]',params:{id:p._id}})}/></View>)}</HorizontalRail>
    </Section>}
    {!!albums.length&&<Section title="Álbumes en MusicAlg" onMore={()=>router.push('/(tabs)/search')}>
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
  greeting:{fontSize:34,fontWeight:'900',color:c.ink,letterSpacing:-1.2},
  greetingSub:{color:ink.muted,fontSize:14,marginTop:6,marginBottom:24},
  quickGrid:{flexDirection:'row',flexWrap:'wrap',gap:12,marginBottom:28},
  quick:{flexGrow:1,flexBasis:'30%',minWidth:230,flexDirection:'row',alignItems:'center',gap:14,height:58,borderRadius:12,backgroundColor:'rgba(255,255,255,.06)',borderWidth:1,borderColor:'rgba(255,255,255,.05)',overflow:'hidden',paddingRight:12},
  quickIcon:{width:58,height:58,alignItems:'center',justifyContent:'center'},
  quickTitle:{color:c.ink,fontWeight:'900',fontSize:14},quickSub:{color:ink.muted,fontSize:11,marginTop:3},
  hero:{position:'relative',borderWidth:1,borderColor:'rgba(42,242,208,.28)',borderRadius:26,overflow:'hidden',minHeight:250,padding:30,marginBottom:34,justifyContent:'center',
    ...(web?{boxShadow:'0 22px 60px rgba(0,0,0,.5), 0 0 60px rgba(42,242,208,.08)'}:{})},
  heroContent:{maxWidth:640,zIndex:1,justifyContent:'center'},
  kicker:{flexDirection:'row',alignItems:'center',gap:7,alignSelf:'flex-start',paddingVertical:5,paddingHorizontal:12,borderRadius:14,backgroundColor:'rgba(42,242,208,.12)',borderWidth:1,borderColor:'rgba(42,242,208,.32)'},
  heroKicker:{fontSize:10,letterSpacing:2,color:c.aqua,fontWeight:'900'},
  heroTitle:{color:c.ink,fontSize:40,fontWeight:'900',letterSpacing:-1.6,marginTop:14,lineHeight:44,maxWidth:560},
  heroSub:{color:'#BFE0DA',fontSize:14,marginTop:10,marginBottom:22,lineHeight:22},
  heroActions:{flexDirection:'row',alignItems:'center',gap:12,flexWrap:'wrap'},
  heroCover:{position:'absolute',right:38,top:42,transform:[{rotate:'3deg'}],...(web?{boxShadow:'0 24px 60px rgba(0,0,0,.65)'}:{})},
  localSong:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,borderBottomWidth:1,borderColor:'rgba(42,242,208,.14)'},
  localInfo:{flex:1,minWidth:0,flexDirection:'row',gap:12,alignItems:'center'},
  localTitle:{fontSize:14,fontWeight:'900',color:c.ink},localArtist:{fontSize:11,color:ink.muted,marginTop:5},
  twoCol:{flexDirection:'row',gap:28},
  railTile:{width:178,padding:12,borderRadius:18,backgroundColor:'rgba(14,28,33,.72)',borderWidth:1,borderColor:'rgba(42,242,208,.09)'},
  tileFab:{position:'absolute',right:8,bottom:8},
  railTitle:{fontSize:14,fontWeight:'900',color:c.ink,marginTop:11},railMeta:{fontSize:12,color:ink.muted,marginTop:4},
  cardSlot:{width:178},
  creator:{flexDirection:'row',alignItems:'center',gap:16,padding:20,borderWidth:1,borderColor:'rgba(42,242,208,.3)',borderRadius:22,marginTop:6,marginBottom:5,overflow:'hidden',backgroundColor:'#08191B'},
  creatorIcon:{width:58,height:58,borderRadius:16,alignItems:'center',justifyContent:'center'},
  creatorTitle:{color:c.ink,fontWeight:'900',fontSize:17},creatorSub:{color:ink.muted,marginTop:6,fontSize:13,lineHeight:19}
});
