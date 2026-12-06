import React,{useCallback,useEffect,useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,ActivityIndicator,Image,Linking,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import {router,useFocusEffect,Redirect} from 'expo-router';
import {useSession} from '../src/session';
import {request,API_URL} from '../src/api';
import {MusicScreen} from '../src/ui';
import {Cover,PageTitle,Section,Pill,EmptyPanel,ErrorText,Hoverable,GradientButton,OutlineButton,IconButton,Badge,ink,duration} from '../src/design';
import Icon from '../src/icons';
import {colors as c,gradients} from '../src/theme';

const types=[['cancion','Canción'],['instrumental','Instrumental'],['remix','Remix'],['en_vivo','En vivo']];
const ratings=[['todo_publico','Todo público'],['explicita','Explícita']];
const initial={nombre:'',artistaNombre:'',artistaId:'',generoId:'',duracion:'180',licencia:'',tipo:'cancion',clasificacion:'todo_publico'};
const statuses=['Todas','Pendientes','Publicadas','Desactivadas'];

export default function MyMusic(){
 const {token,user,ready}=useSession();
 const {width}=useWindowDimensions();
 const desktop=width>=1000;
 const [songs,setSongs]=useState([]),[genres,setGenres]=useState([]),[artists,setArtists]=useState([]);
 const [status,setStatus]=useState('Todas'),[editing,setEditing]=useState(null),[form,setForm]=useState(initial);
 const [file,setFile]=useState(null),[coverFile,setCoverFile]=useState(null),[coverPreview,setCoverPreview]=useState(null);
 const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [error,setError]=useState(''),[notice,setNotice]=useState('');
 const [qrSong,setQrSong]=useState(null),[qrFailed,setQrFailed]=useState(false);
 const set=(key,value)=>setForm(s=>({...s,[key]:value}));
 useEffect(()=>{
   if(!coverFile){setCoverPreview(null);return;}
   if(Platform.OS==='web'&&coverFile.file&&typeof URL!=='undefined'){
     const url=URL.createObjectURL(coverFile.file);
     setCoverPreview(url);
     return()=>URL.revokeObjectURL(url);
   }
   setCoverPreview(coverFile.uri||null);
 },[coverFile]);
 const load=useCallback(()=>{
   if(!token||user?.rol!=='usuario')return;
   let active=true;setLoading(true);
   Promise.allSettled([request('/me/songs',{token}),request('/genres',{token}),request('/artists',{token})])
     .then(results=>{
       if(!active)return;
       if(results[0].status==='fulfilled')setSongs(results[0].value||[]);
       else setError(results[0].reason?.message||'No se pudieron cargar tus canciones.');
       if(results[1].status==='fulfilled')setGenres(results[1].value||[]);
       if(results[2].status==='fulfilled')setArtists(results[2].value||[]);
     })
     .finally(()=>{if(active)setLoading(false)});
   return()=>{active=false;};
 },[token,user?.rol]);
 useFocusEffect(load);
 if(ready&&!token)return <Redirect href="/login"/>;
 if(ready&&user?.rol!=='usuario')return <Redirect href="/admin"/>;
 const shown=songs.filter(s=>status==='Todas'||(status==='Pendientes'&&s.estado==='pendiente')||
   (status==='Publicadas'&&s.estado==='publicada')||(status==='Desactivadas'&&s.estado==='desactivada'));
 function edit(song){
   setError('');setNotice('');setEditing(song._id);setFile(null);setCoverFile(null);setConfirmed(false);
   setForm({nombre:song.nombre||'',artistaNombre:song.artistaNombre||'',artistaId:String(song.artistaId?._id||song.artistaId||''),generoId:String(song.generoId?._id||song.generoId||''),
     duracion:String(song.duracion||180),licencia:song.licencia||'',tipo:song.tipo||'cancion',clasificacion:song.clasificacion||'todo_publico'});
 }
 function clear(){setEditing(null);setForm(initial);setFile(null);setCoverFile(null);setConfirmed(false);setError('');setNotice('');}
 function selectArtist(artist){
   setForm(current=>artist?{...current,artistaId:String(artist._id),artistaNombre:artist.nombreArtistico}:{...current,artistaId:''});
 }
 async function pick(){
   setError('');
   try{
     const result=await DocumentPicker.getDocumentAsync({
       type:['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/mp4','audio/x-m4a','audio/ogg'],copyToCacheDirectory:true
     });
     const audio=result.assets?.[0];
     if(!result.canceled&&audio){
       if(audio.size>25*1024*1024)return setError('El archivo supera el máximo permitido de 25 MB.');
       setFile(audio);
     }
   }catch(e){setError(e.message||'No se pudo seleccionar el audio.');}
 }
 async function pickCover(){
   setError('');
   try{
     const result=await DocumentPicker.getDocumentAsync({
       type:['image/jpeg','image/png','image/webp'],copyToCacheDirectory:true
     });
     const image=result.assets?.[0];
     if(!result.canceled&&image){
       if(image.size>4*1024*1024)return setError('La portada supera los 4 MB.');
       if(image.mimeType&&!['image/jpeg','image/png','image/webp'].includes(image.mimeType))
         return setError('Selecciona una imagen JPG, PNG o WEBP.');
       setCoverFile(image);
     }
   }catch(e){setError(e.message||'No se pudo seleccionar la portada.');}
 }
 async function save(){
   setError('');setNotice('');
   if(!form.nombre.trim()||!form.artistaNombre.trim()||!form.generoId)
     return setError('Escribe el título, el artista y selecciona un género.');
   if(!editing&&(!Number(form.duracion)||Number(form.duracion)<1||Number(form.duracion)>86400))
     return setError('La duración debe estar entre 1 y 86400 segundos.');
   if(!editing&&!file)return setError('Selecciona un archivo de audio autorizado.');
   if(!editing&&form.licencia.trim().length<3)return setError('Explica qué derechos tienes sobre el audio.');
   if(!editing&&!confirmed)return setError('Confirma que tienes autorización para distribuir esta canción.');
   if(busy)return;
   setBusy(true);
   try{
     if(editing){
       await request(`/me/songs/${editing}`,{token,method:'PATCH',body:{
         nombre:form.nombre.trim(),artistaNombre:form.artistaNombre.trim(),artistaId:form.artistaId||null,generoId:form.generoId,
         tipo:form.tipo,clasificacion:form.clasificacion
       }});
       setNotice('Cambios guardados. Si la canción estaba publicada, puede volver a revisión.');
     }else{
       const payload=new FormData();
       Object.entries({...form,nombre:form.nombre.trim(),artistaNombre:form.artistaNombre.trim(),derechosConfirmados:'true'})
         .forEach(([k,v])=>payload.append(k,String(v)));
       if(Platform.OS==='web'&&file.file){
         payload.append('audio',file.file,file.name||'audio.mp3');
       }else{
         payload.append('audio',{uri:file.uri,name:file.name||'audio.mp3',type:file.mimeType||'audio/mpeg'});
       }
       if(coverFile){
         if(Platform.OS==='web'&&coverFile.file){
           payload.append('cover',coverFile.file,coverFile.name||'portada.jpg');
         }else{
           const filename=coverFile.name||'portada.jpg';
           const mime=coverFile.mimeType||(/\.png$/i.test(filename)?'image/png':/\.webp$/i.test(filename)?'image/webp':'image/jpeg');
           payload.append('cover',{uri:coverFile.uri,name:filename,type:mime});
         }
       }
       const response=await fetch(`${API_URL}/me/submissions`,{method:'POST',headers:{Authorization:`Bearer ${token}`},body:payload});
       const result=await response.json().catch(()=>({}));
       if(!response.ok)throw new Error(result.error||'No se pudo enviar la canción.');
       setNotice('Tu canción fue enviada y está pendiente de revisión administrativa.');
     }
     setEditing(null);setForm(initial);setFile(null);setCoverFile(null);setConfirmed(false);
     const updated=await request('/me/songs',{token});setSongs(updated||[]);
     setStatus('Todas');
   }catch(e){setError(e.message||'No fue posible guardar.');}
   finally{setBusy(false);}
 }
 function input(key,label,hint,opts={}){
   return <View key={key} style={styles.field}><Text style={styles.fieldLabel}>{label}</Text>
     <TextInput style={styles.input} placeholder={hint} placeholderTextColor={c.muted}
       keyboardType={opts.numeric?'numeric':'default'} editable={opts.editable!==false} value={form[key]} onChangeText={value=>set(key,value)}/></View>;
 }
 const counts={Todas:songs.length,Pendientes:songs.filter(s=>s.estado==='pendiente').length,
   Publicadas:songs.filter(s=>s.estado==='publicada').length,Desactivadas:songs.filter(s=>s.estado==='desactivada').length};
 return <MusicScreen innerMaxWidth={1210}>
   <PageTitle eyebrow="TU ESTUDIO MUSICAL" title="Mis canciones" subtitle="Gestiona tus obras originales y consulta su estado de publicación."/>
   <View style={styles.summary}>
     <LinearGradient pointerEvents="none" colors={['rgba(42,242,208,.2)','rgba(42,242,208,.02)']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
     <LinearGradient colors={gradients.aqua} style={styles.summaryIcon}><Icon name="music" size={26} color="#00302A"/></LinearGradient>
     <View style={{flex:1,minWidth:200}}><Text style={styles.summaryTitle}>Tu espacio de creación</Text>
       <Text style={styles.summarySub}>Sube tu música original: un administrador la revisa antes de publicarla y, una vez publicada, recibe su código QR para compartirla. Solo puedes editar tus propias canciones.</Text></View>
     <GradientButton icon="plus" onPress={clear}>Nueva canción</GradientButton>
   </View>
   <ErrorText message={error}/>{!!notice&&<View style={styles.success}><Text style={styles.successText}>{notice}</Text></View>}
   <View style={[styles.columns,desktop&&styles.columnsDesktop]}>
     <View style={[styles.catalog,desktop&&{flex:.85}]}>
       <Section title="Tu catálogo" subtitle={`${songs.length} canciones registradas`}>
         <View style={styles.filters}>{statuses.map(t=><Pill key={t} label={`${t} (${counts[t]})`} active={status===t} onPress={()=>setStatus(t)}/>)}</View>
         {loading&&<ActivityIndicator color={c.aqua} style={{marginVertical:20}}/>}
         {shown.map((song,i)=><View key={song._id}
           style={[styles.songCard,editing===song._id&&{borderColor:c.aqua}]}>
           <Hoverable onPress={()=>edit(song)} accessibilityLabel={`Editar ${song.nombre}`}
             hoverStyle={{backgroundColor:'rgba(42,242,208,.06)'}}
             style={styles.songMain}>
             <Cover uri={song.portadaUrl} size={57} index={i}/>
             <View style={{flex:1,minWidth:0}}><Text style={styles.songTitle} numberOfLines={1}>{song.nombre}</Text>
               <Text style={styles.songMeta} numberOfLines={1}>{song.artistaNombre} · {duration(song.duracion)}</Text>
               <View style={[styles.status,{backgroundColor:song.estado==='publicada'?'#153D36':'#3B3028'}]}>
                 <Text style={[styles.statusText,{color:song.estado==='publicada'?'#82F5D2':'#F8C69B'}]}>
                   {song.estado==='publicada'?'✓ Publicada':song.estado==='pendiente'?'◷ Pendiente de aprobación':'Desactivada'}
                 </Text>
               </View>
             </View>
             <Icon name="edit" size={18} color="#6FB0A5"/>
           </Hoverable>
           <IconButton name="qr" size={40} iconSize={19} active={qrSong?._id===song._id} label={`Ver código QR de ${song.nombre}`}
             onPress={()=>{setQrSong(qrSong?._id===song._id?null:song);setQrFailed(false);}}/>
         </View>)}
         {!loading&&!shown.length&&<EmptyPanel title="No hay canciones en esta sección" description="Sube tu primera canción o cambia el filtro para consultar tu catálogo."/>}
       </Section>
     </View>
     <View style={[styles.editor,desktop&&{flex:1.15}]}>
       {!!qrSong&&<View style={styles.qrCard}>
         <LinearGradient pointerEvents="none" colors={['rgba(42,242,208,.16)','rgba(42,242,208,0)']} style={StyleSheet.absoluteFill}/>
         <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
           <Badge>Código QR</Badge><IconButton name="close" size={34} iconSize={16} label="Cerrar QR" onPress={()=>setQrSong(null)}/>
         </View>
         <Text style={styles.qrTitle} numberOfLines={2}>{qrSong.nombre}</Text>
         {qrSong.estado==='publicada'&&!qrFailed?<>
           <View style={styles.qrFrame}><Image source={{uri:`${API_URL}/songs/${qrSong._id}/qr.png?v=3`}} style={styles.qrImage} onError={()=>setQrFailed(true)} accessibilityLabel={`QR de ${qrSong.nombre}`}/></View>
           <Text style={styles.qrHint}>Quien lo escanee abre tu canción en MusicAlg (debe iniciar sesión para escucharla).</Text>
           <OutlineButton small icon="download" onPress={()=>Linking.openURL(`${API_URL}/songs/${qrSong._id}/qr.png?v=3`)}>Abrir / guardar imagen del QR</OutlineButton>
           <OutlineButton small icon="play" onPress={()=>router.push({pathname:'/song/[id]',params:{id:String(qrSong._id)}})}>Ver página de reproducción</OutlineButton>
         </>:<View style={styles.qrWait}>
           <Icon name="qr" size={54} color="#2B6F66" stroke={1.4}/>
           <Text style={styles.qrHint}>{qrSong.estado==='publicada'
             ?'No se pudo mostrar el código QR. Revisa la conexión, PUBLIC_APP_URL y abre la imagen para diagnosticar el error.'
             :qrSong.estado==='pendiente'?'Tu código QR se activará en cuanto un administrador apruebe esta canción.':'Esta canción está desactivada, por eso su código QR no está disponible.'}</Text>
         </View>}
         {qrSong.estado==='publicada'&&qrFailed&&<OutlineButton small icon="download" onPress={()=>Linking.openURL(`${API_URL}/songs/${qrSong._id}/qr.png?v=3`)}>Abrir QR para revisar el error</OutlineButton>}
       </View>}
       <View style={styles.formCard}>
         <Text style={styles.formTitle}>{editing?'Editar canción':'Subir una canción'}</Text>
         <Text style={styles.formSub}>{editing?'Actualiza los datos de esta publicación.':'Completa los datos de tu audio para enviarlo a revisión.'}</Text>
         <View style={styles.coverArea}>
           <Cover size={92} uri={coverPreview||(editing?songs.find(s=>s._id===editing)?.portadaUrl:null)}/>
           <View style={{flex:1,minWidth:0}}>
             <Text style={styles.coverTitle}>Portada de tu canción</Text>
             {editing?<Text style={styles.coverSub}>Portada actual de esta canción.</Text>:<>
               <Text style={styles.coverSub}>JPG, PNG o WEBP · Máximo 4 MB. Opcional: si no eliges una imagen, usaremos la portada predeterminada.</Text>
               <View style={styles.coverActions}>
                 <Hoverable onPress={pickCover} accessibilityLabel="Elegir imagen de portada"
                   hoverStyle={{backgroundColor:'rgba(42,242,208,.2)'}} style={styles.coverPicker}>
                   <Icon name="upload" size={16} color={c.aqua}/>
                   <Text style={styles.coverPickerText}>{coverFile?'Cambiar imagen':'Elegir portada'}</Text>
                 </Hoverable>
                 {!!coverFile&&<Hoverable onPress={()=>setCoverFile(null)} accessibilityLabel="Quitar imagen seleccionada"
                   style={styles.coverRemove}><Icon name="close" size={14} color={ink.muted}/><Text style={styles.coverRemoveText}>Quitar</Text></Hoverable>}
               </View>
               {!!coverFile&&<Text style={styles.coverFilename} numberOfLines={1}>✓ {coverFile.name}</Text>}
             </>}
           </View>
         </View>
         {input('nombre','Nombre de la canción *','Escribe el título')}
         <Text style={styles.fieldLabel}>Vincular a un artista de MusicAlg (opcional)</Text>
         <Text style={styles.artistHint}>Selecciona un perfil registrado para que la grabación aparezca allí cuando sea aprobada. Elegir un artista no acredita derechos sobre su música.</Text>
         <View style={styles.choices}>
           <Pill label="Sin vincular" active={!form.artistaId} onPress={()=>selectArtist(null)}/>
           {artists.map(artist=><Pill key={artist._id} label={artist.nombreArtistico}
             active={form.artistaId===String(artist._id)} onPress={()=>selectArtist(artist)}/>)}
         </View>
         {input('artistaNombre',form.artistaId?'Artista seleccionado':'Artista *',
           'Nombre artístico',{editable:!form.artistaId})}
         {!!form.artistaId&&<Text style={styles.artistLinked}>✓ Este perfil quedará vinculado tras la revisión administrativa.</Text>}
         <Text style={styles.fieldLabel}>Género musical *</Text>
         <View style={styles.choices}>{genres.map(g=><Pill key={g._id} label={g.nombre} active={form.generoId===g._id} onPress={()=>set('generoId',g._id)}/>)}</View>
         <Text style={styles.fieldLabel}>Tipo de canción</Text>
         <View style={styles.choices}>{types.map(([k,label])=><Pill key={k} label={label} active={form.tipo===k} onPress={()=>set('tipo',k)}/>)}</View>
         <Text style={styles.fieldLabel}>Clasificación</Text>
         <View style={styles.choices}>{ratings.map(([k,label])=><Pill key={k} label={label} active={form.clasificacion===k} onPress={()=>set('clasificacion',k)}/>)}</View>
         {!editing&&<>
           {input('duracion','Duración en segundos *','Ej. 180',{numeric:true})}
           {input('licencia','Derechos / licencia *','Soy el autor de la obra y del audio.')}
           <Hoverable onPress={pick} hoverStyle={{backgroundColor:'rgba(42,242,208,.12)'}} style={styles.fileButton}>
             <Icon name="upload" size={28} color={c.aqua}/><View style={{flex:1,minWidth:0}}>
               <Text style={styles.fileTitle}>{file?'✓ '+file.name:'Seleccionar archivo de audio'}</Text>
               <Text style={styles.fileSub}>MP3, WAV, M4A u OGG · Máximo 25 MB</Text>
             </View>
           </Hoverable>
           <TouchableOpacity onPress={()=>setConfirmed(!confirmed)} accessibilityRole="checkbox" accessibilityState={{checked:confirmed}} style={styles.confirm}>
             <View style={[styles.check,confirmed&&styles.checked]}><Text style={{color:confirmed?'#003D30':c.aqua,fontWeight:'900'}}>{confirmed?'✓':''}</Text></View>
             <Text style={styles.confirmText}>Confirmo que tengo derechos o autorización para distribuir esta grabación y la portada seleccionada (si agregué una).</Text>
           </TouchableOpacity>
         </>}
         <View style={styles.formActions}>
           {!!editing&&<OutlineButton onPress={clear}>Cancelar edición</OutlineButton>}
           <GradientButton disabled={busy} onPress={save}>{busy?'Guardando…':editing?'Guardar cambios':'Enviar para revisión'}</GradientButton>
         </View>
       </View>
     </View>
   </View>
 </MusicScreen>;
}
const styles=StyleSheet.create({
 artistHint:{fontSize:13,color:'#A8B9B6',lineHeight:19,marginBottom:10},
 artistLinked:{fontSize:13,color:c.aqua,fontWeight:'800',marginTop:-4,marginBottom:11},
 summary:{flexDirection:'row',alignItems:'center',gap:16,flexWrap:'wrap',backgroundColor:'#08191B',borderWidth:1,borderColor:'rgba(42,242,208,.3)',padding:20,borderRadius:24,marginBottom:24,overflow:'hidden'},
 summaryIcon:{width:58,height:58,borderRadius:16,alignItems:'center',justifyContent:'center'},
 summaryTitle:{fontWeight:'900',fontSize:17,color:c.ink},summarySub:{fontSize:14,color:ink.muted,lineHeight:18,marginTop:6},
 addNew:{paddingVertical:12,paddingHorizontal:17,backgroundColor:c.aqua,borderRadius:13},addNewText:{color:'#002D27',fontWeight:'900',fontSize:14},
 columns:{gap:23},columnsDesktop:{flexDirection:'row',alignItems:'flex-start'},catalog:{minWidth:0},editor:{minWidth:0},
 filters:{flexDirection:'row',flexWrap:'wrap',gap:5,marginBottom:17},
 songCard:{flexDirection:'row',alignItems:'center',gap:12,borderWidth:1,borderColor:'rgba(42,242,208,.14)',backgroundColor:'rgba(29,33,38,.8)',padding:12,borderRadius:18,marginBottom:10},
 songMain:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:2,borderRadius:12},
 songTitle:{color:c.ink,fontWeight:'900',fontSize:14},songMeta:{color:ink.muted,fontSize:12,marginTop:5},
 status:{alignSelf:'flex-start',borderRadius:12,paddingVertical:4,paddingHorizontal:9,marginTop:7},
 statusText:{fontSize:12,fontWeight:'850'},editArrow:{fontSize:24,color:c.aqua},
 formCard:{borderRadius:24,borderWidth:1,borderColor:'rgba(42,242,208,.2)',backgroundColor:'rgba(24,28,33,.97)',padding:24},
 qrCard:{borderRadius:24,borderWidth:1,borderColor:'rgba(42,242,208,.35)',backgroundColor:'#08191B',padding:22,marginBottom:18,overflow:'hidden',alignItems:'center',gap:14},
 qrTitle:{color:c.ink,fontWeight:'900',fontSize:19,textAlign:'center'},
 qrFrame:{padding:12,borderRadius:18,backgroundColor:'#FFFFFF'},qrImage:{width:200,height:200,backgroundColor:'#FFFFFF',borderRadius:8},
 qrHint:{color:ink.muted,fontSize:14,lineHeight:20,textAlign:'center',maxWidth:380},qrWait:{alignItems:'center',gap:12,paddingVertical:10},
 formTitle:{fontSize:21,fontWeight:'900',color:c.ink},formSub:{fontSize:14,color:ink.muted,lineHeight:20,marginTop:7,marginBottom:21},
 coverArea:{flexDirection:'row',alignItems:'center',gap:15,padding:14,backgroundColor:'#122E2E',borderRadius:16,marginBottom:17},
 coverTitle:{color:c.ink,fontSize:14,fontWeight:'900'},coverSub:{color:ink.muted,fontSize:12,lineHeight:18,marginTop:5},
 coverActions:{flexDirection:'row',gap:8,alignItems:'center',flexWrap:'wrap',marginTop:12},
 coverPicker:{flexDirection:'row',alignItems:'center',gap:7,borderWidth:1,borderColor:'rgba(42,242,208,.55)',borderRadius:12,paddingVertical:9,paddingHorizontal:12},
 coverPickerText:{color:c.aqua,fontSize:13,fontWeight:'850'},
 coverRemove:{flexDirection:'row',alignItems:'center',gap:3,padding:9},
 coverRemoveText:{color:ink.muted,fontSize:12},
 coverFilename:{color:'#A6FFE4',fontSize:11,marginTop:8},
 field:{marginBottom:16},fieldLabel:{color:c.ink,fontWeight:'800',fontSize:14,marginBottom:10},
 input:{minHeight:51,borderRadius:12,borderWidth:1,borderColor:'#26504F',backgroundColor:'#061619',color:c.ink,paddingHorizontal:14},
 choices:{flexDirection:'row',flexWrap:'wrap',gap:3,marginBottom:18},
 fileButton:{flexDirection:'row',gap:13,alignItems:'center',padding:17,borderRadius:14,borderWidth:1,borderColor:'#3C8F7F',borderStyle:'dashed',backgroundColor:'#112F2C',marginBottom:17},
 fileIcon:{fontSize:31,color:c.aqua},fileTitle:{color:c.aqua,fontSize:14,fontWeight:'900'},fileSub:{color:ink.muted,fontSize:12,marginTop:5},
 confirm:{flexDirection:'row',gap:11,alignItems:'center',paddingVertical:13},
 check:{width:24,height:24,borderRadius:7,borderWidth:1,borderColor:c.aqua,alignItems:'center',justifyContent:'center'},
 checked:{backgroundColor:c.aqua},confirmText:{flex:1,fontSize:14,color:ink.muted,lineHeight:19},
 formActions:{flexDirection:'row',justifyContent:'flex-end',gap:9,marginTop:18,flexWrap:'wrap'},
 cancel:{paddingVertical:14,paddingHorizontal:15,borderWidth:1,borderColor:'#41665F',borderRadius:12},
 cancelText:{color:c.ink,fontWeight:'800'},send:{backgroundColor:c.aqua,paddingVertical:15,paddingHorizontal:21,borderRadius:12},
 sendText:{fontWeight:'900',color:'#002D27'},success:{borderWidth:1,borderColor:'#268A6A',padding:13,backgroundColor:'#123C30',borderRadius:13,marginBottom:15},
 successText:{color:'#A6FFE4',fontWeight:'800',fontSize:14,lineHeight:20}
});

