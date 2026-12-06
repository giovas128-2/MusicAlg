import React,{useEffect,useRef,useState} from 'react';
import {View,Text,TextInput,ScrollView,Pressable,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {router,usePathname} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useSession} from './session';
import {useMusicPlayer} from './player';
import {useLibrary} from './library';
import {request} from './api';
import {ShellContext} from './shell-context';
import {Cover,Hoverable,IconButton,PlayFab} from './design';
import Slider from './slider';
import Icon from './icons';
import {colors as c,gradients} from './theme';

const TABS=['/','/search','/library','/profile','/(tabs)'];
const BAR=86;
const fmt=s=>`${Math.floor((s||0)/60)}:${String(Math.floor((s||0)%60)).padStart(2,'0')}`;
const web=Platform.OS==='web';

export function Brand({size=1}){
  return <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
    <Icon name="wave" size={32*size} color={c.aqua} stroke={2.4}/>
    <Text style={{fontWeight:'900',fontSize:24*size,color:c.ink,letterSpacing:-.6}}>Music<Text style={{color:c.aqua}}>Alg</Text></Text>
  </View>;
}

// El reproductor compartido utiliza únicamente las grabaciones aprobadas de MusicAlg.
function useNowPlaying(){
  const player=useMusicPlayer();
  const song=player?.song;
  return {song,title:song?.nombre,artist:song?.artistaNombre,cover:song?.portadaUrl,
    playing:!!player?.status?.playing,time:player?.status?.currentTime||0,length:player?.status?.duration||song?.duracion||0,
    toggle:()=>player?.toggle(),next:()=>player?.next().catch(()=>{}),previous:()=>player?.previous().catch(()=>{}),
    seek:t=>player?.seek(t),shuffle:!!player?.shuffle,onShuffle:()=>player?.toggleShuffle(),
    repeat:player?.repeat||'off',onRepeat:()=>player?.cycleRepeat(),
    volume:player?.volume??1,setVolume:player?.setVolume,open:'/player'};
}

function Controls({m,size=1}){
  const idle=!m.title;
  return <View style={{flexDirection:'row',alignItems:'center',gap:size>1?18:14}}>
    <IconButton name="shuffle" size={34} iconSize={17} active={m.shuffle} onPress={m.onShuffle} label="Aleatorio" style={{borderWidth:0,backgroundColor:'transparent'}} color={m.shuffle?c.aqua:'#A4ADB8'}/>
    <IconButton name="prev" size={36} iconSize={19} onPress={m.previous} label="Anterior" style={{borderWidth:0,backgroundColor:'transparent'}}/>
    <PlayFab size={46} playing={m.playing} onPress={idle?undefined:m.toggle}/>
    <IconButton name="next" size={36} iconSize={19} onPress={m.next} label="Siguiente" style={{borderWidth:0,backgroundColor:'transparent'}}/>
    <View>
      <IconButton name="repeat" size={34} iconSize={17} active={m.repeat!=='off'} onPress={m.onRepeat} label="Repetir" style={{borderWidth:0,backgroundColor:'transparent'}} color={m.repeat!=='off'?c.aqua:'#A4ADB8'}/>
      {m.repeat==='one'&&<View pointerEvents="none" style={styles.repeatOne}><Text style={styles.repeatOneText}>1</Text></View>}
    </View>
  </View>;
}

