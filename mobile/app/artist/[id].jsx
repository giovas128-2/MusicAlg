import React,{useEffect,useMemo,useState} from 'react';
import {View,Text,Image,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useSession} from '../../src/session';
import {useMusicPlayer} from '../../src/player';
import {request} from '../../src/api';
import {MusicScreen} from '../../src/ui';
import {Cover,Section,AlbumTile,SongLine,EmptyPanel,ErrorText,Hoverable,GradientButton,OutlineButton,Pill,ink,mediaUrl} from '../../src/design';
import Icon from '../../src/icons';
import {colors as c} from '../../src/theme';

const pages=[
  {key:'resumen',label:'Resumen'},{key:'canciones',label:'Canciones'},
  {key:'albumes',label:'Discografía'},{key:'relacionados',label:'Relacionados'},
  {key:'acerca',label:'Acerca de'}
];
function normalizeIds(a){return new Set((a||[]).map(value=>String(value)))}

export default function ArtistDetail(){
  const {id}=useLocalSearchParams();
  const {token,ready}=useSession();
  const {playSong}=useMusicPlayer();
  const {width}=useWindowDimensions();
  const wide=width>=1450;
  const [record,setRecord]=useState(null);
  const [artists,setArtists]=useState([]);
  const [page,setPage]=useState('resumen');
  const [following,setFollowing]=useState(false);
  const [followBusy,setFollowBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');

  useEffect(()=>{
    setPage('resumen');setNotice('');setRecord(null);setFollowing(false);
  },[id]);
  useEffect(()=>{
    if(!token||typeof id!=='string')return;
    let live=true;
    setLoading(true);setError('');
    Promise.allSettled([
      request('/artists/'+encodeURIComponent(id),{token}),
      request('/artists',{token}),
      request('/me/artist-follows',{token})
    ]).then(results=>{
      if(!live)return;
      if(results[0].status==='fulfilled')setRecord(results[0].value);
      else setError(results[0].reason?.message||'No se pudo cargar este artista.');
      if(results[1].status==='fulfilled')setArtists(results[1].value||[]);
      if(results[2].status==='fulfilled')
        setFollowing((results[2].value?.artistIds||[]).map(String).includes(String(id)));
    }).finally(()=>{if(live)setLoading(false)});
    return()=>{live=false};
  },[token,id]);

  const artist=record?.artist;
  const songs=record?.songs||[];
  const albums=record?.albums||[];
  const related=useMemo(()=>{
    if(!artist)return [];
    const own=normalizeIds(artist.generos);
    const pool=artists.filter(other=>String(other._id)!==String(id));
    return pool.sort((a,b)=>{
      const score=x=>(x.generos||[]).filter(g=>own.has(String(g))).length;
      return score(b)-score(a);
    }).slice(0,6);
  },[artists,artist,id]);

  async function toggleFollow(){
    if(!artist||followBusy)return;
    setFollowBusy(true);setError('');setNotice('');
    const next=!following;
    try{
      await request('/me/artist-follows/'+encodeURIComponent(String(artist._id)),{
        token,method:next?'PUT':'DELETE'
      });
      setFollowing(next);
      setNotice(next?'Ahora sigues a este artista.':'Dejaste de seguir a este artista.');
    }catch(e){setError(e.message)}
    finally{setFollowBusy(false)}
  }
  async function play(shuffle=false){
    if(!songs.length)return;
    const song=shuffle?songs[Math.floor(Math.random()*songs.length)]:songs[0];
    try{await playSong(song,songs)}catch(e){setError(e.message)}
  }
  if(ready&&!token)return <Redirect href="/login"/>;
  return <MusicScreen innerMaxWidth={1180} contentContainerStyle={{paddingTop:20}}>
    <Hoverable onPress={()=>router.back()} hoverStyle={{opacity:.8}} style={styles.back}>
      <Icon name="left" size={17} color={c.aqua}/>
      <Text style={styles.backLabel}>Volver a descubrir</Text>
    </Hoverable>
    {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:30}}/>}
    <ErrorText message={error}/>
    {!!notice&&<Text style={styles.notice}>{notice}</Text>}
    {!!artist&&<>
      <View style={styles.hero}>
        {artist.fotoUrl&&<Image source={{uri:mediaUrl(artist.fotoUrl)}} resizeMode="cover" style={styles.heroBackdrop}/>}
        <LinearGradient colors={['rgba(21,53,51,.88)','rgba(13,22,26,.96)','#131619']}
          start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
        <View style={[styles.heroInner,wide&&styles.heroWide]}>
          <Cover uri={artist.fotoUrl} size={wide?190:148} shape="circle" style={styles.portrait}/>
          <View style={styles.heroInfo}>
            <View style={styles.verified}><Icon name="wave" color={c.aqua} size={16}/>
              <Text style={styles.verifiedText}>ARTISTA EN MUSICALG</Text></View>
            <Text style={[styles.artistName,wide&&styles.artistNameWide]} numberOfLines={3}>{artist.nombreArtistico}</Text>
            <Text style={styles.heroMeta}>{songs.length} canciones publicadas  ·  {albums.length} lanzamientos{artist.pais?'  ·  '+artist.pais:''}</Text>
            {!!artist.descripcion&&<Text numberOfLines={3} style={styles.heroDescription}>{artist.descripcion}</Text>}
            {!!artist.estilos?.length&&<View style={styles.genreList}>
              {artist.estilos.slice(0,6).map(tag=><View key={tag} style={styles.genre}><Text style={styles.genreText}>{tag}</Text></View>)}
            </View>}
          </View>
        </View>
      </View>
      <View style={styles.actions}>
        <GradientButton icon="play" onPress={()=>play()} disabled={!songs.length}>Reproducir</GradientButton>
        <OutlineButton icon={following?'heart':'plus'} onPress={toggleFollow} disabled={followBusy}>
          {following?'Siguiendo':'Seguir artista'}
        </OutlineButton>
        {songs.length>1&&<OutlineButton icon="shuffle" onPress={()=>play(true)}>Aleatorio</OutlineButton>}
      </View>
      <View style={styles.tabBar}>
        {pages.map(item=><Pill key={item.key} label={item.label} active={page===item.key} onPress={()=>setPage(item.key)}/>)}
      </View>

      {(page==='resumen'||page==='canciones')&&<Section
        title={page==='resumen'?'Canciones populares':'Canciones de '+artist.nombreArtistico}
        subtitle={songs.length?''+songs.length+' canciones que puedes reproducir':'Todavía no hay canciones publicadas'}>
        {songs.length?(page==='resumen'?songs.slice(0,5):songs)
          .map((song,i)=><SongLine key={song._id} song={song} index={i} numbered queue={songs} onError={setError}/>):
          <EmptyPanel icon="music" title="Aquí aparecerá su música"
            description="Las canciones estarán disponibles cuando un administrador apruebe su publicación."/>}
        {page==='resumen'&&songs.length>5&&<Hoverable onPress={()=>setPage('canciones')} style={styles.more}>
          <Text style={styles.moreLabel}>Ver todas las canciones</Text><Icon name="right" size={16} color={c.aqua}/>
        </Hoverable>}
      </Section>}

      {(page==='resumen'||page==='albumes')&&<Section
        title={page==='resumen'?'Álbumes y sencillos':'Discografía'}
        subtitle={albums.length+' lanzamientos registrados'}
        onMore={page==='resumen'&&albums.length?()=>setPage('albumes'):undefined}>
        {albums.length?<View style={styles.albumGrid}>
          {(page==='resumen'?albums.slice(0,6):albums).map((album,i)=>
            <View key={album._id} style={styles.albumItem}>
              <AlbumTile album={{...album,artistaId:artist}} index={i}
                onPress={()=>router.push({pathname:'/album/[id]',params:{id:album._id}})}/>
            </View>)}
        </View>:<EmptyPanel title="No hay lanzamientos todavía" description="Los álbumes y sencillos aparecerán cuando estén registrados."/>}
      </Section>}

      {(page==='resumen'||page==='relacionados')&&<Section
        title="También puedes escuchar" subtitle="Descubre otros perfiles en MusicAlg"
        onMore={page==='resumen'?()=>setPage('relacionados'):undefined}>
        {related.length?<View style={styles.relatedGrid}>
          {(page==='resumen'?related.slice(0,4):related).map((item,i)=>
            <Hoverable key={item._id} onPress={()=>router.push({pathname:'/artist/[id]',params:{id:item._id}})}
              hoverStyle={{backgroundColor:'#2B3033',borderColor:'rgba(107,245,207,.35)'}} style={styles.relatedCard}>
              <Cover uri={item.fotoUrl} size={74} shape="circle" index={i}/>
              <View style={{flex:1,minWidth:0}}>
                <Text numberOfLines={1} style={styles.relatedTitle}>{item.nombreArtistico}</Text>
                <Text style={styles.relatedSub}>Ver artista</Text>
              </View><Icon name="right" size={18} color={c.aqua}/>
            </Hoverable>)}
        </View>:<EmptyPanel title="Más artistas próximamente" description="Aquí verás perfiles de artistas del catálogo."/>}
      </Section>}

      {page==='acerca'&&<View style={styles.about}>
        <Text style={styles.aboutTitle}>Acerca de {artist.nombreArtistico}</Text>
        <Text style={styles.aboutBody}>{artist.descripcion||'Biografía pendiente de completar.'}</Text>
        {!!artist.pais&&<Text style={styles.aboutMeta}>País: {artist.pais}</Text>}
        <Text style={styles.aboutNote}>MusicAlg reproduce únicamente las grabaciones publicadas y autorizadas de su catálogo.</Text>
      </View>}
    </>}
  </MusicScreen>;
}

