import React,{useEffect,useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,Alert,StyleSheet,ActivityIndicator,useWindowDimensions} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import {useSession} from '../src/session';
import {request,API_URL} from '../src/api';
import {MusicScreen,Heading,Panel,ActionButton,Tag,Empty} from '../src/ui';
import {colors as c} from '../src/theme';
const types=[['cancion','Canción'],['instrumental','Instrumental'],['remix','Remix'],['en_vivo','En vivo']];
const initial={nombre:'',artistaNombre:'',generoId:'',duracion:'180',licencia:'',tipo:'cancion',clasificacion:'todo_publico'};
export default function MyMusic(){
 const {width}=useWindowDimensions();const wide=width>=960;
 const {token,user}=useSession();
 const [songs,setSongs]=useState([]),[genres,setGenres]=useState([]),[busy,setBusy]=useState(false),[editing,setEditing]=useState(null),[file,setFile]=useState(null);
 const [form,setForm]=useState(initial);
 const set=(k,v)=>setForm(f=>({...f,[k]:v}));
 async function load(){try{const [s,g]=await Promise.all([request('/me/songs',{token}),request('/genres',{token})]);setSongs(s);setGenres(g);}catch(e){Alert.alert('Error',e.message);}}
 useEffect(()=>{if(token&&user?.rol==='usuario')load();},[token,user?.rol]);
 function edit(s){setEditing(s._id);setFile(null);setForm({nombre:s.nombre,artistaNombre:s.artistaNombre,generoId:String(s.generoId?._id||s.generoId),duracion:String(s.duracion),licencia:s.licencia,tipo:s.tipo,clasificacion:s.clasificacion});}
 function clear(){setEditing(null);setFile(null);setForm(initial);}
 async function pick(){try{const r=await DocumentPicker.getDocumentAsync({type:['audio/mpeg','audio/wav','audio/x-wav','audio/mp4','audio/ogg'],copyToCacheDirectory:true});if(!r.canceled&&r.assets?.[0])setFile(r.assets[0]);}catch(e){Alert.alert('Archivo',e.message);}}
 async function save(){
  if(!form.nombre.trim()||!form.artistaNombre.trim()||!form.generoId)return Alert.alert('Datos incompletos','Completa nombre, artista y género.');
  if(!editing&&!file)return Alert.alert('Audio faltante','Selecciona un audio propio o autorizado.');
  if(!editing&&!form.licencia.trim())return Alert.alert('Licencia','Indica por qué tienes derecho a publicar la canción.');
  setBusy(true);try{
   if(editing){await request(`/me/songs/${editing}`,{token,method:'PATCH',body:{nombre:form.nombre,artistaNombre:form.artistaNombre,generoId:form.generoId,tipo:form.tipo,clasificacion:form.clasificacion}});Alert.alert('Guardado','Cambios guardados. Una canción publicada volverá a revisión.');}
   else{
    const f=new FormData();Object.entries({...form,derechosConfirmados:'true'}).forEach(([k,v])=>f.append(k,String(v)));
    f.append('audio',{uri:file.uri,name:file.name||'audio.mp3',type:file.mimeType||'audio/mpeg'});
    const response=await fetch(`${API_URL}/me/submissions`,{method:'POST',headers:{Authorization:`Bearer ${token}`},body:f});
    const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'No se pudo subir.');
    Alert.alert('Enviada','Tu canción está pendiente de revisión administrativa.');
   }
   clear();await load();
  }catch(e){Alert.alert('Error',e.message);}finally{setBusy(false);}
 }
 if(user?.rol!=='usuario')return <MusicScreen><Empty>La creación musical está disponible para cuentas de usuario.</Empty></MusicScreen>;
 return <MusicScreen><Heading subtitle="Sube tus audios y edita las canciones que has creado.">Mis canciones</Heading>
  <View style={[styles.sections,wide&&styles.sectionsWide]}><View style={styles.catalogColumn}><Panel><Text style={styles.section}>♫  Mi catálogo</Text><Text style={styles.muted}>Puedes editar tus canciones, pero no eliminarlas.</Text>
   {songs.map(s=><TouchableOpacity activeOpacity={.75} style={[styles.songCard,editing===s._id&&styles.selectedSong]} key={s._id} onPress={()=>edit(s)}><View style={styles.square}><Text style={{fontSize:20,color:c.aqua}}>♫</Text></View><View style={{flex:1}}><Text style={styles.bold}>{s.nombre}</Text><Text style={styles.mutedSmall}>{s.artistaNombre} · {s.estado}</Text></View><Text style={styles.aqua}>Editar →</Text></TouchableOpacity>)}
   {!songs.length&&<Text style={styles.muted}>Todavía no has subido ninguna canción.</Text>}
   <ActionButton secondary style={{marginTop:16}} onPress={clear}>＋  Nueva canción</ActionButton>
  </Panel></View>
  <View style={styles.editorColumn}><Panel><Text style={styles.section}>{editing?'Editar mi canción':'Subir nueva canción'}</Text><Text style={styles.muted}>{editing?'Modifica el título, artista, género o clasificación.':'Los audios necesitan autorización y aprobación antes de publicarse.'}</Text>
   {['nombre','artistaNombre'].map(k=><View key={k} style={styles.field}><Text style={styles.label}>{k==='nombre'?'Nombre de la canción':'Nombre del artista'}</Text><TextInput placeholder={k==='nombre'?'Escribe el título':'Escribe el artista'} placeholderTextColor={c.muted} style={styles.input} value={form[k]} onChangeText={v=>set(k,v)}/></View>)}
   <Text style={styles.label}>Género musical</Text><View style={styles.choices}>{genres.map(g=><Tag key={g._id} active={form.generoId===g._id} onPress={()=>set('generoId',g._id)}>{g.nombre}</Tag>)}</View>
   <Text style={styles.label}>Tipo de canción</Text><View style={styles.choices}>{types.map(([k,label])=><Tag key={k} active={form.tipo===k} onPress={()=>set('tipo',k)}>{label}</Tag>)}</View>
   <Text style={styles.label}>Clasificación</Text><View style={styles.choices}>{[['todo_publico','Todo público'],['explicita','Explícita']].map(([k,label])=><Tag key={k} active={form.clasificacion===k} onPress={()=>set('clasificacion',k)}>{label}</Tag>)}</View>
   {!editing&&<><View style={styles.field}><Text style={styles.label}>Duración (segundos)</Text><TextInput keyboardType="numeric" style={styles.input} value={form.duracion} onChangeText={v=>set('duracion',v)}/></View><View style={styles.field}><Text style={styles.label}>Derechos / licencia</Text><TextInput style={styles.input} value={form.licencia} onChangeText={v=>set('licencia',v)} placeholder="Ej. Música original, soy titular" placeholderTextColor={c.muted}/></View><ActionButton secondary onPress={pick}>{file?`✓  ${file.name}`:'↑  Seleccionar audio MP3, WAV, M4A u OGG'}</ActionButton><Text style={styles.muted}>Al enviarla confirmas que tienes los derechos para distribuirla. Máximo 25 MB por archivo.</Text></>}
   <ActionButton disabled={busy} style={{marginTop:18}} onPress={save}>{busy?'Guardando…':editing?'Guardar edición →':'Enviar para revisión →'}</ActionButton>
  </Panel></View></View><Text style={styles.footer}>El estudio de composición multipista llegará en una siguiente etapa.</Text>
 </MusicScreen>;
}
const styles=StyleSheet.create({sections:{gap:20},sectionsWide:{flexDirection:'row',alignItems:'flex-start'},catalogColumn:{flex:0.85,minWidth:0},editorColumn:{flex:1.15,minWidth:0},section:{fontSize:20,fontWeight:'900',color:c.ink,marginBottom:9},muted:{color:c.muted,fontSize:13,lineHeight:21,marginBottom:14},mutedSmall:{color:c.muted,fontSize:12,marginTop:5},bold:{color:c.ink,fontSize:14,fontWeight:'800'},aqua:{color:c.aqua,fontWeight:'800',fontSize:12},songCard:{backgroundColor:c.bg,borderRadius:13,padding:12,borderWidth:1,borderColor:c.border,flexDirection:'row',alignItems:'center',gap:11,marginTop:9},selectedSong:{borderColor:c.aqua},square:{height:40,width:40,backgroundColor:c.surface2,borderRadius:10,alignItems:'center',justifyContent:'center'},field:{marginBottom:16},label:{color:c.ink,fontSize:13,fontWeight:'800',marginBottom:9,marginTop:5},input:{borderColor:c.border,borderWidth:1,borderRadius:12,color:c.ink,backgroundColor:c.bg,paddingHorizontal:14,minHeight:49},choices:{flexDirection:'row',flexWrap:'wrap',gap:0,marginBottom:14},footer:{color:c.muted,fontSize:12,lineHeight:20,textAlign:'center',marginTop:5}});