function DesktopBar(){
  const m=useNowPlaying();
  const {favorites,toggleFavorite}=useLibrary();
  const {width}=useWindowDimensions();
  const [seeking,setSeeking]=useState(null);
  const idle=!m.title;
  const shown=seeking!=null?seeking*m.length:m.time;
  const liked=m.song&&favorites.has(String(m.song._id));
  return <View style={styles.bar}>
    <LinearGradient pointerEvents="none" colors={['rgba(42,242,208,.12)','rgba(42,242,208,0)']} start={{x:0,y:0}} end={{x:1,y:0}} style={StyleSheet.absoluteFill}/>
    <Hoverable disabled={idle} onPress={()=>router.push(m.open)} hoverStyle={{opacity:.85}} style={styles.barLeft}>
      {idle?<View style={styles.idleCover}><Icon name="music" size={24} color={c.aqua}/></View>:<Cover uri={m.cover} size={58}/>}
      <View style={{flex:1,minWidth:0}}>
        <Text numberOfLines={1} style={styles.barTitle}>{idle?'Nada en reproducción':m.title}</Text>
        <Text numberOfLines={1} style={styles.barArtist}>{idle?'Elige una canción para empezar':m.artist}</Text>
      </View>
    </Hoverable>
    {!!m.song&&<IconButton name="heart" size={36} iconSize={19} active={liked} onPress={()=>toggleFavorite(m.song)} label="Favorito" style={{borderWidth:0,backgroundColor:'transparent'}}/>}
    <View style={styles.barCenter}>
      <Controls m={m}/>
      <View style={styles.progressRow}>
        <Text style={styles.time}>{fmt(shown)}</Text>
        <Slider style={{flex:1}} value={m.time} max={m.length||1} disabled={idle||!m.length} label="Progreso"
          onSlide={x=>setSeeking(x)} onChange={x=>{setSeeking(null);m.seek(x*(m.length||0));}}/>
        <Text style={styles.time}>{fmt(m.length)}</Text>
      </View>
    </View>
    <View style={styles.barRight}>
      <IconButton name="queue" size={36} iconSize={18} onPress={()=>router.push(m.open)} label="Abrir reproductor" style={{borderWidth:0,backgroundColor:'transparent'}} color="#A4ADB8"/>
      {m.setVolume&&<>
        <IconButton name={m.volume===0?'mute':'volume'} size={36} iconSize={18} onPress={()=>m.setVolume(m.volume===0?1:0)} label="Silenciar" style={{borderWidth:0,backgroundColor:'transparent'}} color="#A4ADB8"/>
        {width>=1180&&<Slider style={{width:104}} value={m.volume} max={1} onChange={x=>m.setVolume(x)} onSlide={x=>m.setVolume(x)} label="Volumen"/>}
      </>}
      <IconButton name="expand" size={36} iconSize={17} onPress={()=>router.push(m.open)} disabled={idle} label="Pantalla completa" style={{borderWidth:0,backgroundColor:'transparent'}} color="#A4ADB8"/>
    </View>
  </View>;
}

function MiniBar({bottom}){
  const m=useNowPlaying();
  if(!m.title)return null;
  const pct=m.length?Math.min(100,m.time/m.length*100):0;
  return <View style={[styles.mini,{bottom}]}>
    <Hoverable onPress={()=>router.push(m.open)} style={{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:11}}>
      <Cover uri={m.cover} size={46}/>
      <View style={{flex:1,minWidth:0}}>
        <Text numberOfLines={1} style={styles.barTitle}>{m.title}</Text>
        <Text numberOfLines={1} style={styles.barArtist}>{m.artist}</Text>
      </View>
    </Hoverable>
    <IconButton name="prev" size={38} iconSize={18} onPress={m.previous} label="Anterior" style={{borderWidth:0,backgroundColor:'transparent'}}/>
    <PlayFab size={44} playing={m.playing} onPress={m.toggle}/>
    <IconButton name="next" size={38} iconSize={18} onPress={m.next} label="Siguiente" style={{borderWidth:0,backgroundColor:'transparent'}}/>
    <View pointerEvents="none" style={styles.miniTrack}><LinearGradient colors={gradients.aqua} start={{x:0,y:0}} end={{x:1,y:0}} style={{height:3,width:`${pct}%`}}/></View>
  </View>;
}

