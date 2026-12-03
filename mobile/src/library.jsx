import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,TextInput,Modal,Pressable,TouchableOpacity,ScrollView,StyleSheet,Platform} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {request} from './api';
import {useSession} from './session';
import Icon from './icons';
import {colors as c,gradients} from './theme';

// Biblioteca del oyente en memoria: favoritos y playlists compartidos por toda la app.
// Permite marcar ♥ y añadir a una playlist desde cualquier lista de canciones.
const Context=createContext(null);
const none={favorites:new Set(),playlists:[],reload:async()=>{},toggleFavorite:async()=>{},openPicker:()=>{},openCreate:()=>{},notify:()=>{}};

export function LibraryProvider({children}){
  const {token,user}=useSession();
  const listener=!!token&&user?.rol==='usuario';
  const [favorites,setFavorites]=useState(()=>new Set());
  const [playlists,setPlaylists]=useState([]);
  const [picker,setPicker]=useState(null);        // canción que se va a añadir
  const [creating,setCreating]=useState(false);
  const [name,setName]=useState('');
  const [busy,setBusy]=useState(false);
  const [toast,setToast]=useState('');
  const timer=useRef(null);

  const notify=useCallback(message=>{
    setToast(message);
    clearTimeout(timer.current);
    timer.current=setTimeout(()=>setToast(''),2600);
  },[]);
  useEffect(()=>()=>clearTimeout(timer.current),[]);

  const reload=useCallback(async()=>{
    if(!listener){setFavorites(new Set());setPlaylists([]);return;}
    const [f,p]=await Promise.allSettled([request('/me/favorites',{token}),request('/me/playlists',{token})]);
    if(f.status==='fulfilled')setFavorites(new Set((f.value||[]).map(s=>String(s._id))));
    if(p.status==='fulfilled')setPlaylists(p.value||[]);
  },[listener,token]);
  useEffect(()=>{reload();},[reload]);

  const toggleFavorite=useCallback(async song=>{
    if(!song?._id||!listener)return;
    const id=String(song._id),had=favorites.has(id);
    setFavorites(prev=>{const next=new Set(prev);had?next.delete(id):next.add(id);return next;});
    try{
      await request(`/me/favorites/${id}`,{token,method:had?'DELETE':'PUT'});
      notify(had?'Quitada de tus favoritos':'Añadida a tus favoritos');
    }catch(e){
      setFavorites(prev=>{const next=new Set(prev);had?next.add(id):next.delete(id);return next;});
      notify(e.message||'No se pudo actualizar el favorito.');
    }
  },[favorites,listener,token,notify]);

  const addToPlaylist=async playlist=>{
    if(!picker||busy)return;
    setBusy(true);
    try{
      await request(`/me/playlists/${playlist._id}/songs/${picker._id}`,{token,method:'POST'});
      notify(`Añadida a «${playlist.nombre}»`);
      setPicker(null);reload();
    }catch(e){notify(e.message||'No se pudo añadir la canción.');}
    finally{setBusy(false);}
  };
  const createPlaylist=async()=>{
    const title=name.trim();
    if(!title||busy)return;
    setBusy(true);
    try{
      const created=await request('/me/playlists',{token,method:'POST',body:{nombre:title}});
      if(picker?._id)await request(`/me/playlists/${created._id}/songs/${picker._id}`,{token,method:'POST'});
      notify(picker?`Playlist «${title}» creada con tu canción`:`Playlist «${title}» creada`);
      setName('');setCreating(false);setPicker(null);reload();
    }catch(e){notify(e.message||'No se pudo crear la playlist.');}
    finally{setBusy(false);}
  };
  const openPicker=useCallback(song=>{if(listener){setCreating(false);setName('');setPicker(song);}},[listener]);
  const openCreate=useCallback(()=>{if(listener){setPicker(null);setName('');setCreating(true);}},[listener]);
  const close=()=>{setPicker(null);setCreating(false);setName('');};

  const value=useMemo(()=>({favorites,playlists,reload,toggleFavorite,openPicker,openCreate,notify}),
    [favorites,playlists,reload,toggleFavorite,openPicker,openCreate,notify]);
  const open=!!picker||creating;
  const showForm=creating||(picker&&!playlists.length);
  return <Context.Provider value={value}>
    {children}
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Cerrar">
        <Pressable style={styles.sheet} onPress={e=>e.stopPropagation?.()}>
          <LinearGradient colors={['rgba(42,242,208,.16)','rgba(42,242,208,0)']} style={StyleSheet.absoluteFill} pointerEvents="none"/>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{picker?'Añadir a una playlist':'Nueva playlist'}</Text>
            <TouchableOpacity onPress={close} accessibilityRole="button" accessibilityLabel="Cerrar" style={styles.sheetClose}><Icon name="close" size={18}/></TouchableOpacity>
          </View>
          {!!picker&&<Text style={styles.sheetSong} numberOfLines={1}>♫  {picker.nombre} · {picker.artistaNombre}</Text>}
          {!showForm&&<>
            <ScrollView style={{maxHeight:300}} showsVerticalScrollIndicator={false}>
              {playlists.map(p=><TouchableOpacity key={p._id} disabled={busy} onPress={()=>addToPlaylist(p)} accessibilityRole="button" style={styles.option}>
                <View style={styles.optionIcon}><Icon name="music" size={18} color={c.aqua}/></View>
                <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={styles.optionName}>{p.nombre}</Text>
                  <Text style={styles.optionMeta}>{p.canciones?.length||0} canciones</Text></View>
                <Icon name="plus" size={18} color={c.aqua}/>
              </TouchableOpacity>)}
            </ScrollView>
            <TouchableOpacity onPress={()=>{setName('');setCreating(true);}} accessibilityRole="button" style={styles.newRow}>
              <Icon name="plus" size={18} color={c.aqua}/><Text style={styles.newText}>Crear playlist nueva</Text>
            </TouchableOpacity>
          </>}
          {!!showForm&&<>
            <TextInput autoFocus value={name} onChangeText={setName} maxLength={100} placeholder="Nombre de la playlist"
              placeholderTextColor={c.muted} onSubmitEditing={createPlaylist} style={styles.input} accessibilityLabel="Nombre de la playlist"/>
            <TouchableOpacity disabled={!name.trim()||busy} onPress={createPlaylist} accessibilityRole="button" activeOpacity={.85}>
              <LinearGradient colors={gradients.aqua} start={{x:0,y:0}} end={{x:1,y:1}} style={[styles.create,(!name.trim()||busy)&&{opacity:.45}]}>
                <Text style={styles.createText}>{busy?'Creando…':'Crear playlist'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </>}
        </Pressable>
      </Pressable>
    </Modal>
    {!!toast&&<View pointerEvents="none" style={styles.toastWrap}><View style={styles.toast}><Icon name="check" size={16} color={c.aqua}/><Text style={styles.toastText}>{toast}</Text></View></View>}
  </Context.Provider>;
}
export const useLibrary=()=>useContext(Context)||none;

const styles=StyleSheet.create({
  backdrop:{flex:1,backgroundColor:'rgba(0,6,8,.72)',alignItems:'center',justifyContent:'center',padding:18},
  sheet:{width:'100%',maxWidth:430,backgroundColor:'#1A1E23',borderRadius:22,borderWidth:1,borderColor:'#1F5750',padding:20,overflow:'hidden',
    ...Platform.select({web:{boxShadow:'0 24px 70px rgba(0,0,0,.65)'},default:{elevation:12}})},
  sheetHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:6},
  sheetTitle:{color:c.ink,fontSize:19,fontWeight:'900'},
  sheetClose:{width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center',backgroundColor:'#13272B'},
  sheetSong:{color:'#8FB8B1',fontSize:14,marginBottom:14,marginTop:4},
  option:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10,paddingHorizontal:8,borderRadius:12},
  optionIcon:{width:42,height:42,borderRadius:11,backgroundColor:'#103632',alignItems:'center',justifyContent:'center'},
  optionName:{color:c.ink,fontWeight:'800',fontSize:14},optionMeta:{color:'#8FB8B1',fontSize:12,marginTop:3},
  newRow:{flexDirection:'row',alignItems:'center',gap:10,marginTop:10,padding:13,borderRadius:13,borderWidth:1,borderColor:'#276B61',borderStyle:'dashed',justifyContent:'center'},
  newText:{color:c.aqua,fontWeight:'900',fontSize:14},
  input:{marginTop:14,minHeight:50,borderRadius:13,borderWidth:1,borderColor:'#2B6B61',backgroundColor:'#101214',color:c.ink,paddingHorizontal:15,fontSize:14},
  create:{marginTop:14,minHeight:50,borderRadius:25,alignItems:'center',justifyContent:'center'},
  createText:{color:'#00322B',fontWeight:'900',fontSize:14},
  toastWrap:{position:'absolute',left:0,right:0,bottom:120,alignItems:'center',zIndex:9999},
  toast:{flexDirection:'row',alignItems:'center',gap:9,paddingVertical:12,paddingHorizontal:18,borderRadius:26,backgroundColor:'#0D2A28',borderWidth:1,borderColor:'#2AF2D0',
    ...Platform.select({web:{boxShadow:'0 10px 34px rgba(0,0,0,.55)'},default:{elevation:10}})},
  toastText:{color:c.ink,fontWeight:'800',fontSize:14}
});

