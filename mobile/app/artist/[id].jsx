import React,{useEffect,useMemo,useState} from 'react';
import {View,Text,TouchableOpacity,Image,ScrollView,ActivityIndicator,StyleSheet,useWindowDimensions,Platform} from 'react-native';
import {router,useLocalSearchParams,Redirect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {MusicScreen} from '../../src/ui';
import {Cover,ArtistLogo,Section,AlbumTile,SongLine,EmptyPanel,ErrorText,Grid,ink} from '../../src/design';
import {colors as c} from '../../src/theme';
import {useShell} from '../../src/shell-context';
import {useLocalAudio} from '../../src/local-audio';
import ReferencePlay from '../../src/reference-play';

const releaseType={album:'Álbum',ep:'EP',sencillo:'Sencillo'};
const navigation=[
 {label:'Inicio',icon:'⌂',href:'/(tabs)'},
 {label:'Explorar',icon:'⌕',href:'/(tabs)/search'},
 {label:'Mi biblioteca',icon:'▥',href:'/(tabs)/library'},
 {label:'Favoritos',icon:'♡',href:'/favorites'},
 {label:'Mis canciones',icon:'♫',href:'/my-music'},
 {label:'Mi perfil',icon:'♙',href:'/(tabs)/profile'}
];
const openArtist=id=>router.push({pathname:'/artist/[id]',params:{id}});
const openAlbum=id=>router.push({pathname:'/album/[id]',params:{id}});
const openTrack=clave=>router.push({pathname:'/referencia/[clave]',params:{clave}});
const genreMatch=(a,b)=>(a?.generos||[]).some(id=>(b?.generos||[]).some(other=>String(id)===String(other)));

function ArtistSidebar(){
 return <View style={styles.sidebar}>
   <TouchableOpacity accessibilityRole="button" onPress={()=>router.navigate('/(tabs)')} style={styles.brand}>
     <Text style={styles.brandIcon}>♫</Text>
     <Text style={styles.brandName}>Music<Text style={{color:c.aqua}}>Alg</Text></Text>
   </TouchableOpacity>
   <Text style={styles.sidebarCaption}>DESCUBRE</Text>
   {navigation.map(nav=><TouchableOpacity key={nav.label} accessibilityRole="button"
     onPress={()=>router.navigate(nav.href)}
     style={[styles.sidebarLink,nav.label==='Explorar'&&styles.sidebarLinkActive]}>
     <Text style={[styles.sidebarIcon,nav.label==='Explorar'&&{color:c.aqua}]}>{nav.icon}</Text>
     <Text style={[styles.sidebarText,nav.label==='Explorar'&&{color:c.aqua}]}>{nav.label}</Text>
   </TouchableOpacity>)}
   <View style={styles.sidebarDivider}/>
   <Text style={styles.sidebarCaption}>MÚSICA ELECTRÓNICA</Text>
   <TouchableOpacity onPress={()=>router.navigate('/(tabs)/search')}
     accessibilityRole="button" style={styles.sidebarFeature}>
     <Text style={styles.featureIcon}>♫</Text>
     <View style={{flex:1,minWidth:0}}>
       <Text style={styles.featureTitle}>Artistas y álbumes</Text>
       <Text style={styles.featureCaption}>Explora el catálogo</Text>
     </View>
     <Text style={styles.featureArrow}>›</Text>
   </TouchableOpacity>
 </View>;
}

function Action({children,onPress,outline=false,disabled=false,selected=false}){
 return <TouchableOpacity accessibilityRole="button" onPress={onPress}
   disabled={disabled} activeOpacity={.78}
   style={[styles.action,outline&&styles.actionOutline,selected&&styles.actionSelected,disabled&&styles.actionDisabled]}>
   <Text style={[styles.actionLabel,outline&&styles.actionOutlineText,selected&&styles.actionSelectedText]}>{children}</Text>
 </TouchableOpacity>;
}

function TrackRow({track,rank,artist,album,queue,local}){
 const playable=local.hasFile(track.clave);
 return <View style={styles.trackRow}>
   <Text style={styles.trackNumber}>{String(rank).padStart(2,'0')}</Text>
   <TouchableOpacity accessibilityRole="button" onPress={()=>openTrack(track.clave)}
     activeOpacity={.8} style={styles.trackMain}>
     <Cover uri={album?.portadaUrl||artist.fotoUrl} size={53} index={rank}/>
     <View style={styles.trackText}>
       <Text style={[styles.trackTitle,local.active?.clave===track.clave&&styles.nowPlaying]} numberOfLines={1}>
         {track.nombre}
       </Text>
       <Text style={styles.trackMeta} numberOfLines={1}>
         {album?.nombre||track.album||artist.nombreArtistico}{track.anio?' · '+track.anio:''}
       </Text>
       <Text style={styles.trackAvailability}>
         {playable?'● MP3 listo en esta laptop':'Ficha musical · Sin audio publicado'}
       </Text>
     </View>
   </TouchableOpacity>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Ver ficha y código QR de '+track.nombre}
     onPress={()=>openTrack(track.clave)} style={styles.trackDetail}>
     <Text style={styles.trackDetailText}>⋯</Text>
   </TouchableOpacity>
   {playable?<ReferencePlay track={track} queue={queue} compact/>:
     <TouchableOpacity accessibilityRole="button" onPress={()=>router.navigate('/(tabs)/search')}
       accessibilityLabel="Conectar MP3 local desde Explorar" style={styles.trackInactive}>
       <Text style={styles.trackInactiveText}>♫</Text>
     </TouchableOpacity>}
 </View>;
}

function ReleaseCards({albums,artist,horizontal=false}){
 if(!albums.length)return <EmptyPanel icon="▣" title="Lanzamientos en preparación"
   description="Cuando agreguemos sus álbumes y sencillos, aparecerán aquí."/>;
 const cards=albums.map((album,i)=><View key={album._id}
    style={horizontal?styles.releaseRailCard:styles.releaseGridCard}>
     <AlbumTile album={{...album,artistaId:artist}} index={i}
       onPress={()=>openAlbum(album._id)}/>
   </View>);
 if(horizontal)return <ScrollView horizontal style={{flexGrow:0}}
   contentContainerStyle={styles.releaseRail} showsHorizontalScrollIndicator={false}>
   {cards}
 </ScrollView>;
 return <View style={styles.releaseGrid}>{cards}</View>;
}

function RelatedArtists({artists,wide}){
 if(!artists.length)return <EmptyPanel title="Explora más artistas"
   description="A medida que agreguemos artistas al catálogo, podrás descubrirlos aquí."/>;
 return <View style={styles.relatedGrid}>
   {artists.map((artist,i)=><TouchableOpacity key={artist._id}
     accessibilityRole="button" activeOpacity={.8} onPress={()=>openArtist(artist._id)}
     style={[styles.relatedCard,wide&&styles.relatedCardWide]}>
     <View style={styles.relatedImage}>
       <Cover uri={artist.fotoUrl} size={wide?98:78} shape="circle" index={i}/>
       {!!artist.logoUrl&&<View style={styles.relatedLogo}>
         <ArtistLogo uri={artist.logoUrl} size={43}/>
       </View>}
     </View>
     <View style={{flex:1,minWidth:0}}>
       <Text style={styles.relatedName} numberOfLines={2}>{artist.nombreArtistico}</Text>
       <Text style={styles.relatedCaption} numberOfLines={1}>
         {(artist.estilos||[]).slice(0,1).join('')||'Artista de MusicAlg'}
       </Text>
       <Text style={styles.relatedLink}>Ver perfil ›</Text>
     </View>
   </TouchableOpacity>)}
 </View>;
}

export default function ArtistDetail(){
 const {id}=useLocalSearchParams();
 const {token,ready}=useSession(),local=useLocalAudio();
 const {width}=useWindowDimensions();
 const {desktop:shellDesktop}=useShell();
 const [record,setRecord]=useState(null),[allArtists,setAllArtists]=useState([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [activeTab,setActiveTab]=useState('resumen'),[artwork,setArtwork]=useState('foto');
 const [following,setFollowing]=useState(false),[followBusy,setFollowBusy]=useState(false);
 const desktop=width>=1050,wide=width>=770;

 useEffect(()=>{
   setActiveTab('resumen');setArtwork('foto');setFollowing(false);setNotice('');
 },[id]);

 useEffect(()=>{
   if(!token||typeof id!=='string')return;
   let active=true;setLoading(true);setError('');setRecord(null);
   request('/artists/'+encodeURIComponent(id),{token})
     .then(data=>{if(active)setRecord(data)})
     .catch(e=>{if(active)setError(e.message)})
     .finally(()=>{if(active)setLoading(false)});
   request('/artists',{token})
     .then(data=>{if(active)setAllArtists(Array.isArray(data)?data:[])})
     .catch(()=>{if(active)setAllArtists([])});
   request('/me/artist-follows',{token})
     .then(data=>{if(active)setFollowing((data.artistIds||[]).includes(String(id)))})
     .catch(()=>{if(active)setNotice('No se pudo consultar el seguimiento de artistas.')});
   return()=>{active=false;};
 },[id,token]);

 const artist=record?.artist,albums=record?.albums||[],songs=record?.songs||[],
   references=record?.references||[];
 const albumById=useMemo(()=>new Map(albums.map(item=>[String(item._id),item])),[albums]);
 const available=references.filter(item=>local.hasFile(item.clave));
 const related=useMemo(()=>{
   const pool=allArtists.filter(item=>String(item._id)!==String(id));
   const matching=pool.filter(item=>genreMatch(artist,item));
   return [...matching,...pool.filter(item=>!matching.some(x=>x._id===item._id))].slice(0,6);
 },[allArtists,artist,id]);
 const tabs=[
  {id:'resumen',label:'Resumen'},
  {id:'canciones',label:'Canciones'},
  {id:'albumes',label:'Álbumes'},
  {id:'relacionados',label:'Relacionados'},
  {id:'acerca',label:'Acerca de'}
 ];

 async function toggleFollow(){
   if(!artist||followBusy||!token)return;
   setFollowBusy(true);setNotice('');
   try{
     const next=!following;
     await request('/me/artist-follows/'+encodeURIComponent(String(artist._id)),{
       token,method:next?'PUT':'DELETE'
     });
     setFollowing(next);
     setNotice(next?'Artista agregado a tus seguidos.':'Ya no sigues a este artista.');
   }catch(e){setError(e.message)}
   finally{setFollowBusy(false)}
 }
 function playArtist(shuffled=false){
   if(!available.length){router.navigate('/(tabs)/search');return;}
   if(shuffled)local.setShuffle(true);
   else local.setShuffle(false);
   const chosen=shuffled?available[Math.floor(Math.random()*available.length)]:available[0];
   local.playTrack(chosen,references);
 }
 function openAlbums(){setActiveTab('albumes')}
 function openSongs(){setActiveTab('canciones')}
 function changeArtwork(){if(artist?.logoUrl)setArtwork(a=>a==='foto'?'logo':'foto')}

 if(ready&&!token)return <Redirect href="/login"/>;
 return <View style={styles.frame}>
   {desktop&&!shellDesktop&&<ArtistSidebar/>}
   <View style={styles.main}>
     <MusicScreen innerMaxWidth={1230} contentContainerStyle={{paddingTop:desktop?18:14}}>
       {!shellDesktop&&<TouchableOpacity accessibilityRole="button" onPress={()=>router.navigate('/(tabs)/search')}
         style={styles.searchShortcut}>
         <Text style={styles.searchShortcutIcon}>⌕</Text>
         <Text style={styles.searchShortcutText}>Buscar artistas, canciones o álbumes en MusicAlg...</Text>
         <Text style={styles.searchShortcutArrow}>›</Text>
       </TouchableOpacity>}
       <TouchableOpacity accessibilityRole="button" onPress={()=>router.back()} style={styles.back}>
         <Text style={styles.backText}>‹  Volver a explorar</Text>
       </TouchableOpacity>
       {loading&&<ActivityIndicator color={c.aqua} style={{marginTop:30}}/>}
       <ErrorText message={error}/>
       {!!notice&&<Text style={styles.notice}>{notice}</Text>}
       {!!artist&&<>
         <View style={[styles.hero,wide?styles.heroWide:styles.heroMobile]}>
           <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
             <View style={styles.heroColor}/>
             {artwork==='foto'&&!!artist.fotoUrl&&<Image source={{uri:artist.fotoUrl}}
               resizeMode="cover" style={wide?styles.heroPhotoWide:styles.heroPhotoMobile}/>}
             {artwork==='logo'&&!!artist.logoUrl&&<View style={[styles.heroBigLogo,wide?styles.heroLogoWide:styles.heroLogoMobile]}>
               <Image source={{uri:artist.logoUrl}} resizeMode="contain" style={styles.bigLogoImage}/>
             </View>}
             <View style={[styles.heroGlow,wide?styles.heroGlowWide:styles.heroGlowMobile]}/>
             {wide?<><View style={styles.heroShadeLeft}/><View style={styles.heroShadeSoft}/></>:
               <View style={styles.heroShadeMobile}/>}
             <View style={styles.heroShadeBottom}/>
           </View>
           <View style={[styles.heroContent,wide?styles.heroContentWide:styles.heroContentMobile]}>
             <View style={styles.heroEyebrow}>
               <Text style={styles.heroEyebrowText}>✦ ARTISTA EN MUSICALG</Text>
               {!!artist.logoUrl&&<TouchableOpacity accessibilityRole="button"
                 accessibilityLabel={'Mostrar logo de '+artist.nombreArtistico}
                 onPress={()=>setArtwork('logo')} style={styles.heroLogoButton}>
                 <ArtistLogo uri={artist.logoUrl} size={64}/>
               </TouchableOpacity>}
             </View>
             <Text style={[styles.heroName,wide?styles.heroNameWide:styles.heroNameMobile]}>
               {artist.nombreArtistico}
             </Text>
             {!!artist.pais&&<Text style={styles.heroCountry}>⌖  {artist.pais}</Text>}
             {!!artist.descripcion&&<Text style={styles.heroDescription} numberOfLines={wide?4:5}>
               {artist.descripcion}
             </Text>}
             {!!artist.estilos?.length&&<View style={styles.tagRow}>
               {artist.estilos.map(style=><View key={style} style={styles.genreTag}>
                 <Text style={styles.genreTagText}>{style}</Text>
               </View>)}
             </View>}
             <View style={styles.heroActions}>
               <Action onPress={()=>playArtist(false)}>
                 {available.length?'▶  Escuchar':'♫  Conectar MP3'}
               </Action>
               <Action outline selected={following} onPress={toggleFollow} disabled={followBusy}>
                 {following?'✓  Siguiendo':'＋  Seguir'}
               </Action>
               {available.length>1&&<Action outline onPress={()=>playArtist(true)}>⇄ Aleatorio</Action>}
               <TouchableOpacity accessibilityRole="button" onPress={toggleFollow}
                 disabled={followBusy} accessibilityLabel={following?'Dejar de seguir artista':'Seguir artista'}
                 style={[styles.heartButton,following&&styles.heartSelected]}>
                 <Text style={styles.heartText}>{following?'♥':'♡'}</Text>
               </TouchableOpacity>
             </View>
             {!!artist.logoUrl&&<View style={styles.imageSwitch}>
               <TouchableOpacity accessibilityRole="button"
                 accessibilityState={{selected:artwork==='foto'}} onPress={()=>setArtwork('foto')}
                 style={[styles.imageSwitchItem,artwork==='foto'&&styles.imageSwitchSelected]}>
                 <Text style={styles.imageSwitchLabel}>Foto</Text>
               </TouchableOpacity>
               <TouchableOpacity accessibilityRole="button"
                 accessibilityState={{selected:artwork==='logo'}} onPress={changeArtwork}
                 style={[styles.imageSwitchItem,artwork==='logo'&&styles.imageSwitchSelected]}>
                 <Text style={styles.imageSwitchLabel}>Logo</Text>
               </TouchableOpacity>
             </View>}
           </View>
           <View style={styles.heroFooter}>
             <Text style={styles.heroFooterText}>
               {albums.length} lanzamientos   ·   {references.length} fichas musicales   ·   {available.length} MP3 en esta laptop
             </Text>
           </View>
         </View>

         <ScrollView horizontal showsHorizontalScrollIndicator={false}
           style={styles.tabsScroll} contentContainerStyle={styles.tabsRow}>
           {tabs.map(tab=><TouchableOpacity key={tab.id} accessibilityRole="button"
             accessibilityState={{selected:activeTab===tab.id}} onPress={()=>setActiveTab(tab.id)}
             style={[styles.tab,activeTab===tab.id&&styles.activeTab]}>
             <Text style={[styles.tabText,activeTab===tab.id&&styles.activeTabText]}>{tab.label}</Text>
           </TouchableOpacity>)}
         </ScrollView>

         {(activeTab==='resumen'||activeTab==='canciones')&&<Section
           title={activeTab==='resumen'?'Canciones destacadas':'Canciones de '+artist.nombreArtistico}
           subtitle={available.length
             ?available.length+' canciones listas para escuchar desde tu laptop'
             :'Conecta la carpeta demo-audio en Explorar para escuchar tus MP3'}>
           {references.length?references.slice(0,activeTab==='resumen'?5:references.length)
             .map((item,i)=><TrackRow key={item.clave} track={item} rank={i+1}
               album={albumById.get(String(item.albumId))} artist={artist}
               queue={references} local={local}/>):
             <EmptyPanel title="Canciones en preparación"
               description="Las fichas del artista aparecerán aquí cuando estén registradas."/>}
           {activeTab==='resumen'&&references.length>5&&<TouchableOpacity accessibilityRole="button"
             onPress={openSongs} style={styles.seeMore}>
             <Text style={styles.seeMoreText}>Ver todas las canciones  ›</Text>
           </TouchableOpacity>}
           {activeTab==='canciones'&&!!songs.length&&<View style={styles.authorized}>
             <Text style={styles.authorizedTitle}>Grabaciones publicadas</Text>
             {songs.map((song,i)=><SongLine key={song._id} song={song} index={i}
               queue={songs} onError={setError}/>)}
           </View>}
         </Section>}

         {(activeTab==='resumen'||activeTab==='albumes')&&<Section
           title={activeTab==='resumen'?'Álbumes y lanzamientos':'Discografía de '+artist.nombreArtistico}
           subtitle={albums.length+' álbumes, sencillos y EPs registrados'}
           more={activeTab==='resumen'?'Ver discografía completa':'Ver álbumes'}
           onMore={activeTab==='resumen'?openAlbums:undefined}>
           <ReleaseCards albums={albums} artist={artist} horizontal={activeTab==='resumen'}/>
         </Section>}

         {(activeTab==='resumen'||activeTab==='relacionados')&&<Section
           title="Descubre otros artistas"
           subtitle="Más artistas del catálogo de MusicAlg"
           more="Ver artistas" onMore={()=>router.navigate('/(tabs)/search')}>
           <RelatedArtists artists={related.slice(0,activeTab==='resumen'?4:6)} wide={wide}/>
         </Section>}

         {activeTab==='acerca'&&<View style={styles.aboutPanel}>
           <View style={styles.aboutTitleRow}>
             {!!artist.logoUrl&&<ArtistLogo uri={artist.logoUrl} size={90}/>}
             <View style={{flex:1,minWidth:0}}>
               <Text style={styles.aboutTitle}>Acerca de {artist.nombreArtistico}</Text>
               {!!artist.pais&&<Text style={styles.aboutCountry}>País: {artist.pais}</Text>}
             </View>
           </View>
           <Text style={styles.aboutBody}>{artist.descripcion||'Biografía pendiente.'}</Text>
           {!!artist.estilos?.length&&<View style={styles.tagRow}>
             {artist.estilos.map(style=><View key={style} style={styles.genreTag}>
               <Text style={styles.genreTagText}>{style}</Text>
             </View>)}
           </View>}
           <Text style={styles.aboutNote}>
             Este perfil utiliza las fotos y logos que añadiste a MusicAlg.
             Los álbumes son fichas de consulta y tus MP3 se reproducen solo en el navegador de la laptop.
           </Text>
         </View>}
       </>}
     </MusicScreen>
   </View>
 </View>;
}

const styles=StyleSheet.create({
 frame:{flex:1,flexDirection:'row',backgroundColor:'#030C10'},
 main:{flex:1,minWidth:0},
 sidebar:{width:238,backgroundColor:'#080F17',borderRightWidth:1,borderRightColor:'#1B393D',paddingTop:28,paddingHorizontal:16},
 brand:{flexDirection:'row',alignItems:'center',gap:9,paddingVertical:8,marginBottom:28},
 brandIcon:{fontSize:28,color:c.aqua},brandName:{color:c.ink,fontSize:23,fontWeight:'900'},
 sidebarCaption:{fontSize:12,fontWeight:'900',letterSpacing:1.7,color:'#95C5BC',marginBottom:15,marginLeft:10},
 sidebarLink:{minHeight:45,flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:13,borderRadius:11,marginBottom:5},
 sidebarLinkActive:{borderWidth:1,borderColor:'#2D907C',backgroundColor:'#123A34'},
 sidebarIcon:{fontSize:20,color:'#BDD3CE',width:24,textAlign:'center'},
 sidebarText:{fontSize:14,color:'#D9E9E2',fontWeight:'800'},
 sidebarDivider:{height:1,backgroundColor:'#24443D',marginVertical:22},
 sidebarFeature:{flexDirection:'row',alignItems:'center',gap:10,padding:11,borderWidth:1,borderColor:'#214840',borderRadius:15,backgroundColor:'#102C2C'},
 featureIcon:{color:c.aqua,fontSize:25},featureTitle:{color:c.ink,fontSize:14,fontWeight:'900'},
 featureCaption:{color:'#95B9B0',fontSize:12,marginTop:4},featureArrow:{color:c.aqua,fontSize:25},
 searchShortcut:{minHeight:44,flexDirection:'row',alignItems:'center',gap:11,borderRadius:22,paddingHorizontal:17,backgroundColor:'#12242C',borderColor:'#295451',borderWidth:1,marginBottom:15,maxWidth:570},
 searchShortcutIcon:{fontSize:25,color:c.aqua},
 searchShortcutText:{fontSize:14,color:'#A6C7BE',flex:1},
 searchShortcutArrow:{fontSize:24,color:c.aqua},
 back:{paddingVertical:11,alignSelf:'flex-start',marginBottom:8},
 backText:{fontSize:14,fontWeight:'900',color:c.aqua},
 notice:{fontSize:14,color:'#9EF2DC',backgroundColor:'#124139',borderRadius:9,padding:10,marginBottom:11},
 hero:{overflow:'hidden',borderWidth:1,borderColor:'#2B6762',borderRadius:23,backgroundColor:'#071B1F',marginBottom:18},
 heroWide:{minHeight:400,justifyContent:'center'},
 heroMobile:{minHeight:485,justifyContent:'flex-end'},
 heroColor:{...StyleSheet.absoluteFillObject,backgroundColor:'#082123'},
 heroPhotoWide:{position:'absolute',right:0,top:0,width:'57%',height:'100%',opacity:.92},
 heroPhotoMobile:{position:'absolute',left:0,top:0,width:'100%',height:310,opacity:.8},
 heroBigLogo:{position:'absolute',justifyContent:'center',alignItems:'center',backgroundColor:'#0E3036'},
 heroLogoWide:{right:0,top:0,width:'56%',height:'100%'},
 heroLogoMobile:{left:0,top:0,width:'100%',height:300},
 bigLogoImage:{width:'70%',height:'70%'},
 heroGlow:{position:'absolute',borderRadius:180,backgroundColor:'#00DCC2',opacity:.07},
 heroGlowWide:{width:380,height:380,right:120,top:-60},
 heroGlowMobile:{width:260,height:260,right:-60,top:70},
 heroShadeLeft:{position:'absolute',left:0,top:0,width:'52%',height:'100%',backgroundColor:'#06191C',opacity:.96},
 heroShadeSoft:{position:'absolute',left:'50%',top:0,width:'20%',height:'100%',backgroundColor:'#06191C',opacity:.43},
 heroShadeMobile:{position:'absolute',left:0,top:170,width:'100%',height:370,backgroundColor:'rgba(4,20,23,.85)'},
 heroShadeBottom:{position:'absolute',left:0,bottom:0,width:'100%',height:45,backgroundColor:'rgba(2,18,20,.66)'},
 heroContent:{position:'relative',zIndex:2},
 heroContentWide:{maxWidth:'66%',paddingTop:31,paddingLeft:34,paddingRight:22,paddingBottom:67},
 heroContentMobile:{paddingHorizontal:20,paddingTop:235,paddingBottom:65},
 heroEyebrow:{flexDirection:'row',alignItems:'center',gap:14,marginBottom:11},
 heroEyebrowText:{fontSize:12,color:c.aqua,fontWeight:'900',letterSpacing:1.6},
 heroLogoButton:{padding:3,borderRadius:13,backgroundColor:'rgba(2,18,20,.4)'},
 heroName:{color:c.ink,fontWeight:'900',letterSpacing:-1.2,textShadowColor:'rgba(0,0,0,.45)',textShadowRadius:12,textShadowOffset:{width:0,height:2}},
 heroNameWide:{fontSize:44},heroNameMobile:{fontSize:34},
 heroCountry:{marginTop:9,fontSize:14,fontWeight:'900',color:'#9AECD7'},
 heroDescription:{marginTop:12,fontSize:14,lineHeight:21,color:'#D1E0DD',maxWidth:540},
 tagRow:{flexDirection:'row',gap:7,flexWrap:'wrap',marginTop:14},
 genreTag:{backgroundColor:'rgba(10,111,92,.5)',borderWidth:1,borderColor:'#398372',borderRadius:15,paddingHorizontal:11,paddingVertical:6},
 genreTagText:{color:'#B3FFE9',fontSize:12,fontWeight:'800'},
 heroActions:{flexDirection:'row',gap:9,alignItems:'center',flexWrap:'wrap',marginTop:19},
 action:{paddingHorizontal:18,paddingVertical:12,minHeight:43,borderRadius:22,backgroundColor:c.aqua,alignItems:'center',justifyContent:'center'},
 actionOutline:{backgroundColor:'rgba(6,23,27,.82)',borderWidth:1,borderColor:'#77C3B5'},
 actionSelected:{borderColor:c.aqua,backgroundColor:'#175649'},
 actionDisabled:{opacity:.55},
 actionLabel:{color:'#00332B',fontWeight:'900',fontSize:14},
 actionOutlineText:{color:'#F2FFFB'},actionSelectedText:{color:c.aqua},
 heartButton:{height:43,width:43,borderWidth:1,borderColor:c.aqua,borderRadius:24,alignItems:'center',justifyContent:'center'},
 heartSelected:{backgroundColor:'#175649'},
 heartText:{color:c.aqua,fontSize:25,fontWeight:'800'},
 imageSwitch:{flexDirection:'row',gap:8,marginTop:14},
 imageSwitchItem:{backgroundColor:'rgba(13,30,33,.83)',borderWidth:1,borderColor:'#37685F',paddingVertical:7,paddingHorizontal:14,borderRadius:13},
 imageSwitchSelected:{backgroundColor:'#116C5A',borderColor:c.aqua},
 imageSwitchLabel:{fontSize:12,color:'#F2FFF7',fontWeight:'900'},
 heroFooter:{position:'absolute',bottom:0,left:0,right:0,minHeight:36,paddingHorizontal:22,paddingVertical:10,backgroundColor:'rgba(1,16,19,.76)',justifyContent:'center',zIndex:3},
 heroFooterText:{color:'#AFD7CE',fontSize:12,fontWeight:'800'},
 tabsScroll:{flexGrow:0,marginBottom:23,borderBottomWidth:1,borderColor:'#2A5250'},
 tabsRow:{flexDirection:'row',alignItems:'center',gap:10},
 tab:{paddingHorizontal:13,paddingVertical:14,borderBottomWidth:3,borderBottomColor:'transparent',minWidth:75,alignItems:'center'},
 activeTab:{borderBottomColor:c.aqua},tabText:{color:'#BCCBC8',fontSize:14,fontWeight:'800'},
 activeTabText:{color:c.aqua},
 trackRow:{flexDirection:'row',alignItems:'center',gap:11,paddingVertical:11,borderBottomWidth:1,borderColor:'#1D383C',minHeight:76},
 trackNumber:{width:28,textAlign:'center',color:'#9DB4B0',fontSize:14,fontWeight:'800'},
 trackMain:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:12},
 trackText:{flex:1,minWidth:0},
 trackTitle:{color:c.ink,fontSize:14,fontWeight:'900'},
 nowPlaying:{color:c.aqua},
 trackMeta:{color:'#A8C2B9',fontSize:12,marginTop:4},
 trackAvailability:{color:'#72DCC5',fontSize:12,marginTop:5,fontWeight:'800'},
 trackDetail:{paddingHorizontal:8,paddingVertical:10},
 trackDetailText:{color:'#C2D7D3',fontSize:22,fontWeight:'900'},
 trackInactive:{width:41,height:41,borderRadius:22,backgroundColor:'#163B36',borderWidth:1,borderColor:'#2D6758',alignItems:'center',justifyContent:'center'},
 trackInactiveText:{color:'#9AE0CF',fontSize:17},
 seeMore:{alignSelf:'flex-start',marginTop:14,paddingVertical:11},
 seeMoreText:{color:c.aqua,fontSize:14,fontWeight:'900'},
 authorized:{marginTop:20},authorizedTitle:{fontSize:16,color:c.ink,fontWeight:'900',marginBottom:13},
 releaseRail:{gap:14,paddingBottom:7,paddingRight:20},
 releaseRailCard:{width:174},
 releaseGrid:{flexDirection:'row',flexWrap:'wrap',gap:16},
 releaseGridCard:{width:'30%',minWidth:145,maxWidth:220,flexGrow:1},
 relatedGrid:{flexDirection:'row',gap:13,flexWrap:'wrap'},
 relatedCard:{backgroundColor:'#10272B',borderWidth:1,borderColor:'#244B45',borderRadius:16,padding:13,flexDirection:'row',alignItems:'center',gap:15,flexBasis:'45%',flexGrow:1,minWidth:245},
 relatedCardWide:{flexBasis:'30%',minWidth:255},
 relatedImage:{position:'relative'},
 relatedLogo:{position:'absolute',bottom:-8,right:-10},
 relatedName:{color:c.ink,fontWeight:'900',fontSize:14},
 relatedCaption:{color:'#98B8B0',fontSize:12,marginTop:5},
 relatedLink:{color:c.aqua,fontSize:12,fontWeight:'900',marginTop:8},
 aboutPanel:{backgroundColor:'#10272A',borderWidth:1,borderColor:'#285D53',padding:24,borderRadius:18,marginBottom:29},
 aboutTitleRow:{flexDirection:'row',alignItems:'center',gap:18,marginBottom:16},
 aboutTitle:{color:c.ink,fontSize:22,fontWeight:'900'},
 aboutCountry:{color:c.aqua,fontSize:14,fontWeight:'800',marginTop:7},
 aboutBody:{color:'#CDE2DC',fontSize:14,lineHeight:23},
 aboutNote:{fontSize:12,color:'#9BBAB0',lineHeight:19,marginTop:23}
});

