import React from 'react';
import {View,Text,Image,TouchableOpacity,ScrollView,StyleSheet,useWindowDimensions} from 'react-native';
import {router} from 'expo-router';
import {colors as c} from './theme';
import {useMusicPlayer} from './player';

export const ink={bg:'#050C0F',panel:'#0C191E',panelAlt:'#12252B',border:'#1B4143',muted:'#A6C3C1',aqua:c.aqua,white:'#F5FFFC'};
export const duration=n=>`${Math.floor((Number(n)||0)/60)}:${String(Math.floor((Number(n)||0)%60)).padStart(2,'0')}`;
export const getArtist=a=>a?.nombreArtistico||a?.artistaNombre||a?.nombre||'Artista';
export const artColors=['#0D524E','#123F61','#50406B','#5F314C','#215347','#594433'];
const fallback=require('../assets/rose.jpg');

export function Cover({uri,size=84,shape='square',index=0,style}){
  const round=shape==='circle'?999:16;
  return <View style={[{width:size,height:size,borderRadius:round,overflow:'hidden',backgroundColor:artColors[index%artColors.length],borderColor:'rgba(75,238,208,.16)',borderWidth:1,alignItems:'center',justifyContent:'center'},style]}>
    {uri?<Image source={{uri}} style={StyleSheet.absoluteFillObject} resizeMode="cover"/>:
      <><Image source={fallback} resizeMode="cover" style={[StyleSheet.absoluteFillObject,{opacity:.24}]}/><View style={styles.coverRing}/><Text style={{fontSize:Math.max(18,typeof size==='number'?size*.3:30),color:'#99FFE4',fontWeight:'900'}}>♫</Text></>}
  </View>;
}
// Cuadro identificador de artista. Mantiene las proporciones de logos horizontales o verticales.
export function ArtistLogo({uri,size=86,style}){
  return <View style={[{
    width:size,height:size,backgroundColor:'#061416',borderRadius:14,
    borderWidth:1,borderColor:'#2C6D61',padding:6,overflow:'hidden',
    alignItems:'center',justifyContent:'center'
  },style]}>
    {uri?<Image source={{uri}} resizeMode="contain" style={{width:'100%',height:'100%'}}/>:
      <Text style={{color:c.aqua,fontSize:25,fontWeight:'900'}}>♫</Text>}
  </View>;
}

