import React,{useCallback,useState} from 'react';
import {View,Text,Image,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useFocusEffect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {useMusicPlayer} from '../../src/player';
import {MusicScreen} from '../../src/ui';
import {Cover,PageTitle,Section,SongLine,GenreTile,AlbumTile,PlaylistTile,EmptyPanel,ErrorText,HorizontalRail,Grid,ink} from '../../src/design';
import {colors as c} from '../../src/theme';
import {useLocalAudio} from '../../src/local-audio';
import ReferencePlay from '../../src/reference-play';

const rose=require('../../assets/rose.jpg');

export default function Home(){
 const {token,user}=useSession();
 const {width}=useWindowDimensions();
 const wide=width>=1000;
 const {playSong}=useMusicPlayer(),local=useLocalAudio();
 const [songs,setSongs]=useState([]),[genres,setGenres]=useState([]),[recent,setRecent]=useState([]),[playlists,setPlaylists]=useState([]),[albums,setAlbums]=useState([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(()=>{
   if(!token)return;
   let live=true;
   setLoading(true);setError('');
   Promise.allSettled([
     request('/songs?limit=50',{token}),request('/genres',{token}),request('/me/recent',{token}),
     request('/me/playlists',{token}),request('/albums',{token})
   ]).then(result=>{
     if(!live)return;
     const val=i=>result[i].status==='fulfilled'?result[i].value:null;
     setSongs(val(0)?.songs||[]);setGenres(val(1)||[]);
     setRecent(val(2)||[]);setPlaylists(val(3)||[]);setAlbums(val(4)||[]);
     if(result[0].status==='rejected')setError(result[0].reason?.message||'No se pudo cargar el catálogo.');
   }).finally(()=>{if(live)setLoading(false);});
   return ()=>{live=false;};
 },[token]);
 useFocusEffect(load);
 const top=songs[0];
 const trending=[...songs].sort((a,b)=>(b.reproducciones||0)-(a.reproducciones||0)).slice(0,6);
 async function featurePlay(){if(!top)return router.push('/(tabs)/search');try{await playSong(top,songs);router.push('/player');}catch(e){setError(e.message);}}
 const name=user?.nombre?.trim()?.split(' ')[0]||'melómano';
 return <MusicScreen innerMaxWidth={1220}>
   <View style={styles.topBar}><Text style={styles.logo}>♫  Music<Text style={{color:c.aqua}}>Alg</Text></Text>
     <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/notifications')} style={styles.notification}><Text style={styles.notificationIcon}>♧</Text></TouchableOpacity>
   </View>
   <PageTitle eyebrow="TU MÚSICA, TU ESPACIO" title={`¡Hola, ${name}!`} subtitle="Descubre, escucha y comparte tu propia música."/>
   <TouchableOpacity onPress={()=>router.push('/(tabs)/search')} style={styles.search} accessibilityRole="button">
     <Text style={styles.searchIcon}>⌕</Text><Text style={styles.searchText}>Buscar canciones, artistas, álbumes…</Text><Text style={styles.searchArrow}>›</Text>
   </TouchableOpacity>
   <View style={[styles.hero,wide&&{minHeight:290}]}>
     <Image source={rose} resizeMode="cover" style={[StyleSheet.absoluteFillObject,{opacity:.22}]}/>
     <View style={styles.heroGlow}/>
     <View style={styles.heroContent}><Text style={styles.heroKicker}>{top?'NUEVO EN MUSICALG':'TU ESPACIO MUSICAL'}</Text>
       <Text style={styles.heroTitle}>{top?top.nombre:'Tu próxima canción favorita te espera.'}</Text>
       <Text style={styles.heroSub}>{top?top.artistaNombre:'Explora los géneros y descubre las primeras publicaciones de la comunidad.'}</Text>
       <TouchableOpacity onPress={featurePlay} style={styles.cta} accessibilityRole="button">
         <Text style={styles.ctaText}>{top?'▶  Escuchar ahora':'⌕  Explorar música'}</Text>
       </TouchableOpacity>
     </View>
     {wide&&top&&<Cover uri={top.portadaUrl} size={207} style={styles.heroCover}/>}
   </View>
   <View style={styles.shortcuts}>
     {[['♫','Explorar','/(tabs)/search'],['♬','Mi biblioteca','/(tabs)/library'],['♡','Favoritos','/favorites'],['＋','Crear música','/my-music']].map(([icon,title,target])=>
       <TouchableOpacity key={title} accessibilityRole="button" onPress={()=>router.push(target)} style={styles.shortcut}>
         <Text style={styles.shortcutIcon}>{icon}</Text><Text style={styles.shortcutLabel}>{title}</Text>
       </TouchableOpacity>
     )}
   </View>
   {!!local.count&&<Section title="Escucha tu electrónica" subtitle={`${local.count} MP3 seleccionados de tu laptop · Reproduce y sigue navegando`}
     onMore={()=>router.push('/(tabs)/search')}>
     <View style={wide&&styles.twoCol}>
       <View style={{flex:1,minWidth:0}}>
         {local.catalog.filter(item=>local.hasFile(item.clave)).slice(0,wide?3:6).map((item,i)=>
           <View key={item.clave} style={styles.localSong}>
             <TouchableOpacity accessibilityRole="button" style={styles.localInfo}
               onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:item.clave}})}>
               <Cover uri={item.albumId?.portadaUrl||item.artistaId?.fotoUrl} size={51} index={i}/>
               <View style={{flex:1,minWidth:0}}>
                 <Text style={styles.localTitle} numberOfLines={1}>{item.nombre}</Text>
                 <Text style={styles.localArtist} numberOfLines={1}>{item.artistaNombre}</Text>
               </View>
             </TouchableOpacity>
             <ReferencePlay track={item} queue={local.catalog} compact/>
           </View>)}
       </View>
       {wide&&<View style={{flex:1,minWidth:0}}>
         {local.catalog.filter(item=>local.hasFile(item.clave)).slice(3,6).map((item,i)=>
           <View key={item.clave} style={styles.localSong}>
             <TouchableOpacity accessibilityRole="button" style={styles.localInfo}
               onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:item.clave}})}>
               <Cover uri={item.albumId?.portadaUrl||item.artistaId?.fotoUrl} size={51} index={i+3}/>
               <View style={{flex:1,minWidth:0}}>
                 <Text style={styles.localTitle} numberOfLines={1}>{item.nombre}</Text>
                 <Text style={styles.localArtist} numberOfLines={1}>{item.artistaNombre}</Text>
               </View>
             </TouchableOpacity>
             <ReferencePlay track={item} queue={local.catalog} compact/>
           </View>)}
       </View>}
     </View>
   </Section>}
   <ErrorText message={error}/>
   {loading&&<ActivityIndicator style={{marginVertical:22}} color={c.aqua}/>}
   {!!recent.length&&<Section title="Escuchadas recientemente" onMore={()=>router.push('/(tabs)/library')}>
      <HorizontalRail>{recent.slice(0,8).map((song,i)=><TouchableOpacity key={song._id} style={styles.railTile}
        accessibilityRole="button" onPress={()=>router.push({pathname:'/song/[id]',params:{id:song._id}})}>
        <Cover uri={song.portadaUrl} size={140} index={i}/><Text numberOfLines={1} style={styles.railTitle}>{song.nombre}</Text><Text numberOfLines={1} style={styles.railMeta}>{song.artistaNombre}</Text>
      </TouchableOpacity>)}</HorizontalRail>
   </Section>}
   <Section title="Nuevos lanzamientos" subtitle="Canciones publicadas en MusicAlg" onMore={()=>router.push('/(tabs)/search')}>
     {songs.length?<View style={[wide&&styles.twoCol]}>
       <View style={{flex:1,minWidth:0}}>{songs.slice(0,wide?4:6).map((song,i)=>
         <SongLine key={song._id} song={song} index={i} queue={songs} onError={setError}/>)}</View>
       {wide&&<View style={{flex:1,minWidth:0}}>{songs.slice(4,8).map((song,i)=>
         <SongLine key={song._id} song={song} index={i+4} onError={setError}/>)}</View>}
     </View>:!loading&&<EmptyPanel title="Aún no hay canciones publicadas" description="Cuando los creadores compartan su música y sea aprobada, la encontrarás aquí." button="Explorar géneros" onPress={()=>router.push('/(tabs)/search')}/>}
   </Section>
   {!!genres.length&&<Section title="Explora tus géneros" subtitle="Encuentra el estilo que va contigo" onMore={()=>router.push('/(tabs)/search')}>
     <Grid>{genres.slice(0,8).map((g,i)=><GenreTile key={g._id} genre={g} index={i}
        onPress={()=>router.push({pathname:'/(tabs)/search',params:{genre:g._id}})}/>)}</Grid>
   </Section>}
   {!!trending.length&&<Section title="Lo más escuchado" subtitle="Clasificación según reproducciones reales">
     <View style={[wide&&styles.twoCol]}>{trending.slice(0,wide?3:6).map((song,i)=>
       <View key={song._id} style={{flex:1,minWidth:0}}><SongLine song={song} index={i} queue={songs} onError={setError}/></View>)}
     </View>
   </Section>}
   {!!playlists.length&&<Section title="Tus playlists" onMore={()=>router.push('/(tabs)/library')}>
     <HorizontalRail>{playlists.slice(0,8).map((p,i)=><View key={p._id} style={styles.railTile}>
       <PlaylistTile playlist={p} index={i} onPress={()=>router.push({pathname:'/playlist/[id]',params:{id:p._id}})}/></View>)}</HorizontalRail>
   </Section>}
   {!!albums.length&&<Section title="Álbumes en MusicAlg" onMore={()=>router.push('/(tabs)/search')}>
     <HorizontalRail>{albums.slice(0,8).map((album,i)=><View key={album._id} style={styles.railTile}>
       <AlbumTile album={album} index={i} onPress={()=>router.push({pathname:'/album/[id]',params:{id:album._id}})}/></View>)}</HorizontalRail>
   </Section>}
   <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/my-music')} style={styles.creator}>
      <View style={styles.creatorIcon}><Text style={{fontSize:28,color:c.aqua}}>♫</Text></View>
      <View style={{flex:1,minWidth:0}}><Text style={styles.creatorTitle}>Tu música merece ser escuchada</Text>
        <Text style={styles.creatorSub}>Sube tus canciones originales y sigue su revisión.</Text></View>
      <Text style={{color:c.aqua,fontSize:25}}>›</Text>
   </TouchableOpacity>
 </MusicScreen>;
}
const styles=StyleSheet.create({
 topBar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:20},
 logo:{fontSize:21,color:c.ink,fontWeight:'900'},notification:{width:39,height:39,alignItems:'center',justifyContent:'center',backgroundColor:ink.panelAlt,borderRadius:20,borderWidth:1,borderColor:ink.border},
 notificationIcon:{fontSize:24,color:c.aqua},search:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:'#102126',borderRadius:17,borderColor:ink.border,borderWidth:1,paddingHorizontal:17,minHeight:52,marginBottom:23,maxWidth:760},
 searchIcon:{fontSize:27,color:c.aqua},searchText:{flex:1,color:ink.muted,fontSize:13},searchArrow:{color:c.aqua,fontSize:22},
 hero:{position:'relative',backgroundColor:'#0C2929',borderWidth:1,borderColor:'#266E65',borderRadius:23,overflow:'hidden',minHeight:245,padding:26,marginBottom:21,justifyContent:'center'},
 heroGlow:{position:'absolute',right:-70,bottom:-130,width:340,height:330,borderRadius:180,backgroundColor:'rgba(20,176,144,.13)'},
 heroContent:{maxWidth:670,zIndex:1,flex:1,justifyContent:'center'},
 heroKicker:{fontSize:10,letterSpacing:2,color:c.aqua,fontWeight:'900'},heroTitle:{color:c.ink,fontSize:30,fontWeight:'900',letterSpacing:-1,marginTop:9,lineHeight:36,maxWidth:510},
 heroSub:{color:'#BDDCD6',fontSize:13,marginTop:9,marginBottom:18,maxWidth:450,lineHeight:21},
 heroCover:{position:'absolute',right:30,top:36},
 cta:{alignSelf:'flex-start',paddingVertical:13,paddingHorizontal:20,borderRadius:14,backgroundColor:c.aqua},
 ctaText:{color:'#002E29',fontWeight:'900',fontSize:13},
 shortcuts:{flexDirection:'row',gap:10,marginBottom:29,flexWrap:'wrap'},
 shortcut:{flexGrow:1,flexBasis:'20%',minWidth:114,minHeight:83,backgroundColor:ink.panel,borderColor:ink.border,borderWidth:1,borderRadius:15,alignItems:'center',justifyContent:'center',padding:10},
 shortcutIcon:{color:c.aqua,fontSize:24,fontWeight:'900'},shortcutLabel:{color:c.ink,marginTop:7,fontWeight:'750',fontSize:12,textAlign:'center'},
 localSong:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,borderBottomWidth:1,borderColor:'#264A42'},
 localInfo:{flex:1,minWidth:0,flexDirection:'row',gap:12,alignItems:'center'},
 localTitle:{fontSize:14,fontWeight:'900',color:c.ink},
 localArtist:{fontSize:11,color:ink.muted,marginTop:5},
 twoCol:{flexDirection:'row',gap:24},railTile:{width:140,minWidth:140},railTitle:{fontSize:13,fontWeight:'900',color:c.ink,marginTop:9},
 railMeta:{fontSize:11,color:ink.muted,marginTop:3},
 creator:{flexDirection:'row',alignItems:'center',gap:14,padding:17,backgroundColor:'#0E2928',borderWidth:1,borderColor:'#2B6B5E',borderRadius:17,marginTop:8,marginBottom:5},
 creatorIcon:{width:53,height:53,borderRadius:13,backgroundColor:'#164C43',alignItems:'center',justifyContent:'center'},
 creatorTitle:{color:c.ink,fontWeight:'900',fontSize:15},creatorSub:{color:ink.muted,marginTop:6,fontSize:12,lineHeight:18}
});