// Panel contextual de escritorio: toma datos del reproductor real, sin música de muestra.
function NowPlayingSide(){
  const m=useNowPlaying();
  const {favorites,toggleFavorite}=useLibrary();
  const liked=m.song&&favorites.has(String(m.song._id));
  return <View style={styles.nowPanel}>
    <View style={styles.nowHeader}>
      <View style={styles.nowHeaderAccent}/>
      <Text style={styles.nowHeaderTitle}>En reproducción</Text>
      <IconButton name="expand" size={34} iconSize={17} label="Abrir reproductor" onPress={()=>router.push('/player')}/>
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.nowScroll}>
      {m.song?<>
        <Hoverable onPress={()=>router.push({pathname:'/song/[id]',params:{id:m.song._id}})}
          accessibilityLabel={'Abrir '+m.title} hoverStyle={{opacity:.9}} style={styles.nowArtwork}>
          <Cover uri={m.cover} size="100%" style={{height:undefined,aspectRatio:1,borderRadius:17}}/>
        </Hoverable>
        <View style={styles.nowSongRow}>
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.nowTitle} numberOfLines={2}>{m.title}</Text>
            <Text style={styles.nowArtist} numberOfLines={2}>{m.artist}</Text>
          </View>
          <IconButton name="heart" size={38} iconSize={20} active={!!liked}
            label={liked?'Quitar de favoritos':'Guardar en favoritos'}
            onPress={()=>toggleFavorite(m.song)}/>
        </View>
        <View style={styles.nowDivider}/>
        <Text style={styles.nowEyebrow}>REPRODUCIENDO EN MUSICALG</Text>
        <Text style={styles.nowDescription}>Audio autorizado, reproducido desde el catálogo de MusicAlg.</Text>
        <View style={styles.nowControls}>
          <IconButton name="prev" size={42} iconSize={19} onPress={m.previous} label="Anterior"/>
          <PlayFab size={58} playing={m.playing} onPress={m.toggle}/>
          <IconButton name="next" size={42} iconSize={19} onPress={m.next} label="Siguiente"/>
        </View>
        <Hoverable onPress={()=>router.push({pathname:'/song/[id]',params:{id:m.song._id}})}
          hoverStyle={{borderColor:c.aqua,backgroundColor:'rgba(107,245,207,.11)'}} style={styles.nowLink}>
          <Icon name="music" size={18} color={c.aqua}/>
          <Text style={styles.nowLinkText}>Ver canción y código QR</Text>
          <Icon name="right" size={16} color={c.aqua}/>
        </Hoverable>
      </>:<>
        <View style={styles.nowEmptyArt}>
          <LinearGradient colors={['#283F47','#17282C','#15191E']} style={StyleSheet.absoluteFill}/>
          <Icon name="wave" size={78} color={c.aqua} stroke={1.2}/>
        </View>
        <Text style={styles.nowEmptyTitle}>Tu música, tu momento</Text>
        <Text style={styles.nowDescription}>Elige una canción publicada para verla aquí mientras escuchas.</Text>
        <Hoverable onPress={()=>router.push('/(tabs)/search')}
          hoverStyle={{backgroundColor:'rgba(107,245,207,.17)'}} style={styles.nowLink}>
          <Icon name="compass" size={18} color={c.aqua}/>
          <Text style={styles.nowLinkText}>Descubrir canciones</Text>
          <Icon name="right" size={16} color={c.aqua}/>
        </Hoverable>
      </>}
    </ScrollView>
  </View>;
}

function NavItem({icon,label,selected,onPress,badge}){
  return <Hoverable onPress={onPress} accessibilityState={{selected}} hoverStyle={!selected&&{backgroundColor:'rgba(255,255,255,.05)'}}
    style={[styles.navItem,selected&&styles.navItemOn]}>
    {selected&&<View style={styles.navAccent}/>}
    <Icon name={icon} size={20} color={selected?c.aqua:'#A8AFBA'}/>
    <Text style={[styles.navLabel,selected&&{color:c.ink}]}>{label}</Text>
    {!!badge&&<View style={styles.navBadge}><Text style={styles.navBadgeText}>{badge}</Text></View>}
  </Hoverable>;
}

