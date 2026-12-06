import React,{useEffect,useRef,useState} from 'react';
import {View,Text,Image,TouchableOpacity,Pressable,ScrollView,Animated,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {colors as c,gradients} from './theme';
import {useMusicPlayer} from './player';
import {useLibrary} from './library';
import {useSettings} from './settings';
import Icon from './icons';
import {API_URL} from './api';
import {useReducedMotion} from './motion';

export const ink={bg:'#101214',panel:'#191C20',panelAlt:'#23272D',border:'#30353C',muted:'#A8AFBA',aqua:c.aqua,white:'#F7F8FA'};
export const duration=n=>`${Math.floor((Number(n)||0)/60)}:${String(Math.floor((Number(n)||0)%60)).padStart(2,'0')}`;
export const getArtist=a=>a?.nombreArtistico||a?.artistaNombre||a?.nombre||'Artista';
export const artColors=['#7860AD','#B05C4A','#267667','#446BA7','#9E5482','#8A6D37'];
// Distinct colors help recognize genres, playlists and missing artwork.
export const coverPairs=[['#7056A4','#33234E'],['#BA624D','#572D32'],['#278574','#133A38'],['#456CA7','#203551'],['#A34F80','#49263F'],['#9B783C','#443725']];
const sameId=(a,b)=>!!a&&!!b&&String(a._id)===String(b._id);
const web=Platform.OS==='web';
const smooth=web?{transitionProperty:'transform, background-color, border-color, opacity, box-shadow',transitionDuration:'160ms'}:null;
const glyphs={'♫':'music','♬':'music','⌕':'search','♡':'heart','▣':'disc','♙':'user','♧':'bell','▥':'library'};

// Pressable con estado «hover» (solo web): efectos de elevación, brillo y resaltado.
export function Hoverable({children,style,hoverStyle,pressedStyle,onPress,onFocus,onBlur,disabled,...rest}){
  const [focused,setFocused]=useState(false);
  const reduced=useReducedMotion();
  return <Pressable accessibilityRole="button" {...rest} disabled={disabled}
    accessibilityState={{...rest.accessibilityState,disabled:!!disabled}}
    onPress={event=>{event.stopPropagation?.();onPress?.(event);}}
    onFocus={event=>{setFocused(true);onFocus?.(event);}} onBlur={event=>{setFocused(false);onBlur?.(event);}}
    style={state=>[typeof style==='function'?style(state):style,!reduced&&smooth,
      !disabled&&(state.hovered||focused)&&hoverStyle,
      web&&focused&&{outlineStyle:'solid',outlineColor:c.aqua,outlineWidth:2,outlineOffset:3},
      state.pressed&&(pressedStyle||{opacity:.82}),disabled&&{opacity:.45}]}>
    {state=>typeof children==='function'?children({...state,focused}):children}
  </Pressable>;
}

export function mediaUrl(uri){
  return typeof uri==='string'&&uri.startsWith('/api/')?`${API_URL.replace(/\/api\/?$/,'')}${uri}`:uri;
}

export function Cover({uri,size=84,shape='square',index=0,style}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[uri]);
  const round=shape==='circle'?999:12;
  const [from,to]=coverPairs[Math.abs(index)%coverPairs.length];
  const glyph=typeof size==='number'?Math.max(18,size*.28):38;
  // Las portadas de usuarios usan rutas relativas: cambian de servidor sin romper las canciones guardadas.
  const imageUri=mediaUrl(uri);
  return <View style={[{width:size,height:size,borderRadius:round,overflow:'hidden',backgroundColor:from,alignItems:'center',justifyContent:'center'},style]}>
    <LinearGradient colors={[from,to]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFillObject}/>
    <View pointerEvents="none" style={{position:'absolute',width:'85%',height:'85%',borderRadius:999,borderWidth:1,borderColor:'rgba(255,255,255,.16)',transform:[{translateX:28},{translateY:20}]}}/>
    <View pointerEvents="none" style={{position:'absolute',width:'62%',height:'62%',borderRadius:999,borderWidth:1,borderColor:'rgba(255,255,255,.12)',transform:[{translateX:28},{translateY:20}]}}/>
    <Icon name="wave" size={glyph} color="rgba(255,255,255,.85)" stroke={1.6}/>
    {!!imageUri&&!failed&&<Image source={{uri:imageUri}} onError={()=>setFailed(true)} style={StyleSheet.absoluteFillObject} resizeMode="cover"/>}
  </View>;
}
// Cuadro identificador de artista. Mantiene las proporciones de logos horizontales o verticales.
export function ArtistLogo({uri,size=86,style}){
  return <View style={[{width:size,height:size,backgroundColor:'#061416',borderRadius:14,borderWidth:1,borderColor:'#2C6D61',padding:6,overflow:'hidden',alignItems:'center',justifyContent:'center'},style]}>
    {uri?<Image source={{uri:mediaUrl(uri)}} resizeMode="contain" style={{width:'100%',height:'100%'}}/>:<Icon name="music" size={size*.4} color={c.aqua}/>}
  </View>;
}

