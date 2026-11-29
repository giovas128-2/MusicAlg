import React,{useCallback,useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useFocusEffect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {MusicScreen} from '../../src/ui';
import {PageTitle,Section,SongLine,AlbumTile,PlaylistTile,Cover,ArtistLogo,EmptyPanel,ErrorText,Pill,Grid,ink} from '../../src/design';
import {colors as c} from '../../src/theme';

const tabs=['Playlists','Favoritos','Artistas','Álbumes','Recientes'];
export default function Library(){
  const {token}=useSession();
  const {width}=useWindowDimensions();
  const wide=width>=950;
  const [tab,setTab]=useState('Playlists');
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
      setNotice('Playlist creada correctamente.');
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  const visible=tab==='Playlists'?playlists:tab==='Favoritos'?favorites:tab==='Álbumes'?albums:recent;
  return <MusicScreen innerMaxWidth={1190}>
    <PageTitle eyebrow="TU ESPACIO PERSONAL" title="Mi biblioteca" subtitle="Tus canciones favoritas, listas y álbumes en un solo lugar."
      action={()=>setCreating(s=>!s)} actionLabel={creating?'Cancelar':'＋ Crear playlist'}/>
    <View style={styles.tabs}>{tabs.map(t=><Pill key={t} label={t} active={tab===t} onPress={()=>setTab(t)}/>)}</View>
    <ErrorText message={error}/>{!!notice&&<Text style={styles.notice}>{notice}</Text>}
    {creating&&<View style={styles.createCard}>
       <Text style={styles.createTitle}>＋  Nueva playlist</Text>
       <Text style={styles.createSub}>Crea tu propia selección de canciones.</Text>
       <TextInput placeholder="Nombre de la playlist" placeholderTextColor={c.muted} style={styles.input}
         value={name} onChangeText={setName} maxLength={100}/>
       <TextInput placeholder="Descripción (opcional)" placeholderTextColor={c.muted} style={[styles.input,{marginTop:11}]}
         value={description} onChangeText={setDescription} maxLength={500} multiline/>
       <View style={styles.actions}><TouchableOpacity onPress={()=>setCreating(false)} style={styles.cancel}>
         <Text style={{color:c.ink,fontWeight:'800'}}>Cancelar</Text></TouchableOpacity>
         <TouchableOpacity disabled={busy} onPress={create} style={styles.submit}>
         <Text style={styles.submitText}>{busy?'Creando…':'Crear playlist  →'}</Text></TouchableOpacity></View>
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
        {followedArtists.map((artist,i)=><TouchableOpacity key={artist._id}
          onPress={()=>router.push({pathname:'/artist/[id]',params:{id:artist._id}})}
          accessibilityRole="button" style={styles.artistFollowCard}>
          <View style={styles.artistFollowArtwork}>
            <Cover uri={artist.fotoUrl} size={80} shape="circle" index={i}/>
            {!!artist.logoUrl&&<View style={styles.artistFollowLogo}><ArtistLogo uri={artist.logoUrl} size={39}/></View>}
          </View>
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.artistFollowName}>{artist.nombreArtistico}</Text>
            <Text style={styles.artistFollowLabel}>Siguiendo · Ver perfil ›</Text>
          </View>
        </TouchableOpacity>)}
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
    <TouchableOpacity onPress={()=>router.push('/my-music')} style={styles.creator} accessibilityRole="button">
      <Text style={styles.creatorIcon}>♫</Text><View style={{flex:1}}>
        <Text style={styles.creatorTitle}>Mis canciones</Text><Text style={styles.creatorSub}>Consulta tus publicaciones, edítalas o sube una nueva.</Text>
      </View><Text style={{fontSize:24,color:c.aqua}}>›</Text>
    </TouchableOpacity>
  </MusicScreen>;
}
const styles=StyleSheet.create({
  tabs:{flexDirection:'row',flexWrap:'wrap',gap:3,marginBottom:25},
  artistFollowGrid:{flexDirection:'row',flexWrap:'wrap',gap:13},
  artistFollowCard:{backgroundColor:'#102A2B',borderRadius:16,borderWidth:1,borderColor:'#29574E',padding:15,flexDirection:'row',alignItems:'center',gap:17,flexBasis:'44%',flexGrow:1,minWidth:238},
  artistFollowArtwork:{position:'relative',paddingRight:8,paddingBottom:7},
  artistFollowLogo:{position:'absolute',right:0,bottom:0},
  artistFollowName:{fontSize:15,fontWeight:'900',color:c.ink},
  artistFollowLabel:{fontSize:11,fontWeight:'800',color:c.aqua,marginTop:6},
  createCard:{backgroundColor:ink.panel,borderWidth:1,borderColor:'#2B786A',borderRadius:19,padding:21,marginBottom:27,maxWidth:660},
  createTitle:{color:c.ink,fontWeight:'900',fontSize:21},createSub:{color:ink.muted,fontSize:12,marginTop:7,marginBottom:16},
  input:{minHeight:49,backgroundColor:ink.bg,borderColor:ink.border,borderWidth:1,borderRadius:12,color:c.ink,paddingHorizontal:15,paddingVertical:12},
  actions:{flexDirection:'row',justifyContent:'flex-end',gap:10,marginTop:15,flexWrap:'wrap'},cancel:{padding:13,backgroundColor:'#1B2B2E',borderRadius:11},submit:{paddingHorizontal:16,paddingVertical:13,backgroundColor:c.aqua,borderRadius:11},
  submitText:{fontWeight:'900',color:'#002C26'},notice:{color:c.aqua,fontWeight:'800',marginBottom:15},
  creator:{flexDirection:'row',alignItems:'center',gap:14,padding:18,borderRadius:17,backgroundColor:'#102B2C',borderWidth:1,borderColor:ink.border,marginTop:15},
  creatorIcon:{fontSize:28,color:c.aqua},creatorTitle:{fontWeight:'900',color:c.ink,fontSize:15},creatorSub:{fontSize:12,color:ink.muted,marginTop:6,lineHeight:18}
});