function Sidebar({path}){
  const {user}=useSession();
  const {playlists,openCreate}=useLibrary();
  const is=(...list)=>list.includes(path);
  const here=p=>path.startsWith(p);
  return <View style={styles.sidebar}>
    <LinearGradient pointerEvents="none" colors={['rgba(42,242,208,.10)','rgba(42,242,208,0)']} style={[StyleSheet.absoluteFill,{height:300}]}/>
    <View style={styles.brandBlock}><Brand/><Text style={styles.brandCaption}>TU ESPACIO MUSICAL</Text></View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:12}}>
      <Text style={styles.caption}>EXPLORAR</Text>
      <NavItem icon="home" label="Inicio" selected={is('/','/(tabs)')} onPress={()=>router.navigate('/(tabs)')}/>
      <NavItem icon="compass" label="Descubrir" selected={is('/search')} onPress={()=>router.navigate('/(tabs)/search')}/>
      <View style={styles.divider}/>
      <Text style={styles.caption}>TU MÚSICA</Text>
      <NavItem icon="library" label="Mi biblioteca" selected={is('/library')} onPress={()=>router.navigate('/(tabs)/library')}/>
      <NavItem icon="heart" label="Favoritos" selected={is('/favorites')} onPress={()=>router.navigate('/favorites')}/>
      <NavItem icon="upload" label="Mis canciones" selected={is('/my-music')} onPress={()=>router.navigate('/my-music')}/>
      <NavItem icon="bell" label="Notificaciones" selected={is('/notifications')} onPress={()=>router.navigate('/notifications')}/>
      <View style={styles.divider}/>
      <View style={styles.libraryHeading}><Text style={styles.libraryTitle}>Tus playlists</Text>
        <IconButton name="plus" size={34} iconSize={19} onPress={openCreate} label="Crear playlist"/></View>
      {playlists.slice(0,8).map((p,i)=><Hoverable key={p._id} onPress={()=>router.navigate({pathname:'/playlist/[id]',params:{id:p._id}})}
        hoverStyle={{backgroundColor:'rgba(255,255,255,.05)'}} style={[styles.plRow,path===`/playlist/${p._id}`&&{backgroundColor:'rgba(42,242,208,.1)'}]}>
        <Cover uri={p.portadaUrl} size={38} index={i+2} style={{borderRadius:9}}/>
        <Text numberOfLines={1} style={styles.plName}>{p.nombre}</Text>
      </Hoverable>)}
      <Hoverable onPress={openCreate} hoverStyle={{backgroundColor:'rgba(255,255,255,.05)'}} style={styles.plRow}>
        <View style={styles.plAdd}><Icon name="plus" size={18} color={c.aqua}/></View>
        <Text style={[styles.plName,{color:c.aqua}]}>Crear playlist</Text>
      </Hoverable>
    </ScrollView>
    <Hoverable onPress={()=>router.navigate('/(tabs)/profile')} hoverStyle={{backgroundColor:'rgba(255,255,255,.06)'}} style={styles.identity}>
      <LinearGradient colors={gradients.aquaDeep} style={styles.avatar}><Text style={styles.avatarText}>{user?.nombre?.charAt(0)?.toUpperCase()||'M'}</Text></LinearGradient>
      <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={styles.userName}>{user?.nombre||'Usuario'}</Text><Text style={styles.userRole}>Oyente MusicAlg</Text></View>
      <Icon name="sliders" size={17} color="#A4ADB8"/>
    </Hoverable>
  </View>;
}