// ---------- Botones ----------
export function GradientButton({children,onPress,icon,disabled,small=false,style,label}){
  return <Hoverable onPress={onPress} disabled={disabled} accessibilityLabel={label}
    hoverStyle={{transform:[{scale:1.035}]}} style={[{opacity:disabled?.5:1},style]}>
    <LinearGradient colors={gradients.aqua} start={{x:0,y:0}} end={{x:1,y:1}} style={[styles.gBtn,small&&styles.gBtnSmall]}>
      {!!icon&&<Icon name={icon} size={small?15:18} color="#00322B"/>}
      <Text style={[styles.gBtnText,small&&{fontSize:14}]}>{children}</Text>
    </LinearGradient>
  </Hoverable>;
}
export function OutlineButton({children,onPress,icon,active,disabled,small=false,style,label}){
  return <Hoverable onPress={onPress} disabled={disabled} accessibilityLabel={label}
    hoverStyle={{borderColor:c.aqua,backgroundColor:'rgba(42,242,208,.10)'}}
    style={[styles.oBtn,small&&styles.gBtnSmall,active&&{borderColor:c.aqua,backgroundColor:'rgba(42,242,208,.14)'},{opacity:disabled?.5:1},style]}>
    {!!icon&&<Icon name={icon} size={small?15:18} color={c.aqua}/>}
    <Text style={[styles.oBtnText,small&&{fontSize:14}]}>{children}</Text>
  </Hoverable>;
}
export function IconButton({name,onPress,active,size=40,iconSize=20,label,style,color,disabled=false}){
  return <Hoverable onPress={onPress} disabled={disabled} accessibilityState={{selected:!!active}} accessibilityLabel={label}
    hoverStyle={{backgroundColor:'rgba(42,242,208,.14)',transform:[{scale:1.06}]}}
    style={[{width:size,height:size,borderRadius:size/2,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:active?c.aqua:'#353C44',backgroundColor:active?'rgba(42,242,208,.14)':'rgba(255,255,255,.03)'},style]}>
    <Icon name={name} size={iconSize} color={color||(active?c.aqua:c.ink)} fill={active&&name==='heart'?true:undefined}/>
  </Hoverable>;
}
export function PlayFab({size=44,playing=false,onPress,label,style,disabled=false}){
  return <Hoverable onPress={onPress} disabled={disabled||!onPress} accessibilityLabel={label||(playing?'Pausar':'Reproducir')} hoverStyle={{transform:[{scale:1.08}]}} style={style}>
    <LinearGradient colors={gradients.aqua} start={{x:0,y:0}} end={{x:1,y:1}}
      style={{width:size,height:size,borderRadius:size/2,alignItems:'center',justifyContent:'center',
        ...(web?{boxShadow:'0 6px 22px rgba(42,242,208,.38)'}:{elevation:5})}}>
      <Icon name={playing?'pause':'play'} size={size*.44} color="#00302A"/>
    </LinearGradient>
  </Hoverable>;
}