export function PageTitle({eyebrow,title,subtitle,action,actionLabel}){
  return <View style={styles.pageTitle}>
    {!!eyebrow&&<Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text>}
    <View style={styles.titleRow}><Text style={styles.pageTitleText}>{title}</Text>
      {!!action&&<TouchableOpacity onPress={action} accessibilityRole="button"><Text style={styles.link}>{actionLabel||'Ver todo'}  ›</Text></TouchableOpacity>}
    </View>
    {!!subtitle&&<Text style={styles.subtitle}>{subtitle}</Text>}
  </View>;
}
export function Section({title,subtitle,more,onMore,children}){
  return <View style={styles.section}>
    <View style={styles.sectionHead}><View style={{flex:1,minWidth:0}}><Text style={styles.sectionTitle}>{title}</Text>
      {!!subtitle&&<Text style={styles.subtitle}>{subtitle}</Text>}</View>
      {!!onMore&&<TouchableOpacity onPress={onMore} accessibilityRole="button"><Text style={styles.link}>{more||'Ver todo'}  ›</Text></TouchableOpacity>}
    </View>
    {children}
  </View>;
}
export function EmptyPanel({icon='♫',title='Todavía no hay contenido',description,button,onPress}){
  return <View style={styles.empty}>
    <View style={styles.emptyIcon}><Text style={{fontSize:30,color:c.aqua}}>{icon}</Text></View>
    <Text style={styles.emptyTitle}>{title}</Text>
    {!!description&&<Text style={styles.emptyDesc}>{description}</Text>}
    {!!button&&<TouchableOpacity style={styles.ctaSmall} onPress={onPress}><Text style={styles.ctaSmallText}>{button}</Text></TouchableOpacity>}
  </View>;
}
export function Pill({label,active,onPress}){
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:!!active}} onPress={onPress} activeOpacity={.8}
    style={[styles.pill,active&&styles.pillActive]}>
    <Text style={[styles.pillText,active&&styles.pillTextActive]}>{label}</Text>
  </TouchableOpacity>;
}
export function SongLine({song,index=0,onError,right,compact=false,queue}){
  const {playSong}=useMusicPlayer();
  const play=async()=>{try{await playSong(song,queue);router.push('/player');}catch(e){onError?.(e.message);}};
  return <View style={[styles.songLine,compact&&{paddingVertical:9}]}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Reproducir ${song.nombre}`} onPress={play}
      style={styles.songMain} activeOpacity={.7}>
      <Cover uri={song.portadaUrl} size={compact?48:58} index={index}/>
      <View style={styles.songText}><Text numberOfLines={1} style={styles.songTitle}>{song.nombre}</Text>
        <Text numberOfLines={1} style={styles.songMeta}>{song.artistaNombre||'Artista'}{song.generoId?.nombre?' · '+song.generoId.nombre:''}</Text>
      </View>
    </TouchableOpacity>
    {!!song.duracion&&<Text style={styles.duration}>{duration(song.duracion)}</Text>}
    {right||<TouchableOpacity accessibilityRole="button" accessibilityLabel={`Reproducir ${song.nombre}`} onPress={play} style={styles.playCircle}><Text style={styles.playSymbol}>▶</Text></TouchableOpacity>}
  </View>;
}
export function AlbumTile({album,index=0,onPress}){
  const name=album.nombre||'Álbum';
  return <TouchableOpacity onPress={onPress} accessibilityRole="button" style={styles.albumTile} activeOpacity={.8}>
    <Cover uri={album.portadaUrl} size="100%" style={{aspectRatio:1,height:undefined}} index={index}/>
    <Text numberOfLines={1} style={styles.tileTitle}>{name}</Text>
    <Text numberOfLines={1} style={styles.tileMeta}>{getArtist(album.artistaId)}</Text>
    <Text numberOfLines={1} style={styles.tileType}>{album.tipo==='sencillo'?'Sencillo':album.tipo==='ep'?'EP':'Álbum'}{album.anio?' · '+album.anio:''}{album.origen==='referencia'?' · Ficha':''}</Text>
  </TouchableOpacity>;
}
export function PlaylistTile({playlist,index=0,onPress}){
  return <TouchableOpacity accessibilityRole="button" activeOpacity={.8} onPress={onPress} style={styles.playlistTile}>
    <View style={{position:'relative'}}>
      <Cover uri={playlist.portadaUrl} size="100%" style={{aspectRatio:1,height:undefined}} index={index}/>
      <View style={styles.tileBadge}><Text style={{fontSize:19,color:'#002D27'}}>▶</Text></View>
    </View>
    <Text numberOfLines={1} style={styles.tileTitle}>{playlist.nombre}</Text>
    <Text style={styles.tileMeta}>{playlist.canciones?.length||0} canciones</Text>
  </TouchableOpacity>;
}
export function GenreTile({genre,index=0,onPress,compact=false}){
  const icons=['♫','♬','✦','♭','◎','✳','✺','♯'];
  return <TouchableOpacity onPress={onPress} accessibilityRole="button" activeOpacity={.82}
    style={[styles.genreTile,{backgroundColor:artColors[index%artColors.length]},compact&&{minHeight:78}]}>
    <Text style={styles.genreSymbol}>{icons[index%icons.length]}</Text>
    <Text style={styles.genreText} numberOfLines={2}>{genre.nombre}</Text>
  </TouchableOpacity>;
}
export function ErrorText({message}){
  if(!message)return null;
  return <View style={styles.error}><Text style={styles.errorText}>{message}</Text></View>;
}
export function HorizontalRail({children}){
  return <ScrollView horizontal style={{flexGrow:0}} contentContainerStyle={{gap:12,paddingRight:16,paddingBottom:6}} showsHorizontalScrollIndicator={false}>{children}</ScrollView>;
}
export function Grid({children,min=170,style}){
  const {width}=useWindowDimensions();
  const count=width>=1250?5:width>=900?4:width>=580?3:2;
  return <View style={[{flexDirection:'row',flexWrap:'wrap',gap:14},style]}>{React.Children.map(children,(ch,i)=>
    <View key={ch?.key||i} style={{width:`${100/count-3}%`,minWidth:0,flexGrow:1,maxWidth:width>1100?'24%':'48%'}}>{ch}</View>
  )}</View>;
}

const styles=StyleSheet.create({
  coverRing:{width:'70%',height:'70%',borderColor:'rgba(255,255,255,.16)',borderWidth:1,borderRadius:150,position:'absolute'},
  pageTitle:{marginBottom:24},eyebrow:{color:c.aqua,fontWeight:'900',letterSpacing:2.5,fontSize:10,marginBottom:10},
  titleRow:{flexDirection:'row',justifyContent:'space-between',gap:10,alignItems:'center',flexWrap:'wrap'},
  pageTitleText:{fontSize:30,color:c.ink,fontWeight:'900',letterSpacing:-.7,flexShrink:1},
  subtitle:{fontSize:13,lineHeight:21,color:ink.muted,marginTop:7},
  link:{color:c.aqua,fontSize:12,fontWeight:'800',paddingVertical:9},
  section:{marginBottom:29},sectionHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,marginBottom:15},
  sectionTitle:{fontSize:20,fontWeight:'900',color:c.ink,letterSpacing:-.35},
  empty:{borderWidth:1,borderColor:ink.border,backgroundColor:ink.panel,borderRadius:20,minHeight:172,alignItems:'center',justifyContent:'center',padding:24},
  emptyIcon:{width:56,height:56,alignItems:'center',justifyContent:'center',borderRadius:17,backgroundColor:'#113F3D',marginBottom:13},
  emptyTitle:{fontSize:15,fontWeight:'900',color:c.ink,textAlign:'center'},
  emptyDesc:{color:ink.muted,fontSize:13,lineHeight:21,maxWidth:375,textAlign:'center',marginTop:7},
  ctaSmall:{paddingHorizontal:18,paddingVertical:11,borderRadius:12,backgroundColor:c.aqua,marginTop:17},
  ctaSmallText:{color:'#00332B',fontWeight:'900',fontSize:13},
  pill:{paddingVertical:10,paddingHorizontal:16,borderRadius:22,backgroundColor:'#142429',borderWidth:1,borderColor:'#244347',marginRight:7,minHeight:39},
  pillActive:{backgroundColor:c.aqua,borderColor:c.aqua},
  pillText:{color:c.ink,fontWeight:'800',fontSize:12},pillTextActive:{color:'#00332B'},
  songLine:{paddingVertical:11,borderBottomColor:'#1A3437',borderBottomWidth:1,flexDirection:'row',alignItems:'center',gap:13,minHeight:74},
  songMain:{flex:1,flexDirection:'row',alignItems:'center',gap:12,minWidth:0},
  songText:{flex:1,minWidth:0},songTitle:{color:c.ink,fontSize:14,fontWeight:'850'},
  songMeta:{color:ink.muted,fontSize:12,marginTop:5},
  duration:{color:ink.muted,fontSize:11},
  playCircle:{width:38,height:38,borderRadius:20,borderWidth:1,borderColor:'#2C6B60',backgroundColor:'#163A35',alignItems:'center',justifyContent:'center'},
  playSymbol:{fontSize:15,fontWeight:'900',color:c.aqua},
  albumTile:{width:'100%',minWidth:0},playlistTile:{width:'100%',minWidth:0},
  tileTitle:{fontWeight:'850',fontSize:13,color:c.ink,marginTop:9},
  tileMeta:{fontSize:11,color:ink.muted,marginTop:4},
  tileType:{fontSize:10,color:c.aqua,marginTop:5,fontWeight:'800'},
  tileBadge:{position:'absolute',right:9,bottom:9,width:37,height:37,borderRadius:19,alignItems:'center',justifyContent:'center',backgroundColor:c.aqua},
  genreTile:{height:116,borderRadius:18,overflow:'hidden',borderWidth:1,borderColor:'rgba(65,230,195,.21)',padding:15,justifyContent:'space-between'},
  genreSymbol:{fontSize:31,fontWeight:'900',color:'#8FFFE9',textAlign:'right'},
  genreText:{fontWeight:'900',fontSize:17,color:'#F3FFFC'},
  error:{backgroundColor:'#3A2028',borderWidth:1,borderColor:'#9C586B',padding:13,borderRadius:13,marginBottom:16},
  errorText:{color:'#FFD2DB',lineHeight:20,fontSize:12}
});
