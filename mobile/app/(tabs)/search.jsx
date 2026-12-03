import React,{useEffect,useMemo,useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions,Platform} from 'react-native';
import {router,useLocalSearchParams} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {MusicScreen} from '../../src/ui';
import {PageTitle,Section,SongLine,GenreTile,AlbumTile,Cover,ArtistLogo,EmptyPanel,ErrorText,Grid,Pill,Hoverable,ink} from '../../src/design';
import {useShell} from '../../src/shell-context';
import Icon from '../../src/icons';
import {colors as c} from '../../src/theme';
import {useLocalAudio} from '../../src/local-audio';
import LocalAudioSetup from '../../src/local-audio-setup';
import ReferencePlay from '../../src/reference-play';

const tabs=['Todo','Canciones','Artistas','Álbumes'];
export default function Search(){
  const {genre,q}=useLocalSearchParams();
  const {desktop}=useShell();
  const {token}=useSession();
  const localAudio=useLocalAudio();
  const {width}=useWindowDimensions();
  const wide=width>=900;
  const [query,setQuery]=useState('');
  const [tab,setTab]=useState('Todo');
  const [genres,setGenres]=useState([]);
  const [selected,setSelected]=useState(typeof genre==='string'?genre:'');
  const [artists,setArtists]=useState([]),[albums,setAlbums]=useState([]),[songs,setSongs]=useState([]),[references,setReferences]=useState([]);
  const [loading,setLoading]=useState(true),[error,setError]=useState('');

  useEffect(()=>{if(typeof genre==='string')setSelected(genre);},[genre]);
  // El buscador de la barra superior (escritorio) envía el texto en el parámetro «q».
  useEffect(()=>{if(typeof q==='string')setQuery(q);},[q]);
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
      Promise.allSettled([
        request('/songs'+params,{token}),
        request('/referencias/electronica')
      ]).then(results=>{
        if(!active)return;
        if(results[0].status==='fulfilled')setSongs(results[0].value.songs||[]);
        else {setSongs([]);setError(results[0].reason?.message||'No se pudieron cargar las canciones.');}
        if(results[1].status==='fulfilled')setReferences(results[1].value||[]);
        else {setReferences([]);setError(results[1].reason?.message||'No se pudieron cargar las fichas musicales.');}
      }).finally(()=>{if(active)setLoading(false)});
    },250);
    return()=>{active=false;clearTimeout(timer);};
  },[query,selected,token]);

  const term=query.trim().toLocaleLowerCase('es');
  const normalize=text=>String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es').trim();
  const selectedGenre=genres.find(g=>String(g._id)===String(selected))?.nombre||'';
  const showElectronicReferences=!selected||normalize(selectedGenre)==='electronica';
  const visibleReferences=showElectronicReferences?references.filter(ref=>
    !term||[ref.nombre,ref.artistaNombre,ref.album].some(value=>normalize(value).includes(normalize(term)))
  ):[];
  const foundArtists=useMemo(()=>artists.filter(a=>
    (!selected||a.generos?.some(g=>String(g)===String(selected))) &&
    (!term||normalize(a.nombreArtistico).includes(normalize(term)))
  ),[artists,term,selected]);
  const foundAlbums=useMemo(()=>albums.filter(a=>
    (!selected||showElectronicReferences&&a.origen==='referencia') &&
    (!term||[a.nombre,a.artistaId?.nombreArtistico].some(v=>normalize(v).includes(normalize(term))))
  ),[albums,term,selected,showElectronicReferences]);
  const showSongs=tab==='Todo'||tab==='Canciones',showArtists=tab==='Todo'||tab==='Artistas',showAlbums=tab==='Todo'||tab==='Álbumes';
  return <MusicScreen innerMaxWidth={1180}>
    <PageTitle eyebrow="ENCUENTRA TU SONIDO" title={term?`Resultados para «${query.trim()}»`:'Explorar música'} subtitle={desktop?'Escribe en la barra superior para buscar canciones, artistas, álbumes y géneros.':'Busca canciones, artistas, álbumes y géneros de MusicAlg.'}/>
    {!desktop&&<View style={styles.searchBar}><Icon name="search" size={22} color={c.aqua}/>
      <TextInput value={query} onChangeText={setQuery} placeholder="¿Qué quieres escuchar hoy?"
        accessibilityLabel="Buscar en MusicAlg" autoCapitalize="none" autoCorrect={false}
        placeholderTextColor={c.muted} style={styles.searchInput}/>
      {!!query&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={()=>setQuery('')} style={styles.clear}><Icon name="close" size={18}/></TouchableOpacity>}
    </View>}
    {Platform.OS==='web'&&<LocalAudioSetup compact/>}
    <View style={styles.filters}>{tabs.map(t=><Pill key={t} label={t} active={tab===t} onPress={()=>setTab(t)}/>)}</View>
    <ErrorText message={error}/>
    {!term&&<Section title="Explorar por género" subtitle="Filtra el catálogo por el estilo que más te gusta.">
      <Grid>{genres.map((g,i)=><GenreTile genre={g} key={g._id} index={i} compact onPress={()=>{setSelected(selected===g._id?'':g._id);setTab('Canciones');}}/>)}</Grid>
      {!genres.length&&<EmptyPanel title="No hay géneros disponibles" description="El catálogo de géneros se mostrará cuando el servidor esté conectado."/>}
    </Section>}
    {!!selected&&<TouchableOpacity onPress={()=>setSelected('')} style={styles.selected} accessibilityRole="button">
      <Icon name="close" size={14} color={c.aqua}/><Text style={styles.selectedText}>Filtro: {genres.find(g=>g._id===selected)?.nombre||'Género seleccionado'} · Quitar</Text>
    </TouchableOpacity>}
    {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:22}}/>}
    {showSongs&&<Section title={term||selected?'Resultados en canciones':'Canciones disponibles'}
      subtitle={!loading?`${songs.length} con audio publicado · ${visibleReferences.length} fichas · ${localAudio.count} MP3 locales conectados`:undefined}>
      {!!songs.length&&<View style={{marginBottom:15}}>
        <Text style={styles.catalogHeading}>Canciones para escuchar</Text>
        <View style={wide?styles.columns:undefined}>
          <View style={styles.column}>{songs.slice(0,wide?Math.ceil(songs.length/2):songs.length).map((song,i)=>
            <SongLine song={song} key={song._id} index={i} queue={songs} onError={setError}/>)}</View>
          {wide&&<View style={styles.column}>{songs.slice(Math.ceil(songs.length/2)).map((song,i)=>
            <SongLine song={song} key={song._id} index={i+10} queue={songs} onError={setError}/>)}</View>}
        </View>
      </View>}
      {!!visibleReferences.length&&<View style={styles.references}>
        <Text style={styles.catalogHeading}>Electrónica · fichas de canciones famosas</Text>
        <Text style={styles.referencesInfo}>Puedes escuchar estas canciones con los MP3 de tu laptop. Las grabaciones no se publican ni se envían al servidor.</Text>
        {visibleReferences.map((item,i)=><View key={item.clave} style={styles.referenceEntry}>
        <TouchableOpacity accessibilityRole="button"
          accessibilityLabel={`Ver ficha de ${item.nombre}`}
          onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:item.clave}})}
          style={styles.referenceRow}>
          <Cover size={55} index={i} uri={item.albumId?.portadaUrl||item.artistaId?.fotoUrl}/>
          <View style={styles.referenceBody}>
            <Text style={styles.referenceTitle} numberOfLines={1}>{item.nombre}</Text>
            <Text style={styles.referenceArtist} numberOfLines={1}>{item.artistaNombre} · {item.albumId?.nombre||'Electrónica'}</Text>
            <Text style={styles.referenceBadge}>{localAudio.hasFile(item.clave)?'♫  Audio local listo':'Ficha informativa · Conecta tu carpeta'}</Text>
          </View>
          <Icon name="right" size={20} color={c.aqua}/>
        </TouchableOpacity>
        <ReferencePlay track={item} queue={visibleReferences} compact/>
        </View>)}
      </View>}
      {!loading&&!songs.length&&!visibleReferences.length&&<EmptyPanel icon="⌕"
        title="No encontramos canciones" description="Prueba otro nombre o género. Las fichas sin audio aparecerán dentro de Electrónica."/>}
    </Section>}
    {showArtists&&(!selected||showElectronicReferences)&&<Section title={term?'Artistas encontrados':'Artistas de MusicAlg'}>
      {foundArtists.length?<View style={styles.artistGrid}>{foundArtists.map((a,i)=><Hoverable key={a._id}
        style={styles.artist} accessibilityLabel={'Abrir perfil de '+a.nombreArtistico}
        hoverStyle={{backgroundColor:'rgba(42,242,208,.08)',transform:[{translateY:-4}]}}
        onPress={()=>router.push({pathname:'/artist/[id]',params:{id:a._id}})}>
        <View style={styles.artistArtwork}>
          <Cover uri={a.fotoUrl} size={wide?116:88} shape="circle" index={i}/>
          {!!a.logoUrl&&<View style={styles.artistLogoOverlay}>
            <ArtistLogo uri={a.logoUrl} size={wide?62:52}/>
          </View>}
        </View>
        <Text style={styles.artistName} numberOfLines={2}>{a.nombreArtistico}</Text>
        <Text style={styles.artistLabel}>Ver perfil ›</Text>
      </Hoverable>)}</View>:<EmptyPanel icon="♙" title="Aún no hay perfiles de artistas" description="Cuando se publiquen perfiles, podrás descubrir aquí sus canciones y álbumes."/>}
    </Section>}
    {showAlbums&&(!selected||showElectronicReferences)&&<Section title={term?'Álbumes encontrados':'Explorar álbumes y sencillos'}>
      {foundAlbums.length?<Grid>{foundAlbums.map((album,i)=><AlbumTile key={album._id} album={album} index={i}
        onPress={()=>router.push({pathname:'/album/[id]',params:{id:album._id}})}/>)}</Grid>:
        <EmptyPanel icon="▣" title="Todavía no hay álbumes" description="Los álbumes que se publiquen en MusicAlg aparecerán aquí."/>}
    </Section>}
  </MusicScreen>;
}
const styles=StyleSheet.create({
  localDemoLink:{flexDirection:'row',alignItems:'center',gap:13,padding:14,marginBottom:18,
    borderRadius:16,borderWidth:1,borderColor:'#2E7968',backgroundColor:'#0F342F'},
  localDemoIcon:{width:50,height:50,borderRadius:13,backgroundColor:'#19483F',alignItems:'center',justifyContent:'center'},
  localDemoTitle:{fontSize:15,fontWeight:'900',color:c.ink},
  localDemoSub:{fontSize:12,color:ink.muted,lineHeight:18,marginTop:5},
  catalogHeading:{fontSize:16,fontWeight:'900',color:c.ink,marginBottom:10},
  references:{marginTop:15},
  referencesInfo:{color:ink.muted,fontSize:14,lineHeight:19,marginBottom:11},
  referenceEntry:{flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:1,borderBottomColor:'rgba(42,242,208,.12)'},
  referenceRow:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:11},
  referenceBody:{flex:1,minWidth:0},
  referenceTitle:{color:c.ink,fontSize:14,fontWeight:'850'},
  referenceArtist:{color:ink.muted,fontSize:14,marginTop:5},
  referenceBadge:{color:'#95F5D4',fontSize:12,marginTop:7,fontWeight:'800'},
  referenceArrow:{fontSize:25,color:c.aqua,paddingHorizontal:5},
  searchBar:{flexDirection:'row',alignItems:'center',gap:12,borderWidth:1,borderColor:'rgba(42,242,208,.3)',backgroundColor:'rgba(255,255,255,.05)',borderRadius:28,maxWidth:850,paddingHorizontal:18,marginBottom:17,minHeight:56},
  magnify:{fontSize:29,color:c.aqua,marginRight:13},searchInput:{flex:1,color:c.ink,fontSize:14,minHeight:54},
  clear:{padding:9},filters:{flexDirection:'row',flexWrap:'wrap',marginBottom:24,gap:4},
  selected:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:8,paddingVertical:9,paddingHorizontal:14,borderRadius:20,backgroundColor:'rgba(42,242,208,.12)',borderWidth:1,borderColor:'rgba(42,242,208,.35)',marginBottom:19},
  selectedText:{color:c.aqua,fontWeight:'800',fontSize:14},columns:{flexDirection:'row',gap:24},
  artistArtwork:{position:'relative',marginBottom:15},
  artistLogoOverlay:{position:'absolute',right:-16,bottom:-12,backgroundColor:'#062422',borderRadius:13},
  column:{flex:1,minWidth:0},artistGrid:{flexDirection:'row',flexWrap:'wrap',gap:17},
  artist:{width:140,alignItems:'center',marginBottom:13,padding:10,borderRadius:18},artistName:{color:c.ink,fontWeight:'800',fontSize:14,marginTop:11,textAlign:'center'},
  artistLabel:{color:ink.muted,fontSize:12,marginTop:4}
});

