import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity,ActivityIndicator,StyleSheet,useWindowDimensions} from 'react-native';
import {router,useLocalSearchParams,Redirect} from 'expo-router';
import {useSession} from '../../src/session';
import {request} from '../../src/api';
import {MusicScreen} from '../../src/ui';
import {Cover,ArtistLogo,Section,AlbumTile,SongLine,EmptyPanel,ErrorText,Grid,ink} from '../../src/design';
import {colors as c} from '../../src/theme';
import {useLocalAudio} from '../../src/local-audio';
import ReferencePlay from '../../src/reference-play';

export default function ArtistDetail(){
 const {id}=useLocalSearchParams(),{token,ready}=useSession();
 const {width}=useWindowDimensions(),local=useLocalAudio();
 const [record,setRecord]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [activeTab,setActiveTab]=useState('canciones'),[artwork,setArtwork]=useState('foto');
 useEffect(()=>{setActiveTab('canciones');setArtwork('foto');},[id]);
 useEffect(()=>{
   if(!token||typeof id!=='string')return;
   let active=true;setLoading(true);setError('');
   request(`/artists/${encodeURIComponent(id)}`,{token})
     .then(r=>{if(active)setRecord(r)})
     .catch(e=>{if(active)setError(e.message)})
     .finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};
 },[id,token]);
 if(ready&&!token)return <Redirect href="/login"/>;
 const artist=record?.artist,albums=record?.albums||[],
   songs=record?.songs||[],references=record?.references||[];
 const wide=width>=760;
 const typeNames={album:'Álbum',ep:'EP',sencillo:'Sencillo'};
 const playableReferences=references.filter(r=>local.hasFile(r.clave));
 const tabs=[{id:'canciones',label:'Canciones'},{id:'discografia',label:'Discografía'},{id:'acerca',label:'Acerca de'}];
 const toggleArtwork=()=>{if(artist?.logoUrl)setArtwork(previous=>previous==='foto'?'logo':'foto')};
 return <MusicScreen innerMaxWidth={1160}>
   <TouchableOpacity onPress={()=>router.back()} accessibilityRole="button" style={styles.back}>
     <Text style={styles.backText}>‹  Volver a explorar</Text>
   </TouchableOpacity>
   {loading&&<ActivityIndicator color={c.aqua} style={{marginTop:30}}/>}
   <ErrorText message={error}/>
   {!!artist&&<>
     <View style={[styles.hero,wide&&styles.heroWide]}>
       <View style={styles.identityMedia}>
         <TouchableOpacity accessibilityRole="button"
           accessibilityLabel={artist.logoUrl?(artwork==='foto'?'Ver el logo de '+artist.nombreArtistico:'Ver foto de '+artist.nombreArtistico):'Foto de '+artist.nombreArtistico}
           onPress={toggleArtwork} disabled={!artist.logoUrl}
           style={[styles.avatarShell,artwork==='logo'&&styles.logoShell]} activeOpacity={.75}>
           {artwork==='logo'&&artist.logoUrl
             ?<ArtistLogo uri={artist.logoUrl} size={wide?188:136} style={{borderRadius:19,borderWidth:0}}/>
             :<Cover uri={artist.fotoUrl} shape="circle" size={wide?188:136}/>}
         </TouchableOpacity>
         {!!artist.logoUrl&&<Text style={styles.tapHint}>Toca la imagen para cambiar</Text>}
       </View>
       <View style={styles.heroInfo}>
         <Text style={styles.eyebrow}>♫  PERFIL DEL ARTISTA</Text>
         <View style={styles.nameLine}>
           <Text style={[styles.name,{flex:1}]}>{artist.nombreArtistico}</Text>
           {!!artist.logoUrl&&<TouchableOpacity accessibilityRole="button"
             accessibilityLabel={'Mostrar logo de '+artist.nombreArtistico}
             onPress={()=>setArtwork('logo')}>
             <ArtistLogo uri={artist.logoUrl} size={73}/>
           </TouchableOpacity>}
         </View>
         {!!artist.pais&&<Text style={styles.country}>⌖  {artist.pais}</Text>}
         {!!artist.descripcion&&<Text style={styles.description}>{artist.descripcion}</Text>}
         {!!artist.estilos?.length&&<View style={styles.tags}>{artist.estilos.map(tag=>
           <View key={tag} style={styles.tag}><Text style={styles.tagText}>{tag}</Text></View>)}</View>}
         {!!artist.logoUrl&&<View style={styles.switcher}>
           <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:artwork==='foto'}}
             onPress={()=>setArtwork('foto')} style={[styles.switch,artwork==='foto'&&styles.switchActive]}>
             <Text style={[styles.switchText,artwork==='foto'&&styles.switchTextActive]}>Foto</Text>
           </TouchableOpacity>
           <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:artwork==='logo'}}
             onPress={()=>setArtwork('logo')} style={[styles.switch,artwork==='logo'&&styles.switchActive]}>
             <Text style={[styles.switchText,artwork==='logo'&&styles.switchTextActive]}>Logo</Text>
           </TouchableOpacity>
         </View>}
         <View style={styles.heroActions}>
           {!!playableReferences.length&&<TouchableOpacity accessibilityRole="button"
             onPress={()=>local.playTrack(playableReferences[0],references)} style={styles.playArtist}>
             <Text style={styles.playArtistText}>▶  Reproducir artista</Text>
           </TouchableOpacity>}
           {playableReferences.length>1&&<TouchableOpacity accessibilityRole="button"
             onPress={()=>{
               const chosen=playableReferences[Math.floor(Math.random()*playableReferences.length)];
               local.setShuffle(true);
               local.playTrack(chosen,references);
             }} style={styles.shuffleButton}>
             <Text style={styles.shuffleText}>⇄  Aleatorio</Text>
           </TouchableOpacity>}
           {!playableReferences.length&&<TouchableOpacity accessibilityRole="button"
             onPress={()=>router.push('/(tabs)/search')} style={styles.shuffleButton}>
             <Text style={styles.shuffleText}>♫  Conectar MP3 en Explorar</Text>
           </TouchableOpacity>}
         </View>
       </View>
     </View>
     <View style={styles.stats}>
       <View style={styles.stat}><Text style={styles.statValue}>{albums.length}</Text><Text style={styles.statLabel}>Lanzamientos</Text></View>
       <View style={styles.statDivider}/>
       <View style={styles.stat}><Text style={styles.statValue}>{references.length}</Text><Text style={styles.statLabel}>Fichas informativas</Text></View>
       <View style={styles.statDivider}/>
       <View style={styles.stat}><Text style={styles.statValue}>{songs.length+playableReferences.length}</Text><Text style={styles.statLabel}>Con audio en esta laptop</Text></View>
     </View>
     <View style={styles.tabs}>
       {tabs.map(tab=><TouchableOpacity key={tab.id} accessibilityRole="button"
         accessibilityState={{selected:activeTab===tab.id}}
         onPress={()=>setActiveTab(tab.id)}
         style={[styles.tab,activeTab===tab.id&&styles.tabSelected]}>
         <Text style={[styles.tabText,activeTab===tab.id&&styles.tabTextSelected]}>{tab.label}</Text>
       </TouchableOpacity>)}
     </View>
     {activeTab==='discografia'&&<Section title="Discografía" subtitle="Pulsa una portada para abrir el álbum, EP o sencillo">
       {albums.length?<Grid>{albums.map((album,i)=><View key={album._id}>
         <AlbumTile album={{...album,artistaId:artist}} index={i}
           onPress={()=>router.push({pathname:'/album/[id]',params:{id:album._id}})}/>
         <Text style={styles.releaseMeta}>{typeNames[album.tipo]||'Álbum'}{album.anio?' · '+album.anio:''}</Text>
       </View>)}</Grid>:<EmptyPanel title="Discografía en preparación"
         description="Los álbumes y sencillos aparecerán cuando los agreguemos al catálogo."/>}
     </Section>}
     {activeTab==='canciones'&&<>
       <Section title="Canciones destacadas"
         subtitle={`${references.length} fichas · ${playableReferences.length} MP3 listos en esta laptop`}>
         {references.length?references.map((item,i)=>{
           const album=albums.find(a=>String(a._id)===String(item.albumId));
           return <View key={item.clave} style={styles.referenceEntry}>
             <TouchableOpacity accessibilityRole="button"
               onPress={()=>router.push({pathname:'/referencia/[clave]',params:{clave:item.clave}})}
               style={styles.referenceRow}>
               <Cover uri={album?.portadaUrl||artist.fotoUrl} size={56} index={i}/>
               <View style={{flex:1,minWidth:0}}>
                 <Text style={styles.referenceName} numberOfLines={1}>{item.nombre}</Text>
                 <Text style={styles.referenceSub} numberOfLines={1}>
                   {album?.nombre||item.album||'Electrónica'}{item.anio?' · '+item.anio:''}
                 </Text>
                 <Text style={styles.referenceState}>
                   {local.hasFile(item.clave)?'♫  MP3 local listo':'Ficha informativa · Sin audio publicado'}
                 </Text>
               </View>
               <Text style={styles.referenceArrow}>›</Text>
             </TouchableOpacity>
             <ReferencePlay track={item} queue={references} compact/>
           </View>;
         }):<EmptyPanel title="Canciones en preparación"
           description="Las canciones registradas de este artista aparecerán aquí."/>}
       </Section>
       {!!songs.length&&<Section title="Música publicada" subtitle="Grabaciones autorizadas">
         {songs.map((song,i)=><SongLine key={song._id} song={song}
           index={i} queue={songs} onError={setError}/>)}
       </Section>}
     </>}
     {activeTab==='acerca'&&<View style={styles.aboutPanel}>
       <View style={styles.aboutHeading}>
         {!!artist.logoUrl&&<ArtistLogo uri={artist.logoUrl} size={88}/>}
         <View style={{flex:1,minWidth:0}}>
           <Text style={styles.aboutTitle}>Acerca de {artist.nombreArtistico}</Text>
           {!!artist.pais&&<Text style={styles.country}>País: {artist.pais}</Text>}
         </View>
       </View>
       <Text style={styles.aboutDescription}>{artist.descripcion||'Biografía pendiente de completar.'}</Text>
       {!!artist.estilos?.length&&<View style={styles.tags}>
         {artist.estilos.map(tag=><View key={tag} style={styles.tag}>
           <Text style={styles.tagText}>{tag}</Text>
         </View>)}
       </View>}
       <Text style={styles.aboutFootnote}>
         Explora los {albums.length} lanzamientos y las {references.length} fichas musicales
         en las otras pestañas. Los logos pertenecen a sus respectivos titulares.
       </Text>
     </View>}
     <View style={styles.disclaimer}>
       <Text style={styles.disclaimerText}>Las ilustraciones de las portadas son creaciones de MusicAlg para el proyecto escolar. No son las carátulas oficiales ni incluyen grabaciones comerciales.</Text>
     </View>
   </>}
 </MusicScreen>;
}
const styles=StyleSheet.create({
 back:{alignSelf:'flex-start',paddingVertical:11,marginBottom:16},backText:{color:c.aqua,fontWeight:'850',fontSize:13},
 hero:{borderWidth:1,borderColor:'#28594F',backgroundColor:'#0D2426',borderRadius:24,padding:27,gap:19,alignItems:'center',marginBottom:16},
 heroWide:{flexDirection:'row',alignItems:'center',gap:32},
 identityMedia:{alignItems:'center',gap:9},
 avatarShell:{padding:6,borderColor:'#277D68',borderWidth:2,borderRadius:150,backgroundColor:'#103D38'},
 logoShell:{borderRadius:24},
 tapHint:{fontSize:10,color:'#A7D6CA',textAlign:'center'},
 nameLine:{flexDirection:'row',alignItems:'center',gap:16,flexWrap:'wrap'},
 heroInfo:{flex:1,minWidth:0},
 eyebrow:{fontSize:10,color:c.aqua,fontWeight:'900',letterSpacing:2},
 name:{fontSize:34,fontWeight:'900',color:c.ink,letterSpacing:-.7,marginTop:8},
 country:{color:'#8DEED6',fontSize:13,fontWeight:'850',marginTop:9},
 description:{fontSize:13,color:ink.muted,lineHeight:21,maxWidth:620,marginTop:13},
 tags:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:16},
 tag:{paddingVertical:7,paddingHorizontal:12,backgroundColor:'#174A41',borderRadius:18,borderWidth:1,borderColor:'#2B786A'},
 tagText:{color:'#A6FBE5',fontSize:11,fontWeight:'850'},
 stats:{flexDirection:'row',alignItems:'center',justifyContent:'space-around',backgroundColor:'#102D2B',borderWidth:1,borderColor:ink.border,borderRadius:18,paddingVertical:18,paddingHorizontal:8,marginBottom:31},
 stat:{flex:1,minWidth:0,alignItems:'center',gap:7},
 statValue:{color:c.aqua,fontSize:23,fontWeight:'900'},
 statLabel:{color:ink.muted,fontSize:11,textAlign:'center',fontWeight:'800'},
 statDivider:{width:1,height:32,backgroundColor:'#36675E'},
 heroActions:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:9,marginTop:20},
 playArtist:{backgroundColor:c.aqua,paddingHorizontal:17,paddingVertical:12,borderRadius:13,alignSelf:'flex-start'},
 shuffleButton:{paddingHorizontal:15,paddingVertical:12,borderWidth:1,borderColor:'#347D6D',borderRadius:13,backgroundColor:'#17413B'},
 shuffleText:{color:'#9FFFE1',fontSize:12,fontWeight:'900'},
 playArtistText:{fontSize:12,fontWeight:'900',color:'#00362C'},
 switcher:{flexDirection:'row',gap:8,marginTop:13},
 switch:{borderRadius:12,borderWidth:1,borderColor:'#29594F',paddingVertical:8,paddingHorizontal:16,backgroundColor:'#0B2627'},
 switchActive:{borderColor:c.aqua,backgroundColor:'#136654'},
 switchText:{fontSize:11,color:'#B7D5C9',fontWeight:'850'},
 switchTextActive:{color:'#E9FFF8'},
 tabs:{flexDirection:'row',flexWrap:'wrap',gap:9,marginBottom:18,marginTop:18},
 tab:{borderRadius:13,backgroundColor:'#10282B',borderWidth:1,borderColor:'#234E48',paddingVertical:12,paddingHorizontal:18},
 tabSelected:{backgroundColor:'#13CFA9',borderColor:'#13CFA9'},
 tabText:{color:'#C3DBD4',fontWeight:'900',fontSize:13},
 tabTextSelected:{color:'#002C26'},
 aboutPanel:{backgroundColor:'#102C2A',borderWidth:1,borderColor:'#286D5D',borderRadius:19,padding:23,marginBottom:28},
 aboutHeading:{flexDirection:'row',alignItems:'center',gap:18,marginBottom:16},
 aboutTitle:{color:c.ink,fontSize:20,fontWeight:'900'},
 aboutDescription:{color:'#C1DBD2',fontSize:14,lineHeight:24},
 aboutFootnote:{fontSize:11,color:'#9DBDB6',lineHeight:19,marginTop:22},
 releaseMeta:{fontSize:11,color:'#9EE9D9',marginTop:4,fontWeight:'800'},
 referenceEntry:{borderBottomWidth:1,borderBottomColor:ink.border,flexDirection:'row',alignItems:'center',gap:11},
 referenceRow:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:14,paddingVertical:11},
 referenceName:{fontWeight:'900',color:c.ink,fontSize:14},
 referenceSub:{fontSize:12,color:ink.muted,marginTop:5},
 referenceState:{fontSize:10,color:'#7EF2D2',fontWeight:'800',marginTop:6},
 referenceArrow:{fontSize:26,color:c.aqua,paddingHorizontal:7},
 disclaimer:{borderWidth:1,borderColor:'#24524B',padding:17,borderRadius:14,backgroundColor:'#0E2628',marginTop:8},
 disclaimerText:{fontSize:11,color:ink.muted,lineHeight:20}
});
