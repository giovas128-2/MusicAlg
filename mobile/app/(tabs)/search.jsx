import React,{useEffect,useMemo,useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {MusicScreen} from '../../src/ui';
import {PageTitle,Section,SongLine,GenreTile,AlbumTile,Cover,EmptyPanel,ErrorText,Grid,Pill,ink} from '../../src/design';
import {colors as c} from '../../src/theme';

const tabs=['Todo','Canciones','Artistas','Álbumes'];
export default function Search(){
  const {genre}=useLocalSearchParams();
  const {token}=useSession();
  const {width}=useWindowDimensions();
  const wide=width>=900;
  const [query,setQuery]=useState('');
  const [tab,setTab]=useState('Todo');
  const [genres,setGenres]=useState([]);
  const [selected,setSelected]=useState(typeof genre==='string'?genre:'');
  const [artists,setArtists]=useState([]),[albums,setAlbums]=useState([]),[songs,setSongs]=useState([]);
  const [loading,setLoading]=useState(true),[error,setError]=useState('');

  useEffect(()=>{if(typeof genre==='string')setSelected(genre);},[genre]);
  useEffect(()=>{
    if(!token)return;
    let active=true;
    Promise.allSettled([request('/genres',{token}),request('/artists',{token}),request('/albums',{token})])
      .then(r=>{if(!active)return;
        if(r[0].status==='fulfilled')setGenres(r[0].value||[]);
        if(r[1].status==='fulfilled')setArtists(r[1].value||[]);
        if(r[2].status==='fulfilled')setAlbums(r[2].value||[]);
      });
    return()=>{active=false;};
  },[token]);
  useEffect(()=>{
    if(!token)return;
    let active=true;
    const timer=setTimeout(()=>{
      setLoading(true);setError('');
      const params=`?limit=50&q=${encodeURIComponent(query.trim())}${selected?`&generoId=${encodeURIComponent(selected)}`:''}`;
      request('/songs'+params,{token}).then(r=>{if(active)setSongs(r.songs||[])})
        .catch(e=>{if(active)setError(e.message)})
        .finally(()=>{if(active)setLoading(false)});
    },250);
    return()=>{active=false;clearTimeout(timer);};
  },[query,selected,token]);

  const term=query.trim().toLocaleLowerCase('es');
  const foundArtists=useMemo(()=>artists.filter(a=>!term||a.nombreArtistico?.toLocaleLowerCase('es').includes(term)),[artists,term]);
  const foundAlbums=useMemo(()=>albums.filter(a=>!term||[a.nombre,a.artistaId?.nombreArtistico].some(v=>String(v||'').toLocaleLowerCase('es').includes(term))),[albums,term]);
  const showSongs=tab==='Todo'||tab==='Canciones',showArtists=tab==='Todo'||tab==='Artistas',showAlbums=tab==='Todo'||tab==='Álbumes';
  return <MusicScreen innerMaxWidth={1180}>
    <PageTitle eyebrow="ENCUENTRA TU SONIDO" title="Explorar música" subtitle="Busca canciones, artistas, álbumes y géneros de MusicAlg."/>
    <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/electronica')}
      style={styles.featureReference}>
      <View style={styles.featureIcon}><Text style={{fontSize:25,color:c.aqua}}>♫</Text></View>
      <View style={{flex:1,minWidth:0}}><Text style={styles.featureTitle}>Clásicos de electrónica</Text>
        <Text style={styles.featureSub}>Explora fichas de artistas y canciones famosas (sin audio)</Text></View>
      <Text style={{fontSize:26,color:c.aqua}}>›</Text>
    </TouchableOpacity>
    <View style={styles.searchBar}><Text style={styles.magnify}>⌕</Text>
      <TextInput value={query} onChangeText={setQuery} placeholder="¿Qué quieres escuchar hoy?"
        accessibilityLabel="Buscar en MusicAlg" autoCapitalize="none" autoCorrect={false}
        placeholderTextColor={c.muted} style={styles.searchInput}/>
      {!!query&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={()=>setQuery('')} style={styles.clear}><Text style={{color:c.ink,fontSize:20}}>×</Text></TouchableOpacity>}
    </View>
    <View style={styles.filters}>{tabs.map(t=><Pill key={t} label={t} active={tab===t} onPress={()=>setTab(t)}/>)}</View>
    <ErrorText message={error}/>
    {!term&&<Section title="Explorar por género" subtitle="Filtra el catálogo por el estilo que más te gusta.">
      <Grid>{genres.map((g,i)=><GenreTile genre={g} key={g._id} index={i} compact onPress={()=>{setSelected(selected===g._id?'':g._id);setTab('Canciones');}}/>)}</Grid>
      {!genres.length&&<EmptyPanel title="No hay géneros disponibles" description="El catálogo de géneros se mostrará cuando el servidor esté conectado."/>}
    </Section>}
    {!!selected&&<TouchableOpacity onPress={()=>setSelected('')} style={styles.selected} accessibilityRole="button">
      <Text style={styles.selectedText}>Filtro: {genres.find(g=>g._id===selected)?.nombre||'Género seleccionado'}  ×  Quitar</Text>
    </TouchableOpacity>}
    {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:22}}/>}
    {showSongs&&<Section title={term||selected?'Resultados en canciones':'Canciones disponibles'} subtitle={!loading?`${songs.length} canciones en el catálogo`:undefined}>
      {songs.length?<View style={wide?styles.columns:undefined}>
        <View style={styles.column}>{songs.slice(0,wide?Math.ceil(songs.length/2):songs.length).map((s,i)=><SongLine song={s} key={s._id} index={i} queue={songs} onError={setError}/>)}</View>
        {wide&&<View style={styles.column}>{songs.slice(Math.ceil(songs.length/2)).map((s,i)=><SongLine song={s} key={s._id} index={i+10} onError={setError}/>)}</View>}
      </View>:!loading&&<EmptyPanel icon="⌕" title="No encontramos canciones" description="Prueba otro nombre, género o vuelve más adelante para descubrir nuevos lanzamientos."/>}
    </Section>}
    {showArtists&&!selected&&<Section title={term?'Artistas encontrados':'Artistas de MusicAlg'}>
      {foundArtists.length?<View style={styles.artistGrid}>{foundArtists.map((a,i)=><TouchableOpacity key={a._id}
        style={styles.artist} accessibilityRole="button" activeOpacity={.8}
        onPress={()=>router.push({pathname:'/artist/[id]',params:{id:a._id}})}>
        <Cover uri={a.fotoUrl} size={wide?116:88} shape="circle" index={i}/>
        <Text style={styles.artistName} numberOfLines={2}>{a.nombreArtistico}</Text>
        <Text style={styles.artistLabel}>Artista</Text>
      </TouchableOpacity>)}</View>:<EmptyPanel icon="♙" title="Aún no hay perfiles de artistas" description="Cuando se publiquen perfiles, podrás descubrir aquí sus canciones y álbumes."/>}
    </Section>}
    {showAlbums&&!selected&&<Section title={term?'Álbumes encontrados':'Explorar álbumes'}>
      {foundAlbums.length?<Grid>{foundAlbums.map((album,i)=><AlbumTile key={album._id} album={album} index={i}
        onPress={()=>router.push({pathname:'/album/[id]',params:{id:album._id}})}/>)}</Grid>:
        <EmptyPanel icon="▣" title="Todavía no hay álbumes" description="Los álbumes que se publiquen en MusicAlg aparecerán aquí."/>}
    </Section>}
  </MusicScreen>;
}
const styles=StyleSheet.create({
  featureReference:{flexDirection:'row',alignItems:'center',gap:13,backgroundColor:'#0F302D',borderWidth:1,borderColor:'#2B7C6B',padding:13,borderRadius:17,marginBottom:19},
  featureIcon:{width:47,height:47,borderRadius:13,backgroundColor:'#174C43',alignItems:'center',justifyContent:'center'},
  featureTitle:{fontSize:15,fontWeight:'900',color:c.ink},featureSub:{color:ink.muted,fontSize:11,lineHeight:17,marginTop:6},
  searchBar:{flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:'#2C625D',backgroundColor:'#12252A',borderRadius:18,maxWidth:850,paddingHorizontal:16,marginBottom:17,minHeight:57},
  magnify:{fontSize:29,color:c.aqua,marginRight:13},searchInput:{flex:1,color:c.ink,fontSize:14,minHeight:54},
  clear:{padding:9},filters:{flexDirection:'row',flexWrap:'wrap',marginBottom:24,gap:4},
  selected:{alignSelf:'flex-start',padding:10,borderRadius:10,backgroundColor:'#0F4940',marginBottom:19},
  selectedText:{color:c.aqua,fontWeight:'800',fontSize:12},columns:{flexDirection:'row',gap:24},
  column:{flex:1,minWidth:0},artistGrid:{flexDirection:'row',flexWrap:'wrap',gap:17},
  artist:{width:128,alignItems:'center',marginBottom:13},artistName:{color:c.ink,fontWeight:'800',fontSize:13,marginTop:11,textAlign:'center'},
  artistLabel:{color:ink.muted,fontSize:11,marginTop:4}
});