const styles=StyleSheet.create({
  back:{flexDirection:'row',alignItems:'center',gap:7,alignSelf:'flex-start',paddingVertical:11,marginBottom:12},
  backLabel:{color:c.aqua,fontSize:14,fontWeight:'850'},
  notice:{color:'#A3FFE5',padding:12,borderRadius:12,backgroundColor:'#1B4941',marginBottom:14},
  hero:{minHeight:280,borderRadius:24,backgroundColor:'#132225',overflow:'hidden',borderWidth:1,borderColor:'rgba(107,245,207,.13)'},
  heroBackdrop:{position:'absolute',right:0,top:0,bottom:0,width:'100%',height:'100%',opacity:.24},
  heroInner:{padding:27,gap:22,alignItems:'flex-start'},
  heroWide:{padding:35,flexDirection:'row',alignItems:'center',gap:30},
  portrait:{borderWidth:4,borderColor:'rgba(255,255,255,.2)'},
  heroInfo:{flex:1,minWidth:0},
  verified:{flexDirection:'row',alignItems:'center',gap:8,marginBottom:12},
  verifiedText:{fontSize:11,color:c.aqua,letterSpacing:2,fontWeight:'900'},
  artistName:{fontSize:35,fontWeight:'900',color:'#FFFFFF',letterSpacing:-1.2,lineHeight:40},
  artistNameWide:{fontSize:54,lineHeight:60},
  heroMeta:{fontSize:14,color:'#C3D6D1',marginTop:13,fontWeight:'700'},
  heroDescription:{fontSize:14,color:'#D9E6E2',marginTop:14,lineHeight:21,maxWidth:640},
  genreList:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:14},
  genre:{backgroundColor:'rgba(107,245,207,.09)',paddingHorizontal:12,paddingVertical:7,borderRadius:20,borderWidth:1,borderColor:'rgba(107,245,207,.19)'},
  genreText:{fontSize:12,color:'#C3F7E6',fontWeight:'800'},
  actions:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:11,marginTop:21,marginBottom:26},
  tabBar:{flexDirection:'row',flexWrap:'wrap',gap:6,paddingBottom:15,marginBottom:24,borderBottomWidth:1,borderBottomColor:'rgba(255,255,255,.08)'},
  more:{flexDirection:'row',alignItems:'center',gap:6,alignSelf:'flex-start',paddingVertical:11,marginTop:9},
  moreLabel:{color:c.aqua,fontSize:14,fontWeight:'900'},
  albumGrid:{flexDirection:'row',flexWrap:'wrap',gap:17},
  albumItem:{width:175,minWidth:154,flexGrow:1,maxWidth:225},
  relatedGrid:{flexDirection:'row',flexWrap:'wrap',gap:12},
  relatedCard:{width:'45%',minWidth:230,flexGrow:1,borderRadius:16,padding:12,
    backgroundColor:'#202429',borderWidth:1,borderColor:'rgba(255,255,255,.06)',flexDirection:'row',alignItems:'center',gap:13},
  relatedTitle:{fontSize:15,fontWeight:'900',color:'#F5FAF8'},
  relatedSub:{fontSize:13,color:c.aqua,marginTop:5},
  about:{padding:28,backgroundColor:'#202429',borderRadius:20,borderWidth:1,borderColor:'rgba(255,255,255,.07)'},
  aboutTitle:{fontSize:24,color:c.ink,fontWeight:'900',marginBottom:12},
  aboutBody:{fontSize:15,lineHeight:24,color:'#C9D3D1'},
  aboutMeta:{marginTop:17,color:c.aqua,fontSize:14,fontWeight:'800'},
  aboutNote:{marginTop:23,fontSize:13,color:ink.muted,lineHeight:20}
});