// Barras animadas que indican la canción en reproducción.
export function Equalizer({playing=true,color=c.aqua,size=16}){
  const reduced=useReducedMotion();
  const bars=useRef([new Animated.Value(.5),new Animated.Value(.9),new Animated.Value(.35)]).current;
  useEffect(()=>{
    if(!playing||reduced){bars.forEach(b=>b.setValue(.45));return;}
    const loops=bars.map((b,i)=>Animated.loop(Animated.sequence([
      Animated.timing(b,{toValue:1,duration:360+i*130,useNativeDriver:false}),
      Animated.timing(b,{toValue:.22,duration:330+i*100,useNativeDriver:false})])));
    loops.forEach(l=>l.start());
    return()=>loops.forEach(l=>l.stop());
  },[playing,reduced,bars]);
  return <View style={{height:size,width:size,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between'}}>
    {bars.map((b,i)=><Animated.View key={i} style={{width:size/4,borderRadius:2,backgroundColor:color,height:b.interpolate({inputRange:[0,1],outputRange:[2,size]})}}/>)}
  </View>;
}

// ---------- Títulos y secciones ----------
export function PageTitle({eyebrow,title,subtitle,action,actionLabel}){
  return <View style={styles.pageTitle}>
    {!!eyebrow&&<View style={styles.eyebrowChip}><View style={styles.eyebrowDot}/><Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text></View>}
    <View style={styles.titleRow}><Text style={styles.pageTitleText}>{title}</Text>
      {!!action&&<TouchableOpacity onPress={action} accessibilityRole="button"><Text style={styles.link}>{actionLabel||'Ver todo'}</Text></TouchableOpacity>}
    </View>
    {!!subtitle&&<Text style={styles.subtitle}>{subtitle}</Text>}
  </View>;
}
export function Section({title,subtitle,more,onMore,children}){
  return <View style={styles.section}>
    <View style={styles.sectionHead}><View style={{flex:1,minWidth:0}}><Text style={styles.sectionTitle}>{title}</Text>
      {!!subtitle&&<Text style={styles.subtitle}>{subtitle}</Text>}</View>
      {!!onMore&&<Hoverable onPress={onMore} hoverStyle={{opacity:.75}} style={{flexDirection:'row',alignItems:'center',gap:3}}><Text style={styles.link}>{more||'Ver todo'}</Text><Icon name="right" size={15} color={c.aqua}/></Hoverable>}
    </View>
    {children}
  </View>;
}
export function EmptyPanel({icon='♫',title='Todavía no hay contenido',description,button,onPress}){
  return <View style={styles.empty}>
    <LinearGradient colors={['rgba(42,242,208,.16)','rgba(42,242,208,.03)']} style={styles.emptyIcon}>
      <Icon name={glyphs[icon]||'music'} size={28} color={c.aqua}/>
    </LinearGradient>
    <Text style={styles.emptyTitle}>{title}</Text>
    {!!description&&<Text style={styles.emptyDesc}>{description}</Text>}
    {!!button&&<GradientButton small onPress={onPress} style={{marginTop:18}}>{button}</GradientButton>}
  </View>;
}
export function Pill({label,active,onPress,icon}){
  return <Hoverable accessibilityState={{selected:!!active}} onPress={onPress}
    hoverStyle={!active&&{backgroundColor:'#193137',borderColor:'#2E6B66'}}
    style={[styles.pill,active&&styles.pillActive]}>
    {!!icon&&<Icon name={icon} size={15} color={active?'#00332B':c.ink}/>}
    <Text style={[styles.pillText,active&&styles.pillTextActive]}>{label}</Text>
  </Hoverable>;
}
export function ErrorText({message}){
  if(!message)return null;
  return <View style={styles.error}><Icon name="info" size={16} color="#FFB3C0"/><Text style={styles.errorText}>{message}</Text></View>;
}
export function Badge({children,tone='aqua'}){
  const palette=tone==='warn'?{bg:'rgba(255,196,87,.12)',bd:'rgba(255,196,87,.4)',fg:'#FFD98A'}:
    tone==='danger'?{bg:'rgba(255,129,148,.12)',bd:'rgba(255,129,148,.4)',fg:'#FFB3C0'}:
    tone==='muted'?{bg:'rgba(255,255,255,.05)',bd:'rgba(255,255,255,.14)',fg:'#B9CFCB'}:
    {bg:'rgba(42,242,208,.12)',bd:'rgba(42,242,208,.38)',fg:c.aqua};
  return <View style={{alignSelf:'flex-start',paddingHorizontal:10,paddingVertical:4,borderRadius:12,backgroundColor:palette.bg,borderWidth:1,borderColor:palette.bd}}>
    <Text style={{color:palette.fg,fontSize:12,fontWeight:'900',letterSpacing:.6}}>{String(children).toUpperCase()}</Text></View>;
}

// Encabezado degradado reutilizable (álbum, playlist, canción, perfil…).
export function Hero({eyebrow,title,subtitle,meta,cover,coverNode,tint=0,wide,round=false,children}){
  const [from]=coverPairs[tint%coverPairs.length];
  return <View style={styles.hero}>
    <LinearGradient colors={[from,'#071518','#101214']} locations={[0,.62,1]} start={{x:0,y:0}} end={{x:.8,y:1}} style={StyleSheet.absoluteFill}/>
    
    <LinearGradient colors={['rgba(42,242,208,.22)','rgba(42,242,208,0)']} start={{x:0,y:0}} end={{x:.7,y:.7}} style={StyleSheet.absoluteFill}/>
    <View style={[styles.heroRow,wide&&{flexDirection:'row',alignItems:'flex-end'}]}>
      {coverNode||(!!cover&&<View style={styles.heroCover}>{cover}</View>)}
      <View style={{flex:1,minWidth:0,alignSelf:wide?'flex-end':'stretch'}}>
        {!!eyebrow&&<Text style={styles.heroEyebrow}>{eyebrow.toUpperCase()}</Text>}
        <Text style={[styles.heroTitle,wide&&{fontSize:50,lineHeight:54}]} numberOfLines={3}>{title}</Text>
        {!!subtitle&&<Text style={styles.heroSub}>{subtitle}</Text>}
        {!!meta&&<Text style={styles.heroMeta}>{meta}</Text>}
        {children}
      </View>
    </View>
  </View>;
}

// ---------- Filas y tarjetas ----------
export function SongLine({song,index=0,onError,right,compact=false,queue,numbered=false}){
  const {playSong,song:current,status,toggle}=useMusicPlayer();
  const {favorites,toggleFavorite,openPicker}=useLibrary();
  const {settings}=useSettings();
  const {width}=useWindowDimensions();
  if(settings.hideExplicit&&song.clasificacion==='explicita')return null;
  const isCurrent=sameId(current,song),playing=isCurrent&&!!status?.playing;
  const dense=compact||settings.compactRows,narrow=width<560;
  const liked=favorites.has(String(song._id));
  const play=async()=>{
    if(isCurrent){toggle();return;}
    try{await playSong(song,queue);}catch(e){onError?.(e.message);}
  };
  // La fila es un View: el botón para reproducir, favoritos y playlist son hermanos.
  // Evita el DOM inválido <button> dentro de <button> de React Native Web.
  return <View style={[styles.songLine,dense&&{minHeight:60,paddingVertical:6},isCurrent&&{backgroundColor:'rgba(42,242,208,.09)'}]}>
    <Hoverable onPress={play} accessibilityLabel={`Reproducir ${song.nombre}`}
      hoverStyle={{backgroundColor:'rgba(42,242,208,.07)'}} style={styles.songMainButton}>
      {({hovered})=><>
        {(numbered||!narrow)&&<View style={styles.songIndex}>
          {isCurrent?<Equalizer playing={playing} size={15}/>:hovered?<Icon name="play" size={15} color={c.ink}/>:
            <Text style={styles.songNumber}>{numbered?index+1:'♪'}</Text>}
        </View>}
        <Cover uri={song.portadaUrl} size={dense?42:52} index={index}/>
        <View style={styles.songText}>
          <Text numberOfLines={1} style={[styles.songTitle,isCurrent&&{color:c.aqua}]}>{song.nombre}</Text>
          <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:4}}>
            {song.clasificacion==='explicita'&&<View style={styles.explicit}><Text style={styles.explicitText}>E</Text></View>}
            <Text numberOfLines={1} style={[styles.songMeta,{flexShrink:1}]}>{song.artistaNombre||'Artista'}{song.generoId?.nombre?' · '+song.generoId.nombre:''}</Text>
          </View>
        </View>
      </>}
    </Hoverable>
    <Hoverable onPress={()=>toggleFavorite(song)} accessibilityLabel={liked?'Quitar de favoritos':'Añadir a favoritos'} hoverStyle={{transform:[{scale:1.15}]}} style={styles.rowIcon}>
      <Icon name="heart" size={19} color={liked?c.aqua:'#A4ADB8'} fill={liked}/>
    </Hoverable>
    {!!song.duracion&&!narrow&&<Text style={styles.duration}>{duration(song.duracion)}</Text>}
    {!narrow&&<Hoverable onPress={()=>openPicker(song)} accessibilityLabel="Añadir a una playlist" hoverStyle={{transform:[{scale:1.15}]}} style={styles.rowIcon}>
      <Icon name="plus" size={19} color="#A4ADB8"/>
    </Hoverable>}
    {right||<PlayFab size={36} playing={playing} onPress={play} label={`${playing?'Pausar':'Reproducir'} ${song.nombre}`}/>}
  </View>;
}