function TopBar({path,canTogglePlayer,onTogglePlayer,playerPanelOpen}){
  const {user,token,signOut}=useSession();
  const [text,setText]=useState('');
  const [menu,setMenu]=useState(false);
  const [unread,setUnread]=useState(0);
  const timer=useRef(null);
  useEffect(()=>{
    if(!token)return;
    let alive=true;
    request('/me/notifications',{token}).then(list=>{if(alive)setUnread((list||[]).filter(n=>!n.leida).length);}).catch(()=>{});
    return()=>{alive=false;};
  },[token,path]);
  const go=value=>{
    clearTimeout(timer.current);
    const q=value.trim();
    if(q||path==='/search')router.navigate({pathname:'/(tabs)/search',params:{q}});
  };
  const change=value=>{
    setText(value);clearTimeout(timer.current);
    timer.current=setTimeout(()=>go(value),500);
  };
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const logout=async()=>{setMenu(false);await signOut();router.replace('/login');};
  return <View style={styles.top}>
    <View style={{flexDirection:'row',gap:8}}>
      <IconButton name="left" size={38} iconSize={18} onPress={()=>router.canGoBack()&&router.back()} label="Atrás"/>
      <IconButton name="home" size={38} iconSize={18} onPress={()=>router.navigate('/(tabs)')} label="Inicio" style={{opacity:.9}}/>
    </View>
    <View style={styles.search}>
      <Icon name="search" size={18} color="#A4ADB8"/>
      <TextInput value={text} onChangeText={change} onSubmitEditing={()=>go(text)} returnKeyType="search"
        placeholder="¿Qué quieres escuchar hoy?" placeholderTextColor="#A4ADB8" accessibilityLabel="Buscar"
        style={[styles.searchInput,web&&{outlineStyle:'none'}]}/>
      {!!text&&<Hoverable onPress={()=>{setText('');clearTimeout(timer.current);if(path==='/search')go('');}} accessibilityLabel="Borrar búsqueda"><Icon name="close" size={16} color="#A4ADB8"/></Hoverable>}
    </View>
    <View style={{flex:1}}/>
    {canTogglePlayer&&<IconButton name="music" size={38} iconSize={19} label={playerPanelOpen?'Ocultar panel de reproducción':'Mostrar panel de reproducción'}
      onPress={onTogglePlayer} active={playerPanelOpen}/>}
    <View>
      <IconButton name="bell" size={42} iconSize={19} onPress={()=>router.navigate('/notifications')} label="Notificaciones"/>
      {unread>0&&<View pointerEvents="none" style={styles.dot}/>}
    </View>
    <View style={{zIndex:60}}>
      <Hoverable onPress={()=>setMenu(v=>!v)} accessibilityLabel="Menú de cuenta" hoverStyle={{borderColor:c.aqua}} style={styles.account}>
        <LinearGradient colors={gradients.aquaDeep} style={styles.accountAvatar}><Text style={styles.avatarText}>{user?.nombre?.charAt(0)?.toUpperCase()||'M'}</Text></LinearGradient>
        <Icon name="down" size={16} color={c.ink}/>
      </Hoverable>
      {menu&&<Pressable accessibilityLabel="Cerrar menú" onPress={()=>setMenu(false)} style={{position:'fixed',top:0,left:0,right:0,bottom:0,zIndex:0}}/>}
      {menu&&<View style={[styles.menu,{zIndex:2}]}>
        <Text numberOfLines={1} style={styles.menuName}>{user?.nombre}</Text><Text numberOfLines={1} style={styles.menuMail}>{user?.correo}</Text>
        <View style={styles.menuLine}/>
        {[['user','Perfil',()=>router.navigate('/(tabs)/profile')],['sliders','Configuración',()=>router.navigate('/settings')],['upload','Mis canciones',()=>router.navigate('/my-music')]].map(([icon,label,fn])=>
          <Hoverable key={label} onPress={()=>{setMenu(false);fn();}} hoverStyle={{backgroundColor:'rgba(42,242,208,.1)'}} style={styles.menuItem}>
            <Icon name={icon} size={17} color={c.aqua}/><Text style={styles.menuText}>{label}</Text></Hoverable>)}
        <View style={styles.menuLine}/>
        <Hoverable onPress={logout} hoverStyle={{backgroundColor:'rgba(255,129,148,.12)'}} style={styles.menuItem}><Icon name="logout" size={17} color="#FF9BAB"/><Text style={[styles.menuText,{color:'#FFB3C0'}]}>Cerrar sesión</Text></Hoverable>
      </View>}
    </View>
  </View>;
}

// Marco de la aplicación: en escritorio muestra barra lateral, buscador superior y reproductor inferior
// (como Spotify); en el móvil muestra el minirreproductor flotante.
export default function AppShell({children}){
  const {width}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const {token,user,ready}=useSession();
  const path=usePathname();
  const [playerPanelOpen,setPlayerPanelOpen]=useState(true);
  const listener=ready&&!!token&&user?.rol==='usuario'&&path!=='/login'&&!path.startsWith('/admin');
  const desktop=Platform.OS==='web'&&width>=1000;
  if(!listener)return <ShellContext.Provider value={{desktop:false}}>{children}</ShellContext.Provider>;
  const canTogglePlayer=width>=1460;
  if(desktop)return <ShellContext.Provider value={{desktop:true}}>
    <View style={styles.frame}>
      <View style={{flex:1,flexDirection:'row',minHeight:0}}>
        <Sidebar path={path}/>
        <View style={styles.mainPanel}><TopBar path={path} canTogglePlayer={canTogglePlayer}
          playerPanelOpen={playerPanelOpen} onTogglePlayer={()=>setPlayerPanelOpen(open=>!open)}/>
          <View style={{flex:1,minHeight:0}}>{children}</View></View>
        {canTogglePlayer&&playerPanelOpen&&<NowPlayingSide/>}
      </View>
      <DesktopBar/>
    </View>
  </ShellContext.Provider>;
  const onTabs=TABS.includes(path);
  const bottom=(onTabs?68+insets.bottom:Math.max(8,insets.bottom))+8;
  return <ShellContext.Provider value={{desktop:false}}><View style={{flex:1}}>{children}<MiniBar bottom={bottom}/></View></ShellContext.Provider>;
}

