import React,{useCallback,useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useFocusEffect,useLocalSearchParams} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {MusicScreen} from '../../src/ui';
import {PageTitle,Section,SongLine,AlbumTile,PlaylistTile,Cover,ArtistLogo,EmptyPanel,ErrorText,Pill,Grid,Hoverable,GradientButton,OutlineButton,ink} from '../../src/design';
import {useLibrary} from '../../src/library';
import Icon from '../../src/icons';
import {colors as c,gradients} from '../../src/theme';

const tabs=['Playlists','Favoritos','Artistas','Álbumes','Recientes'];
export default function Library(){
  const {token}=useSession();
  const {width}=useWindowDimensions();
  const wide=width>=950;
  const {tab:tabParam}=useLocalSearchParams();
  const {reload:reloadLibrary}=useLibrary();
  const byParam={playlists:'Playlists',favoritos:'Favoritos',artistas:'Artistas',albumes:'Álbumes',recientes:'Recientes'};
  const [tab,setTab]=useState(byParam[String(tabParam||'').toLowerCase()]||'Playlists');
  React.useEffect(()=>{const next=byParam[String(tabParam||'').toLowerCase()];if(next)setTab(next);},[tabParam]);
  const [playlists,setPlaylists]=useState([]),[favorites,setFavorites]=useState([]),[albums,setAlbums]=useState([]),[recent,setRecent]=useState([]),[followedArtists,setFollowedArtists]=useState([]);
  const [creating,setCreating]=useState(false),[name,setName]=useState(''),[description,setDescription]=useState('');
  const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const load=useCallback(()=>{
    if(!token)return;
    let active=true;
    setLoading(true);
    Promise.allSettled([
      request('/me/playlists',{token}),request('/me/favorites',{token}),
      request('/albums',{token}),request('/me/recent',{token}),
      request('/me/artist-follows',{token}),request('/artists',{token})
    ]).then(results=>{
      if(!active)return;
      const val=i=>results[i].status==='fulfilled'?results[i].value:null;
      setPlaylists(val(0)||[]);setFavorites(val(1)||[]);setAlbums(val(2)||[]);setRecent(val(3)||[]);
      const followed=val(4)?.artistIds||[];
      setFollowedArtists((val(5)||[]).filter(a=>followed.includes(String(a._id))));
      const failure=results.find(x=>x.status==='rejected');
      setError(failure?failure.reason?.message||'No fue posible cargar la biblioteca.':'');
    }).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[token]);
  useFocusEffect(load);

  async function create(){
    if(!name.trim())return setError('Ponle un nombre a tu playlist.');
    if(busy)return;
    setBusy(true);setError('');
    try{
      const playlist=await request('/me/playlists',{token,method:'POST',body:{nombre:name.trim(),descripcion:description.trim()}});
      setCreating(false);setName('');setDescription('');setTab('Playlists');setPlaylists(prev=>[playlist,...prev]);
      setNotice('Playlist creada correctamente.');reloadLibrary();
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  const visible=tab==='Playlists'?playlists:tab==='Favoritos'?favorites:tab==='Álbumes'?albums:recent;
  return <MusicScreen innerMaxWidth={1190}>
    <View style={styles.libraryHero}>
      <LinearGradient colors={['#41345F','#283D47','#172124']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <View style={styles.libraryHeroGlow}/>
      <View style={{flex:1,minWidth:0}}>
        <Text style={styles.libraryEyebrow}>TU ESPACIO PERSONAL</Text>
        <Text style={styles.libraryHeroTitle}>Tu biblioteca</Text>
        <Text style={styles.libraryHeroSub}>Tus playlists, favoritos y artistas, organizados a tu manera.</Text>
      </View>
      <View style={styles.libraryArt}><Icon name="library" size={48} color={c.aqua}/></View>
    </View>
    <View style={styles.statsRow}>
      {[['music',playlists.length,'Playlists'],['heart',favorites.length,'Favoritas'],['mic',followedArtists.length,'Artistas'],['clock',recent.length,'Recientes']].map(([icon,n,label])=>
        <View key={label} style={styles.stat}><Icon name={icon} size={18} color={c.aqua}/><Text style={styles.statNumber}>{n}</Text><Text style={styles.statLabel}>{label}</Text></View>)}
      <View style={{flex:1}}/>
      <GradientButton small icon={creating?'close':'plus'} onPress={()=>setCreating(s=>!s)}>{creating?'Cancelar':'Crear playlist'}</GradientButton>
    </View>
    <View style={styles.tabs}>{tabs.map(t=><Pill key={t} label={t} active={tab===t} onPress={()=>setTab(t)}/>)}</View>
    <ErrorText message={error}/>{!!notice&&<Text style={styles.notice}>{notice}</Text>}
    {creating&&<View style={styles.createCard}>
       <LinearGradient pointerEvents="none" colors={['rgba(42,242,208,.14)','rgba(42,242,208,0)']} style={StyleSheet.absoluteFill}/>
       <Text style={styles.createTitle}>Nueva playlist</Text>
       <Text style={styles.createSub}>Crea tu propia selección de canciones.</Text>
       <TextInput placeholder="Nombre de la playlist" placeholderTextColor={c.muted} style={styles.input}
         value={name} onChangeText={setName} maxLength={100}/>
       <TextInput placeholder="Descripción (opcional)" placeholderTextColor={c.muted} style={[styles.input,{marginTop:11}]}
         value={description} onChangeText={setDescription} maxLength={500} multiline/>
       <View style={styles.actions}><OutlineButton small onPress={()=>setCreating(false)}>Cancelar</OutlineButton>
         <GradientButton small disabled={busy} onPress={create}>{busy?'Creando…':'Crear playlist'}</GradientButton></View>
     </View>}
    {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:22}}/>}
    {tab==='Playlists'&&<Section title="Tus playlists" subtitle={`${playlists.length} listas creadas`}>
      {playlists.length?<Grid>{playlists.map((p,i)=><PlaylistTile key={p._id} index={i} playlist={p}
        onPress={()=>router.push({pathname:'/playlist/[id]',params:{id:p._id}})}/>)}</Grid>:
        !loading&&<EmptyPanel title="Aquí empieza tu colección" description="Crea una playlist y agrega tus canciones favoritas."
          button="＋ Crear playlist" onPress={()=>setCreating(true)}/>}
     </Section>}
    {tab==='Favoritos'&&<Section title="Tus canciones favoritas" subtitle={`${favorites.length} canciones guardadas`}>
      {favorites.map((s,i)=><SongLine key={s._id} song={s} index={i} queue={visible} onError={setError}/>)}
      {!loading&&!favorites.length&&<EmptyPanel icon="♡" title="Todavía no tienes favoritos" description="Toca el corazón del reproductor para guardar las canciones que más disfrutas." button="Buscar canciones" onPress={()=>router.push('/(tabs)/search')}/>}
    </Section>}
    {tab==='Artistas'&&<Section title="Artistas que sigues"
      subtitle={followedArtists.length+' perfiles guardados en tu cuenta'}>
      {followedArtists.length?<View style={styles.artistFollowGrid}>
        {followedArtists.map((artist,i)=><Hoverable key={artist._id}
          onPress={()=>router.push({pathname:'/artist/[id]',params:{id:artist._id}})}
          hoverStyle={{borderColor:c.aqua,backgroundColor:'rgba(42,242,208,.1)'}} style={styles.artistFollowCard}>
          <View style={styles.artistFollowArtwork}>
            <Cover uri={artist.fotoUrl} size={80} shape="circle" index={i}/>
            {!!artist.logoUrl&&<View style={styles.artistFollowLogo}><ArtistLogo uri={artist.logoUrl} size={39}/></View>}
          </View>
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.artistFollowName}>{artist.nombreArtistico}</Text>
            <Text style={styles.artistFollowLabel}>Siguiendo · Ver perfil ›</Text>
          </View>
        </Hoverable>)}
      </View>:!loading&&<EmptyPanel icon="♡" title="Todavía no sigues a ningún artista"
        description="Entra al perfil de tu artista favorito y pulsa Seguir para tenerlo aquí."
        button="Explorar artistas" onPress={()=>router.push('/(tabs)/search')}/>}
    </Section>}
    {tab==='Álbumes'&&<Section title="Álbumes de MusicAlg" subtitle="Explora los lanzamientos disponibles">
      {albums.length?<Grid>{albums.map((a,i)=><AlbumTile key={a._id} album={a} index={i}
         onPress={()=>router.push({pathname:'/album/[id]',params:{id:a._id}})}/>)}</Grid>:!loading&&<EmptyPanel icon="▣" title="Aún no hay álbumes" description="Los álbumes aparecerán cuando los artistas los publiquen."/>}
    </Section>}
    {tab==='Recientes'&&<Section title="Escuchadas recientemente">
      {recent.map((s,i)=><SongLine key={s._id} song={s} index={i} queue={visible} onError={setError}/>)}
      {!loading&&!recent.length&&<EmptyPanel title="Tu historial comienza con una canción" description="Lo que escuches en MusicAlg aparecerá aquí." button="Explorar música" onPress={()=>router.push('/(tabs)/search')}/>}
    </Section>}
    <Hoverable onPress={()=>router.push('/my-music')} hoverStyle={{borderColor:c.aqua}} style={styles.creator}>
      <LinearGradient pointerEvents="none" colors={['rgba(42,242,208,.18)','rgba(42,242,208,.02)']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <LinearGradient colors={gradients.aqua} style={styles.creatorIcon}><Icon name="upload" size={24} color="#00302A"/></LinearGradient>
      <View style={{flex:1}}>
        <Text style={styles.creatorTitle}>Mis canciones</Text><Text style={styles.creatorSub}>Consulta tus publicaciones, edítalas, descarga su QR o sube una nueva.</Text>
      </View><Icon name="right" size={24} color={c.aqua}/>
    </Hoverable>
  </MusicScreen>;
}
const styles=StyleSheet.create({
  libraryHero:{flexDirection:'row',alignItems:'center',gap:14,marginBottom:27,
    minHeight:196,padding:27,borderRadius:23,overflow:'hidden',borderWidth:1,borderColor:'rgba(255,255,255,.08)'},
  libraryHeroGlow:{position:'absolute',width:320,height:320,borderRadius:160,right:-95,top:-130,
    borderWidth:1,borderColor:'rgba(255,255,255,.13)'},
  libraryEyebrow:{color:'#BEF5E7',fontSize:11,fontWeight:'900',letterSpacing:2},
  libraryHeroTitle:{color:c.ink,fontWeight:'900',fontSize:37,letterSpacing:-1.1,marginTop:8},
  libraryHeroSub:{color:'#DBE2E1',fontSize:14,marginTop:8,lineHeight:21,maxWidth:480},
  libraryArt:{height:96,width:96,borderRadius:24,backgroundColor:'rgba(8,21,25,.37)',
    alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(107,245,207,.22)'},
  tabs:{flexDirection:'row',flexWrap:'wrap',gap:3,marginBottom:25},
  statsRow:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:10,marginBottom:22,marginTop:-8},
  stat:{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:10,paddingHorizontal:14,borderRadius:14,backgroundColor:'#25292D',borderWidth:1,borderColor:'rgba(255,255,255,.07)'},
  statNumber:{color:c.ink,fontWeight:'900',fontSize:15},statLabel:{color:ink.muted,fontSize:14,fontWeight:'700'},
  artistFollowGrid:{flexDirection:'row',flexWrap:'wrap',gap:13},
  artistFollowCard:{backgroundColor:'#25292D',borderRadius:18,borderWidth:1,borderColor:'rgba(255,255,255,.08)',padding:15,flexDirection:'row',alignItems:'center',gap:17,flexBasis:'44%',flexGrow:1,minWidth:238},
  artistFollowArtwork:{position:'relative',paddingRight:8,paddingBottom:7},
  artistFollowLogo:{position:'absolute',right:0,bottom:0},
  artistFollowName:{fontSize:15,fontWeight:'900',color:c.ink},
  artistFollowLabel:{fontSize:12,fontWeight:'800',color:c.aqua,marginTop:6},
  createCard:{backgroundColor:ink.panel,borderWidth:1,borderColor:'rgba(42,242,208,.35)',borderRadius:22,padding:22,marginBottom:27,maxWidth:660,overflow:'hidden'},
  createTitle:{color:c.ink,fontWeight:'900',fontSize:21},createSub:{color:ink.muted,fontSize:14,marginTop:7,marginBottom:16},
  input:{minHeight:49,backgroundColor:ink.bg,borderColor:ink.border,borderWidth:1,borderRadius:12,color:c.ink,paddingHorizontal:15,paddingVertical:12},
  actions:{flexDirection:'row',justifyContent:'flex-end',gap:10,marginTop:15,flexWrap:'wrap'},cancel:{padding:13,backgroundColor:'#1B2B2E',borderRadius:11},submit:{paddingHorizontal:16,paddingVertical:13,backgroundColor:c.aqua,borderRadius:11},
  submitText:{fontWeight:'900',color:'#002C26'},notice:{color:c.aqua,fontWeight:'800',marginBottom:15},
  creator:{flexDirection:'row',alignItems:'center',gap:16,padding:20,borderRadius:22,backgroundColor:'#08191B',borderWidth:1,borderColor:'rgba(42,242,208,.3)',marginTop:15,overflow:'hidden'},
  creatorIcon:{width:54,height:54,borderRadius:15,alignItems:'center',justifyContent:'center'},creatorTitle:{fontWeight:'900',color:c.ink,fontSize:15},creatorSub:{fontSize:14,color:ink.muted,marginTop:6,lineHeight:18}
});