const tileHover={backgroundColor:'#292E35',borderColor:'#48535B',transform:[{translateY:-4}],...(web?{boxShadow:'0 16px 36px rgba(0,0,0,.5), 0 0 0 1px rgba(42,242,208,.18)'}:{})};
function TileCover({children,hovered,onPlay}){
  return <View style={{position:'relative'}}>
    {children}
    {web&&<View pointerEvents="none" style={[styles.tileFab,{opacity:hovered?1:0,transform:[{translateY:hovered?0:8}]},smooth]}>
      <LinearGradient colors={gradients.aqua} style={styles.tileFabInner}><Icon name="play" size={18} color="#00302A"/></LinearGradient>
    </View>}
  </View>;
}
export function AlbumTile({album,index=0,onPress}){
  const name=album.nombre||'Álbum';
  return <Hoverable onPress={onPress} hoverStyle={tileHover} style={styles.tile} accessibilityLabel={`Abrir ${name}`}>
    {({hovered,focused})=><>
      <TileCover hovered={hovered||focused}><Cover uri={album.portadaUrl} size="100%" style={{aspectRatio:1,height:undefined}} index={index}/></TileCover>
      <Text numberOfLines={1} style={styles.tileTitle}>{name}</Text>
      <Text numberOfLines={1} style={styles.tileMeta}>{getArtist(album.artistaId)}</Text>
      <Text numberOfLines={1} style={styles.tileType}>{album.tipo==='sencillo'?'Sencillo':album.tipo==='ep'?'EP':'Álbum'}{album.anio?' · '+album.anio:''}{album.origen==='referencia'?' · Ficha':''}</Text>
    </>}
  </Hoverable>;
}
export function PlaylistTile({playlist,index=0,onPress}){
  return <Hoverable onPress={onPress} hoverStyle={tileHover} style={styles.tile} accessibilityLabel={`Abrir ${playlist.nombre}`}>
    {({hovered,focused})=><>
      <TileCover hovered={hovered||focused}><Cover uri={playlist.portadaUrl} size="100%" style={{aspectRatio:1,height:undefined}} index={index+2}/></TileCover>
      <Text numberOfLines={1} style={styles.tileTitle}>{playlist.nombre}</Text>
      <Text style={styles.tileMeta}>Playlist · {playlist.canciones?.length||0} canciones</Text>
    </>}
  </Hoverable>;
}
export function ArtistCard({artist,index=0,onPress,size=118}){
  return <Hoverable onPress={onPress} hoverStyle={tileHover} style={[styles.tile,{alignItems:'center',width:size+28}]} accessibilityLabel={`Abrir perfil de ${artist.nombreArtistico}`}>
    {({hovered,focused})=><>
      <TileCover hovered={false}><Cover uri={artist.fotoUrl} size={size} shape="circle" index={index}/></TileCover>
      <Text numberOfLines={1} style={[styles.tileTitle,{textAlign:'center'}]}>{artist.nombreArtistico}</Text>
      <Text style={[styles.tileMeta,{textAlign:'center'}]}>Artista</Text>
    </>}
  </Hoverable>;
}
export function GenreTile({genre,index=0,onPress,compact=false}){
  const [from,to]=coverPairs[index%coverPairs.length];
  const icons=['music','disc','wave','mic','star','compass','sliders','queue'];
  return <Hoverable onPress={onPress} accessibilityLabel={`Género ${genre.nombre}`} hoverStyle={{transform:[{scale:1.03}]}}
    style={[styles.genreTile,compact&&{height:92}]}>
    <LinearGradient colors={[from,to]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
    <View style={styles.genreIcon}><Icon name={icons[index%icons.length]} size={compact?58:76} color="rgba(255,255,255,.17)" stroke={1.4}/></View>
    <Text style={styles.genreText} numberOfLines={2}>{genre.nombre}</Text>
  </Hoverable>;
}
export function HorizontalRail({children}){
  const ref=useRef(null),offset=useRef(0);
  const [viewport,setViewport]=useState(0),[content,setContent]=useState(0),[position,setPosition]=useState(0);
  const reduced=useReducedMotion();
  const overflow=content>viewport+2;
  const move=direction=>ref.current?.scrollTo({x:Math.max(0,Math.min(content-viewport,offset.current+direction*viewport*.8)),animated:!reduced});
  return <View>
    {web&&overflow&&<View style={{flexDirection:'row',justifyContent:'flex-end',gap:8,marginBottom:8}}>
      <IconButton name="left" size={36} label="Ver elementos anteriores" disabled={position<=1} onPress={()=>move(-1)}/>
      <IconButton name="right" size={36} label="Ver más elementos" disabled={position>=content-viewport-2} onPress={()=>move(1)}/>
    </View>}
    <ScrollView ref={ref} horizontal style={{flexGrow:0}} onLayout={e=>setViewport(e.nativeEvent.layout.width)}
      onContentSizeChange={w=>setContent(w)} onScroll={e=>{offset.current=e.nativeEvent.contentOffset.x;setPosition(offset.current);}} scrollEventThrottle={32}
      contentContainerStyle={{gap:16,paddingRight:4,paddingBottom:12,paddingTop:4}} showsHorizontalScrollIndicator={false}>{children}</ScrollView>
  </View>;
}
export function Grid({children,min=170,style}){
  const [available,setAvailable]=useState(0);
  const count=Math.max(1,Math.min(5,Math.floor((available+14)/(min+14))));
  const itemWidth=available?Math.max(0,(available-14*(count-1))/count):min;
  return <View onLayout={e=>setAvailable(e.nativeEvent.layout.width)} style={[{flexDirection:'row',flexWrap:'wrap',gap:14},style]}>
    {React.Children.map(children,(child,i)=><View key={child?.key||i} style={{width:itemWidth,minWidth:0}}>{child}</View>)}
  </View>;
}

const styles=StyleSheet.create({
  gBtn:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,minHeight:50,paddingHorizontal:26,borderRadius:26},
  gBtnSmall:{minHeight:44,paddingHorizontal:18,borderRadius:19},
  gBtnText:{color:'#00322B',fontWeight:'900',fontSize:16,letterSpacing:.2},
  oBtn:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,minHeight:50,paddingHorizontal:24,borderRadius:26,borderWidth:1,borderColor:'#2D6F68',backgroundColor:'rgba(255,255,255,.03)'},
  oBtnText:{color:c.ink,fontWeight:'800',fontSize:14},
  pageTitle:{marginBottom:26},
  eyebrowChip:{flexDirection:'row',alignItems:'center',gap:8,alignSelf:'flex-start',paddingVertical:5,paddingHorizontal:12,borderRadius:14,backgroundColor:'rgba(42,242,208,.1)',borderWidth:1,borderColor:'rgba(42,242,208,.28)',marginBottom:14},
  eyebrowDot:{width:6,height:6,borderRadius:3,backgroundColor:c.aqua},
  eyebrow:{color:c.aqua,fontWeight:'900',letterSpacing:2,fontSize:12},
  titleRow:{flexDirection:'row',justifyContent:'space-between',gap:10,alignItems:'center',flexWrap:'wrap'},
  pageTitleText:{fontSize:38,color:c.ink,fontWeight:'900',letterSpacing:-1.2,flexShrink:1},
  subtitle:{fontSize:14,lineHeight:21,color:ink.muted,marginTop:7},
  link:{color:c.aqua,fontSize:14,fontWeight:'800',paddingVertical:9},
  section:{marginBottom:34},sectionHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,marginBottom:16},
  sectionTitle:{fontSize:23,fontWeight:'900',color:c.ink,letterSpacing:-.5},
  empty:{borderWidth:1,borderColor:'rgba(42,242,208,.18)',borderStyle:'dashed',backgroundColor:'rgba(24,28,33,.7)',borderRadius:22,minHeight:182,alignItems:'center',justifyContent:'center',padding:26},
  emptyIcon:{width:60,height:60,alignItems:'center',justifyContent:'center',borderRadius:30,marginBottom:14,borderWidth:1,borderColor:'rgba(42,242,208,.25)'},
  emptyTitle:{fontSize:16,fontWeight:'900',color:c.ink,textAlign:'center'},
  emptyDesc:{color:ink.muted,fontSize:14,lineHeight:21,maxWidth:380,textAlign:'center',marginTop:7},
  pill:{flexDirection:'row',alignItems:'center',gap:7,paddingVertical:9,paddingHorizontal:17,borderRadius:22,backgroundColor:'#23272D',borderWidth:1,borderColor:'#353C44',marginRight:8,minHeight:38},
  pillActive:{backgroundColor:c.aqua,borderColor:c.aqua},
  pillText:{color:c.ink,fontWeight:'800',fontSize:14},pillTextActive:{color:'#00332B'},
  songLine:{paddingVertical:8,paddingHorizontal:10,borderRadius:14,flexDirection:'row',alignItems:'center',gap:12,minHeight:70},
  songMainButton:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:4,borderRadius:12},
  songIndex:{width:26,alignItems:'center',justifyContent:'center'},songNumber:{color:'#A4ADB8',fontSize:14,fontWeight:'700'},
  songText:{flex:1,minWidth:0},songTitle:{color:c.ink,fontSize:14.5,fontWeight:'800'},
  songMeta:{color:ink.muted,fontSize:14},
  explicit:{width:15,height:15,borderRadius:3,backgroundColor:'#9DB4B0',alignItems:'center',justifyContent:'center'},explicitText:{color:'#101214',fontSize:9,fontWeight:'900'},
  rowIcon:{width:44,height:44,alignItems:'center',justifyContent:'center',borderRadius:17},
  duration:{color:ink.muted,fontSize:14,minWidth:38,textAlign:'right'},
  tile:{width:'100%',minWidth:0,padding:12,borderRadius:18,backgroundColor:'rgba(29,33,38,.8)',borderWidth:1,borderColor:'rgba(255,255,255,.05)'},
  tileTitle:{fontWeight:'850',fontSize:14,color:c.ink,marginTop:11},
  tileMeta:{fontSize:14,color:ink.muted,marginTop:4},
  tileType:{fontSize:12,color:c.aqua,marginTop:6,fontWeight:'800',letterSpacing:.4},
  tileFab:{position:'absolute',right:8,bottom:8},
  tileFabInner:{width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center',...(web?{boxShadow:'0 8px 24px rgba(0,0,0,.5)'}:{})},
  genreTile:{height:124,borderRadius:18,overflow:'hidden',borderWidth:1,borderColor:'rgba(65,230,195,.18)',padding:16,justifyContent:'flex-end'},
  genreIcon:{position:'absolute',right:-8,top:-4,transform:[{rotate:'14deg'}]},
  genreText:{fontWeight:'900',fontSize:19,color:'#F7F8FA',letterSpacing:-.3},
  error:{flexDirection:'row',alignItems:'flex-start',gap:10,backgroundColor:'rgba(255,129,148,.1)',borderWidth:1,borderColor:'rgba(255,129,148,.4)',padding:13,borderRadius:13,marginBottom:16},
  errorText:{color:'#FFD2DB',lineHeight:20,fontSize:14,flex:1},
  hero:{borderRadius:26,overflow:'hidden',borderWidth:1,borderColor:'rgba(42,242,208,.16)',marginBottom:30,padding:26,minHeight:260,justifyContent:'flex-end'},
  heroRow:{gap:24},
  heroCover:{alignSelf:'flex-start',borderRadius:18,...(web?{boxShadow:'0 18px 50px rgba(0,0,0,.6)'}:{elevation:12})},
  heroEyebrow:{color:c.aqua,fontSize:12,letterSpacing:2.2,fontWeight:'900',marginBottom:8},
  heroTitle:{color:c.ink,fontSize:36,lineHeight:40,fontWeight:'900',letterSpacing:-1.4},
  heroSub:{color:'#D5DAE2',fontSize:14,lineHeight:22,marginTop:10,maxWidth:620},
  heroMeta:{color:'#B0B5BF',fontSize:14,marginTop:10}
});