const styles=StyleSheet.create({
  frame:{flex:1,backgroundColor:'#08090B',padding:8,gap:8},
  mainPanel:{flex:1,minWidth:0,backgroundColor:'#111316',borderRadius:19,overflow:'hidden',borderWidth:1,borderColor:'rgba(255,255,255,.035)'},
  sidebar:{width:260,backgroundColor:'#111315',borderRadius:18,paddingTop:25,paddingHorizontal:14,paddingBottom:14,marginRight:8,borderWidth:1,borderColor:'rgba(255,255,255,.045)'},
  brandBlock:{marginBottom:28,paddingHorizontal:8},brandCaption:{marginTop:8,marginLeft:41,fontSize:10,letterSpacing:2.2,color:'#899E9B',fontWeight:'800'},
  caption:{fontSize:11,letterSpacing:1.9,color:'#8EA7A3',fontWeight:'900',marginBottom:10,marginTop:4,paddingLeft:10},
  libraryHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingLeft:10,marginBottom:6},
  libraryTitle:{color:c.ink,fontWeight:'900',fontSize:15},
  navItem:{flexDirection:'row',alignItems:'center',gap:14,minHeight:45,paddingHorizontal:12,borderRadius:12,marginBottom:3,overflow:'hidden'},
  navItemOn:{backgroundColor:'rgba(107,245,207,.13)',borderWidth:1,borderColor:'rgba(107,245,207,.28)'},
  navAccent:{position:'absolute',left:0,top:9,bottom:9,width:3,borderRadius:3,backgroundColor:c.aqua},
  navLabel:{color:'#C4CAD2',fontWeight:'800',fontSize:14,flex:1},
  navBadge:{minWidth:20,height:20,borderRadius:10,backgroundColor:c.aqua,alignItems:'center',justifyContent:'center',paddingHorizontal:5},navBadgeText:{color:'#00302A',fontSize:12,fontWeight:'900'},
  divider:{height:1,backgroundColor:'rgba(255,255,255,.07)',marginVertical:16,marginHorizontal:8},
  plRow:{flexDirection:'row',alignItems:'center',gap:12,padding:7,paddingHorizontal:9,borderRadius:12,marginBottom:2},
  plName:{color:'#DCE1E8',fontWeight:'700',fontSize:14,flex:1},
  plAdd:{width:38,height:38,borderRadius:10,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(42,242,208,.35)',borderStyle:'dashed',backgroundColor:'rgba(42,242,208,.06)'},
  identity:{flexDirection:'row',alignItems:'center',gap:11,padding:10,borderRadius:14,borderWidth:1,borderColor:'rgba(42,242,208,.14)',backgroundColor:'rgba(255,255,255,.025)',marginTop:8},
  avatar:{width:38,height:38,borderRadius:19,alignItems:'center',justifyContent:'center'},avatarText:{color:'#00302A',fontWeight:'900',fontSize:16},
  userName:{color:c.ink,fontWeight:'900',fontSize:14},userRole:{color:'#A4ADB8',fontSize:12,marginTop:2},
  top:{height:72,flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:22,zIndex:30,backgroundColor:'#15171B',borderBottomWidth:1,borderBottomColor:'rgba(255,255,255,.04)'},
  search:{flexDirection:'row',alignItems:'center',gap:12,flex:1,minWidth:180,maxWidth:570,height:47,paddingHorizontal:18,borderRadius:24,backgroundColor:'#25282C',borderWidth:1,borderColor:'rgba(255,255,255,.08)'},
  searchInput:{flex:1,color:c.ink,fontSize:14,height:44},
  dot:{position:'absolute',top:8,right:9,width:9,height:9,borderRadius:5,backgroundColor:'#FF5C7A',borderWidth:2,borderColor:'#101214'},
  account:{flexDirection:'row',alignItems:'center',gap:6,padding:4,paddingRight:10,borderRadius:24,borderWidth:1,borderColor:'rgba(42,242,208,.22)',backgroundColor:'rgba(255,255,255,.04)'},
  accountAvatar:{width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center'},
  menu:{position:'absolute',top:52,right:0,width:236,padding:8,borderRadius:16,backgroundColor:'#1A1E23',borderWidth:1,borderColor:'rgba(42,242,208,.3)',
    ...Platform.select({web:{boxShadow:'0 20px 50px rgba(0,0,0,.65)'},default:{elevation:12}})},
  menuName:{color:c.ink,fontWeight:'900',fontSize:14,paddingHorizontal:10,paddingTop:8},menuMail:{color:'#A4ADB8',fontSize:12,paddingHorizontal:10,paddingBottom:8,marginTop:2},
  menuLine:{height:1,backgroundColor:'rgba(255,255,255,.08)',marginVertical:6},
  menuItem:{flexDirection:'row',alignItems:'center',gap:12,padding:11,borderRadius:10},menuText:{color:c.ink,fontWeight:'800',fontSize:14},
  bar:{borderRadius:16,height:BAR,flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:20,backgroundColor:'#16191C',borderTopWidth:1,borderTopColor:'rgba(255,255,255,.08)',overflow:'hidden',
    ...(web?{boxShadow:'0 -12px 40px rgba(0,0,0,.5)'}:{})},
  barLeft:{flexDirection:'row',alignItems:'center',gap:14,width:'28%',minWidth:160},
  idleCover:{width:58,height:58,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(42,242,208,.08)',borderWidth:1,borderColor:'rgba(42,242,208,.2)'},
  barTitle:{color:c.ink,fontWeight:'900',fontSize:14.5},barArtist:{color:'#A8AFBA',fontSize:14,marginTop:4},
  barCenter:{flex:1,alignItems:'center',gap:2,minWidth:0},
  progressRow:{flexDirection:'row',alignItems:'center',gap:12,width:'100%',maxWidth:640},
  time:{color:'#A8AFBA',fontSize:12,width:38,textAlign:'center',fontVariant:['tabular-nums']},
  barRight:{flexDirection:'row',alignItems:'center',justifyContent:'flex-end',gap:4,width:'22%',minWidth:110},
  repeatOne:{position:'absolute',right:1,top:3,width:13,height:13,borderRadius:7,backgroundColor:c.aqua,alignItems:'center',justifyContent:'center'},
  repeatOneText:{color:'#00302A',fontSize:8,fontWeight:'900'},
  mini:{position:'absolute',left:10,right:10,minHeight:64,flexDirection:'row',alignItems:'center',gap:4,paddingVertical:8,paddingLeft:9,paddingRight:6,borderRadius:18,backgroundColor:'#242D31',borderWidth:1,borderColor:'rgba(42,242,208,.4)',overflow:'hidden',
    ...Platform.select({web:{boxShadow:'0 12px 34px rgba(0,0,0,.55)'},default:{elevation:8}})},
  miniTrack:{position:'absolute',left:0,right:0,bottom:0,height:3,backgroundColor:'rgba(255,255,255,.1)'},
  nowPanel:{width:302,marginLeft:8,backgroundColor:'#16191C',borderRadius:19,borderWidth:1,borderColor:'rgba(255,255,255,.055)',overflow:'hidden'},
  nowHeader:{height:63,paddingHorizontal:18,flexDirection:'row',alignItems:'center',gap:10,borderBottomWidth:1,borderBottomColor:'rgba(255,255,255,.06)'},
  nowHeaderAccent:{width:4,height:21,borderRadius:4,backgroundColor:c.aqua},
  nowHeaderTitle:{color:c.ink,fontSize:15,fontWeight:'900',flex:1},
  nowScroll:{padding:18,paddingBottom:32},
  nowArtwork:{borderRadius:18,overflow:'hidden',borderWidth:1,borderColor:'rgba(255,255,255,.09)'},
  nowSongRow:{flexDirection:'row',alignItems:'center',gap:8,marginTop:17},
  nowTitle:{fontSize:21,color:c.ink,fontWeight:'900',letterSpacing:-.5},
  nowArtist:{color:'#AFBEBB',fontSize:14,marginTop:6},
  nowDivider:{height:1,backgroundColor:'rgba(255,255,255,.08)',marginVertical:23},
  nowEyebrow:{fontSize:10,color:c.aqua,fontWeight:'900',letterSpacing:1.4},
  nowDescription:{fontSize:13,color:'#A6B4B4',lineHeight:20,marginTop:10},
  nowControls:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:23,marginTop:23,marginBottom:10},
  nowLink:{flexDirection:'row',alignItems:'center',gap:9,padding:13,borderWidth:1,borderColor:'rgba(107,245,207,.22)',borderRadius:14,backgroundColor:'rgba(107,245,207,.06)',marginTop:18},
  nowLinkText:{color:c.ink,fontSize:13,fontWeight:'800',flex:1},
  nowEmptyArt:{aspectRatio:1,backgroundColor:'#1B2B30',borderRadius:19,overflow:'hidden',alignItems:'center',justifyContent:'center'},
  nowEmptyTitle:{color:c.ink,fontWeight:'900',fontSize:20,marginTop:24,letterSpacing:-.4}
});

