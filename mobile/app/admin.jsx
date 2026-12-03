import React,{useEffect,useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,ScrollView,ActivityIndicator,StyleSheet,Platform,Linking,useWindowDimensions,Alert} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Redirect,router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useSession} from '../src/session';
import {isStaffRole} from '../src/access';
import {request,API_URL} from '../src/api';
import {Cover,ArtistLogo,Hoverable} from '../src/design';
import Icon from '../src/icons';
import {colors as c,gradients} from '../src/theme';

const iconMap={'▦':'grid','♫':'music','♙':'user','▣':'disc','◈':'compass','▤':'list','✉':'bell','⚙':'sliders'};
const sections=[
  {id:'resumen',label:'Dashboard',icon:'▦',permission:'stats:view'},
  {id:'canciones',label:'Canciones',icon:'♫',permission:['songs:delete','songs:edit','songs:review']},
  {id:'artistas',label:'Artistas',icon:'♙',permission:['artists:manage','stats:view']},
  {id:'albumes',label:'Álbumes',icon:'▣',permission:['albums:manage','stats:view']},
  {id:'generos',label:'Géneros',icon:'◈',permission:'genres:manage'},
  {id:'usuarios',label:'Usuarios',icon:'♙',permission:'users:manage'},
  {id:'empleados',label:'Empleados',icon:'▤',permission:'employees:manage'},
  {id:'solicitudes',label:'Solicitudes',icon:'✉',permission:'songs:review'},
  {id:'cuenta',label:'Mi cuenta',icon:'⚙',permission:null}
];
const permissions=[
  ['stats:view','Ver estadísticas'],
  ['songs:delete','Eliminar (desactivar) canciones'],
  ['songs:edit','Editar canciones'],
  ['songs:review','Revisar publicaciones'],
  ['artists:manage','Crear, editar y eliminar artistas'],
  ['albums:manage','Crear, editar y eliminar álbumes'],
  ['genres:manage','Gestionar géneros'],
  ['users:manage','Gestionar usuarios'],
  ['employees:manage','Gestionar empleados']
];
const initialStaff={nombre:'',correo:'',password:'',puesto:'Moderación',rol:'empleado',permisos:[]};
const fmt=n=>Number(n||0).toLocaleString('es-MX');
const date=d=>d?new Date(d).toLocaleDateString('es-MX'):'—';
const roleLabel={usuario:'Usuario',empleado:'Empleado',administrador:'Administrador',superadmin:'Superadministrador'};

function Press({children,onPress,secondary=false,danger=false,disabled=false,compact=false,style}){
  return <Hoverable accessibilityRole="button" onPress={onPress} disabled={disabled} hoverStyle={{opacity:.86,transform:[{translateY:-1}]}}
    style={[styles.button,secondary&&styles.buttonSecondary,danger&&styles.buttonDanger,compact&&styles.buttonCompact,disabled&&styles.disabled,style]}>
    {!secondary&&!danger&&<LinearGradient pointerEvents="none" colors={gradients.aqua} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>}
    <Text style={[styles.buttonText,(secondary||danger)&&styles.secondaryText,danger&&styles.dangerText]}>{children}</Text>
  </Hoverable>;
}
function Box({children,style}){return <View style={[styles.card,style]}>{children}</View>;}
function Label({children}){return <Text style={styles.fieldLabel}>{children}</Text>;}
function Field({label,value,onChangeText,placeholder,secureTextEntry=false,keyboardType='default',multiline=false}){
  return <View style={styles.field}>
    <Label>{label}</Label>
    <TextInput accessibilityLabel={label} style={[styles.input,multiline&&{minHeight:76,textAlignVertical:'top'}]}
      placeholder={placeholder||label} placeholderTextColor={c.muted} value={value||''}
      onChangeText={onChangeText} secureTextEntry={secureTextEntry} keyboardType={keyboardType}
      multiline={multiline} autoCapitalize={keyboardType==='email-address'?'none':'sentences'}/>
  </View>;
}
function Status({value}){
  const active=['activo','publicada','aprobada'].includes(value);
  return <View style={[styles.status,active&&styles.statusActive]}><Text style={[styles.statusText,active&&styles.statusTextActive]}>{value||'—'}</Text></View>;
}
function NoData({children}){return <View style={styles.noData}><Text style={styles.noDataIcon}>♫</Text><Text style={styles.mutedCenter}>{children}</Text></View>;}
function Item({icon='♫',title,description,children}){
  return <View style={styles.item}>
    <View style={styles.itemIcon}><Text style={styles.itemIconText}>{icon}</Text></View>
    <View style={styles.itemBody}><Text style={styles.itemTitle}>{title||'Sin nombre'}</Text><Text style={styles.itemDescription}>{description||'—'}</Text></View>
    {children}
  </View>;
}
function PermissionOptions({selected,onChange}){
  return <View style={styles.permissions}>
    {permissions.map(([key,label])=>{
      const checked=selected.includes(key);
      return <TouchableOpacity key={key} accessibilityRole="checkbox" accessibilityState={{checked}}
        onPress={()=>onChange(checked?selected.filter(v=>v!==key):[...selected,key])}
        style={[styles.permission,checked&&styles.permissionActive]}>
        <Text style={[styles.permissionText,checked&&{color:c.aqua}]}>{checked?'✓  ':'○  '}{label}</Text>
      </TouchableOpacity>;
    })}
  </View>;
}

async function confirmDialog(title,message){
  if(Platform.OS==='web')return typeof window!=='undefined'&&window.confirm(message);
  return new Promise(resolve=>Alert.alert(title,message,[
    {text:'Cancelar',style:'cancel',onPress:()=>resolve(false)},
    {text:'Confirmar',onPress:()=>resolve(true)}
  ],{cancelable:true,onDismiss:()=>resolve(false)}));
}

export default function Admin(){
  const {token,user,ready,signOut}=useSession();
  const {width}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const desktop=width>=970;
  const tablet=width>=680;
  const staffRole=isStaffRole(user?.rol);
  const can=code=>user?.rol==='superadmin'||(Array.isArray(code)?code.some(x=>!!user?.permisos?.includes(x)):!!user?.permisos?.includes(code));
  const nav=sections.filter(s=>!s.permission||can(s.permission));
  const [view,setView]=useState('resumen');
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [refresh,setRefresh]=useState(0);
  const [filter,setFilter]=useState('');
  const [genreName,setGenreName]=useState('');
  const [editGenre,setEditGenre]=useState(null);
  const [editArtist,setEditArtist]=useState(null);
  const [editAlbum,setEditAlbum]=useState(null);
  const [editSong,setEditSong]=useState(null),[genresList,setGenresList]=useState([]),[artistOptions,setArtistOptions]=useState([]);
  const [staff,setStaff]=useState(initialStaff);
  const [editEmployee,setEditEmployee]=useState(null);

  useEffect(()=>{
    if(ready&&staffRole&&!nav.some(s=>s.id===view))setView(nav[0]?.id||'cuenta');
  },[ready,staffRole,user?.rol,user?.permisos?.join(','),view]);

  const routes={
    resumen:'/admin/stats',canciones:'/admin/catalog',artistas:'/admin/artists',albumes:'/admin/albums',generos:'/admin/genres',
    usuarios:'/admin/users',empleados:'/admin/employees',solicitudes:'/admin/submissions'
  };
  useEffect(()=>{
    if(!ready||!token||!staffRole)return;
    if(view==='cuenta'){setData(null);setLoading(false);return;}
    const section=sections.find(x=>x.id===view);
    if(section?.permission&&!can(section.permission))return;
    let live=true;
    setLoading(true);setError('');setData(null);
    request(routes[view],{token})
      .then(result=>{if(live)setData(result);})
      .catch(e=>{if(live)setError(e.message);})
      .finally(()=>{if(live)setLoading(false);});
    return()=>{live=false;};
  },[ready,token,staffRole,view,refresh,user?.permisos?.join(',')]);

  useEffect(()=>{
    if(!ready||!token||!staffRole)return;
    if(view==='canciones'&&can('songs:edit'))request('/genres',{token}).then(g=>setGenresList(g||[])).catch(()=>{});
    if(view==='albumes'&&can('albums:manage'))request('/admin/artists',{token}).then(a=>setArtistOptions((a||[]).filter(x=>x.estado!=='suspendido'))).catch(()=>{});
  },[ready,token,staffRole,view,refresh]);

  async function run(fn,success,confirmMessage){
    if(busy)return;
    if(confirmMessage&&!await confirmDialog('Confirmar acción',confirmMessage))return;
    setBusy(true);setError('');setNotice('');
    try{
      await fn();setNotice(success);
      setRefresh(n=>n+1);
      return true;
    }catch(e){setError(e.message);return false;}
    finally{setBusy(false);}
  }
  function navigate(next){setView(next);setError('');setNotice('');setFilter('');setEditGenre(null);setEditEmployee(null);setEditArtist(null);setEditAlbum(null);setEditSong(null);}
  const items=Array.isArray(data)?data.filter(row=>JSON.stringify(row).toLocaleLowerCase('es').includes(filter.toLocaleLowerCase('es'))):[];
  async function logout(){await signOut();router.replace('/login');}
  async function loadStarterReferences(){
    if(user?.rol!=='superadmin')return setError('Esta acción requiere ser superadministrador.');
    await run(
      ()=>request('/admin/references/seed',{token,method:'POST'}),
      'Catálogo actualizado: 25 canciones informativas, 22 lanzamientos y 10 perfiles de artistas.',
      '¿Registrar o completar los 22 álbumes, EPs y sencillos, 25 fichas y 10 artistas? No se copiarán audios comerciales ni se duplicarán registros.'
    );
  }
  function editArtistRecord(artist){
    setEditArtist({...artist,estilosTexto:(artist.estilos||[]).join(', ')});
    setEditAlbum(null);setEditSong(null);setError('');setNotice('');
  }
  async function saveArtist(){
    if(!can('artists:manage')||!editArtist)return;
    const name=(editArtist.nombreArtistico||'').trim();
    if(name.length<2)return setError('Escribe el nombre artístico (mínimo 2 caracteres).');
    const stylesList=(editArtist.estilosTexto||'').split(',').map(v=>v.trim()).filter(Boolean);
    if(stylesList.length>6||stylesList.some(v=>v.length>40))
      return setError('Escribe máximo 6 estilos, separados por coma (40 caracteres cada uno).');
    const fields={nombreArtistico:name,descripcion:(editArtist.descripcion||'').trim(),pais:(editArtist.pais||'').trim(),estilos:stylesList};
    const creating=!editArtist._id;
    const ok=await run(()=>request(creating?'/admin/artists':`/admin/artists/${editArtist._id}`,{
      token,method:creating?'POST':'PATCH',body:fields
    }),creating?'Artista creado correctamente.':'Perfil de artista guardado correctamente.');
    if(ok)setEditArtist(null);
  }
  function newArtistRecord(){setEditArtist({nombreArtistico:'',pais:'',estilosTexto:'',descripcion:''});setEditAlbum(null);setEditSong(null);setError('');setNotice('');}
  function newAlbumRecord(){setEditAlbum({nombre:'',anioTexto:String(new Date().getFullYear()),descripcion:'',tipo:'album',artistaSel:''});setEditArtist(null);setEditSong(null);setError('');setNotice('');}
  function editSongRecord(song){
    setEditSong({...song,generoSel:String(song.generoId?._id||song.generoId||'')});
    setEditArtist(null);setEditAlbum(null);setError('');setNotice('');
  }
  async function saveSong(){
    if(!can('songs:edit')||!editSong)return;
    if(!editSong.nombre?.trim()||!editSong.artistaNombre?.trim()||!editSong.generoSel)
      return setError('Escribe el título y el artista y selecciona un género.');
    const ok=await run(()=>request(`/admin/songs/${editSong._id}`,{token,method:'PATCH',body:{
      nombre:editSong.nombre.trim(),artistaNombre:editSong.artistaNombre.trim(),generoId:editSong.generoSel,
      tipo:editSong.tipo||'cancion',clasificacion:editSong.clasificacion||'todo_publico'
    }}),'Canción actualizada.');
    if(ok)setEditSong(null);
  }
  function editAlbumRecord(album){
    setEditAlbum({...album,anioTexto:String(album.anio||''),artistaSel:String(album.artistaId?._id||'')});
    setEditArtist(null);setEditSong(null);setError('');setNotice('');
  }
  async function saveAlbum(){
    if(!can('albums:manage')||!editAlbum)return;
    const year=Number(editAlbum.anioTexto);
    if(!editAlbum.nombre?.trim()||!Number.isInteger(year)||year<1900||year>new Date().getFullYear()+1)
      return setError('Escribe un nombre y un año válido para el lanzamiento.');
    const creating=!editAlbum._id;
    if(creating&&!editAlbum.artistaSel)return setError('Selecciona el artista del lanzamiento.');
    const fields={
      nombre:editAlbum.nombre.trim(),descripcion:(editAlbum.descripcion||'').trim(),
      anio:year,tipo:editAlbum.tipo||'album',...(editAlbum.artistaSel?{artistaId:String(editAlbum.artistaSel)}:{})
    };
    const ok=await run(()=>request(creating?'/admin/albums':`/admin/albums/${editAlbum._id}`,{
      token,method:creating?'POST':'PATCH',body:fields
    }),creating?'Álbum creado correctamente.':'Lanzamiento actualizado.');
    if(ok)setEditAlbum(null);
  }
  async function createGenre(){
    if(!genreName.trim())return setError('Escribe el nombre del género.');
    const ok=await run(()=>request('/admin/genres',{token,method:'POST',body:{nombre:genreName.trim()}}),'Género creado.');
    if(ok)setGenreName('');
  }
  async function saveGenre(){
    if(!editGenre?.nombre?.trim())return setError('Escribe el nombre del género.');
    const ok=await run(()=>request(`/admin/genres/${editGenre._id}`,{token,method:'PATCH',body:{nombre:editGenre.nombre.trim(),descripcion:editGenre.descripcion||''}}),'Género actualizado.');
    if(ok)setEditGenre(null);
  }
  async function createEmployee(){
    if(!staff.nombre.trim()||!staff.correo.trim()||staff.password.length<12||!staff.puesto.trim()){
      return setError('Completa los datos del empleado. La contraseña necesita 12 caracteres como mínimo.');
    }
    const ok=await run(()=>request('/admin/employees',{token,method:'POST',body:{
      ...staff,nombre:staff.nombre.trim(),correo:staff.correo.trim().toLowerCase(),puesto:staff.puesto.trim()
    }}),'Empleado registrado.');
    if(ok)setStaff(initialStaff);
  }
  async function saveEmployee(){
    if(!editEmployee?.puesto?.trim())return setError('Indica el puesto.');
    const ok=await run(()=>request(`/admin/employees/${editEmployee._id}`,{token,method:'PATCH',
      body:{puesto:editEmployee.puesto.trim(),permisos:editEmployee.permisos||[]}}),'Datos del empleado actualizados.');
    if(ok)setEditEmployee(null);
  }

  if(!ready)return <View style={styles.loadingFull}><ActivityIndicator color={c.aqua} size="large"/></View>;
  if(!token||!user)return <Redirect href="/login"/>;
  if(!staffRole)return <Redirect href="/(tabs)"/>;

  const activeTitle=sections.find(s=>s.id===view)?.label||'Administración';
  const allowed=view==='cuenta'||can(sections.find(s=>s.id===view)?.permission);
  const metrics=[
    {label:'Canciones publicadas',value:data?.canciones,icon:'♫'},
    {label:'Usuarios musicales',value:data?.usuarios,icon:'♙'},
    {label:'Géneros activos',value:data?.generos,icon:'◈'},
    {label:'Solicitudes pendientes',value:data?.pendientes,icon:'✉'}
  ];
  const metricWidth=desktop?'23%':tablet?'46%':'46%';
  const timeline=data?.timeline?.slice(-6)||[];
  const maxActivity=Math.max(1,...timeline.map(x=>Number(x.reproducciones)||0));

  function content(){
    if(view==='cuenta')return <Box>
      <Text style={styles.sectionTitle}>Cuenta de administración</Text>
      <Text style={styles.description}>El acceso depende del rol y los permisos asignados en el servidor.</Text>
      <Item icon="♙" title={user.nombre} description={user.correo}/>
      <Text style={styles.muted}>Rol: {roleLabel[user.rol]||user.rol}</Text>
      <Text style={styles.muted}>Permisos: {user.rol==='superadmin'?'Acceso completo':user.permisos?.length||0}</Text>
      <Press onPress={logout} secondary style={{marginTop:20}}>↪  Cerrar sesión</Press>
    </Box>;
    if(!allowed)return <NoData>No tienes autorización para consultar esta sección.</NoData>;
    if(loading)return <View style={styles.center}><ActivityIndicator size="large" color={c.aqua}/><Text style={styles.muted}>Cargando información…</Text></View>;
    if(!data)return <NoData>No hay información disponible en esta sección.</NoData>;

    if(view==='resumen')return <>
      <View style={styles.metrics}>
        {metrics.map((m,i)=><Box key={m.label} style={[styles.metric,{width:metricWidth,borderTopColor:[c.aqua,c.lilac,c.coral,'#82B8FF'][i]}]}>
          <Icon name={iconMap[m.icon]||'music'} size={25} color={[c.aqua,c.lilac,c.coral,'#82B8FF'][i]}/><Text style={styles.metricValue}>{fmt(m.value)}</Text>
          <Text style={styles.metricLabel}>{m.label}</Text>
        </Box>)}
      </View>
      <Box style={styles.referenceSummary}>
        <View style={styles.referenceText}>
          <Text style={styles.sectionTitle}>♫  Referencias de electrónica: {fmt(data.referencias)}</Text>
          <Text style={styles.description}>Fichas de temas famosos para consulta. No cuentan como canciones publicadas porque aún no tienen audio autorizado.</Text>
        </View>
        <Press compact secondary onPress={()=>navigate('canciones')}>Ver en Canciones</Press>
      </Box>
      <View style={[styles.columns,desktop&&{flexDirection:'row'}]}>
        <Box style={styles.column}>
          <Text style={styles.sectionTitle}>Actividad musical</Text>
          <Text style={styles.description}>Reproducciones reales · últimos seis meses</Text>
          <View style={styles.barChart}>
            {timeline.map(m=><View key={m.mes} style={styles.barColumn}>
              <View style={styles.barTrack}><View style={[styles.bar,{height:`${(Number(m.reproducciones)||0)/maxActivity*100}%`}]}/></View>
              <Text style={styles.barLabel}>{m.mes.slice(5)}</Text>
            </View>)}
          </View>
          {!timeline.some(m=>m.reproducciones>0)&&<Text style={styles.muted}>Todavía no hay reproducciones registradas.</Text>}
        </Box>
        <Box style={styles.column}>
          <Text style={styles.sectionTitle}>Catálogo por género</Text>
          <Text style={styles.description}>Canciones con audio autorizado + fichas informativas sin audio.</Text>
          {(data.porGenero||[]).slice(0,8).map(g=><View key={g.id} style={styles.genreStat}>
            <View style={{flex:1,minWidth:0}}>
              <Text style={styles.itemTitle}>{g.nombre}</Text>
              <Text style={styles.genreBreakdown}>{fmt(g.canciones)} con audio · {fmt(g.referencias)} fichas informativas</Text>
            </View>
            <Text style={styles.highlight}>{fmt((Number(g.canciones)||0)+(Number(g.referencias)||0))}</Text>
          </View>)}
          {!data.porGenero?.length&&<NoData>No hay géneros registrados.</NoData>}
        </Box>
      </View>
      <Box>
        <Text style={styles.sectionTitle}>Novedades del catálogo</Text>
        <Text style={styles.description}>Las grabaciones publicadas y las fichas musicales son tipos de contenido diferentes.</Text>
        {!!data.recientes?.length&&<Text style={styles.catalogSubheading}>Canciones registradas</Text>}
        {(data.recientes||[]).map(s=><Item key={s.id} title={s.nombre} description={`${s.artista} · ${date(s.fecha)}`}>
          <Status value={s.estado}/>
        </Item>)}
        {!!data.referenciasRecientes?.length&&<Text style={[styles.catalogSubheading,{marginTop:16}]}>Fichas informativas recientes</Text>}
        {(data.referenciasRecientes||[]).map(s=><Item key={s.id} icon="♬" title={s.nombre} description={`${s.artista} · ${s.genero||'Electrónica'}`}>
          <Status value="sin audio"/>
        </Item>)}
        {!data.recientes?.length&&!data.referenciasRecientes?.length&&<NoData>Los registros del catálogo aparecerán aquí.</NoData>}
      </Box>
      <Box>
        <Text style={styles.sectionTitle}>Actividad administrativa</Text>
        {(data.actividad||[]).map(a=><Item key={a.id} icon="↗" title={`${a.accion} · ${a.modulo}`} description={`${a.usuario} · ${date(a.fecha)}`}/>)}
        {!data.actividad?.length&&<NoData>No hay acciones registradas.</NoData>}
      </Box>
    </>;
    if(view==='artistas')return <>
      {can('artists:manage')&&editArtist&&<Box>
        <Text style={styles.sectionTitle}>{editArtist._id?`Editar perfil de ${editArtist.nombreArtistico}`:'Nuevo artista'}</Text>
        <Text style={styles.description}>{editArtist._id?'Estos cambios se reflejarán en la ficha del artista y en sus canciones.':'Crea el perfil de un artista para poder asignarle álbumes y canciones.'}</Text>
        <View style={[styles.columns,tablet&&{flexDirection:'row'}]}>
          <View style={styles.column}>
            <Field label="Nombre artístico *" value={editArtist.nombreArtistico||''}
              onChangeText={v=>setEditArtist(a=>({...a,nombreArtistico:v}))}/>
            <Field label="País" value={editArtist.pais||''}
              onChangeText={v=>setEditArtist(a=>({...a,pais:v}))}/>
            <Field label="Estilos separados por comas" value={editArtist.estilosTexto||''}
              onChangeText={v=>setEditArtist(a=>({...a,estilosTexto:v}))}/>
          </View>
          <View style={styles.column}>
            <Field label="Biografía" multiline value={editArtist.descripcion||''}
              onChangeText={v=>setEditArtist(a=>({...a,descripcion:v}))}/>
          </View>
        </View>
        <View style={styles.actions}>
          <Press secondary compact onPress={()=>setEditArtist(null)}>Cancelar</Press>
          <Press compact disabled={busy} onPress={saveArtist}>{editArtist._id?'Guardar perfil':'Crear artista'}</Press>
        </View>
      </Box>}
      <Box>
        <Text style={styles.sectionTitle}>Perfiles de artistas ({items.length})</Text>
        <Text style={styles.description}>Consulta fotos y logos, abre los perfiles interactivos y administra a los artistas. Eliminar un artista lo desactiva (se conserva su historial) y puedes restaurarlo cuando quieras.</Text>
        {can('artists:manage')&&!editArtist&&<View style={styles.referenceActions}><Press compact onPress={newArtistRecord}>＋ Nuevo artista</Press></View>}
        {items.map((artist,i)=><View key={artist._id} style={styles.editorListRow}>
          <TouchableOpacity accessibilityRole="button"
            accessibilityLabel={'Abrir perfil de '+artist.nombreArtistico}
            onPress={()=>router.push({pathname:'/artist/[id]',params:{id:artist._id}})}
            style={styles.adminArtistImages}>
            <Cover uri={artist.fotoUrl} size={80} shape="circle" index={i}/>
            {!!artist.logoUrl&&<ArtistLogo uri={artist.logoUrl} size={70}/>}
          </TouchableOpacity>
          <View style={{flex:1,minWidth:145}}>
            <Text style={styles.itemTitle}>{artist.nombreArtistico}</Text>
            <Text style={styles.itemDescription}>{artist.pais||'País pendiente'} · {(artist.estilos||[]).join(' / ')||'Sin estilos'}</Text>
            <Text numberOfLines={2} style={styles.itemDescription}>{artist.descripcion||'Biografía pendiente'}</Text>
          </View>
          <View style={styles.actions}>
            <Status value={artist.estado==='suspendido'?'desactivado':'activo'}/>
            <Press compact secondary onPress={()=>router.push({pathname:'/artist/[id]',params:{id:artist._id}})}>Ver perfil</Press>
            {can('artists:manage')&&<Press compact onPress={()=>editArtistRecord(artist)}>Editar</Press>}
            {can('artists:manage')&&(artist.estado==='suspendido'
              ?<Press compact secondary disabled={busy} onPress={()=>run(()=>request(`/admin/artists/${artist._id}/restore`,{token,method:'PATCH'}),'Artista restaurado.')}>Restaurar</Press>
              :<Press compact danger disabled={busy} onPress={()=>run(()=>request(`/admin/artists/${artist._id}`,{token,method:'DELETE'}),'Artista desactivado.',`¿Desactivar a «${artist.nombreArtistico}»? Dejará de mostrarse a los oyentes.`)}>Eliminar</Press>)}
          </View>
        </View>)}
        {!items.length&&<NoData>No hay artistas todavía. {can('artists:manage')?'Crea el primero con «Nuevo artista».':''}</NoData>}
      </Box>
    </>;
    if(view==='albumes')return <Box>
      <Text style={styles.sectionTitle}>Álbumes, EPs y sencillos ({items.length})</Text>
      <Text style={styles.description}>Crea, edita y elimina lanzamientos. Eliminar un álbum lo desactiva (se conservan sus canciones) y puedes restaurarlo cuando quieras. Las portadas conceptuales de electrónica no son las carátulas oficiales.</Text>
      <View style={styles.referenceActions}>
        {can('albums:manage')&&!editAlbum&&<Press compact onPress={newAlbumRecord}>＋ Nuevo álbum</Press>}
        {user.rol==='superadmin'&&<Press compact secondary disabled={busy} onPress={loadStarterReferences}>＋ Completar 22 lanzamientos y perfiles</Press>}
      </View>
      {can('albums:manage')&&editAlbum&&<View style={styles.editorForm}>
        <Text style={styles.sectionTitle}>{editAlbum._id?'Editar lanzamiento':'Nuevo lanzamiento'}</Text>
        <View style={[styles.columns,tablet&&{flexDirection:'row'}]}>
          <View style={styles.column}>
            <Field label="Título del lanzamiento *" value={editAlbum.nombre||''}
              onChangeText={v=>setEditAlbum(a=>({...a,nombre:v}))}/>
            <Field label="Año *" value={editAlbum.anioTexto||''} keyboardType="numeric"
              onChangeText={v=>setEditAlbum(a=>({...a,anioTexto:v}))}/>
          </View>
          <View style={styles.column}>
            <Field label="Descripción" multiline value={editAlbum.descripcion||''}
              onChangeText={v=>setEditAlbum(a=>({...a,descripcion:v}))}/>
          </View>
        </View>
        <Label>Tipo de lanzamiento</Label>
        <View style={styles.actions}>{[['album','Álbum'],['ep','EP'],['sencillo','Sencillo']].map(([value,label])=>
          <Press key={value} compact secondary={editAlbum.tipo!==value}
            onPress={()=>setEditAlbum(a=>({...a,tipo:value}))}>{label}</Press>)}</View>
        <View style={{marginTop:13}}><Label>Artista {editAlbum._id?'(opcional: cambia solo si hace falta)':'*'}</Label></View>
        <View style={styles.actions}>{artistOptions.map(a=>
          <Press key={a._id} compact secondary={String(editAlbum.artistaSel)!==String(a._id)}
            onPress={()=>setEditAlbum(x=>({...x,artistaSel:String(a._id)}))}>{a.nombreArtistico}</Press>)}
          {!artistOptions.length&&<Text style={styles.muted}>Primero crea un artista en la sección Artistas.</Text>}</View>
        <View style={[styles.actions,{marginTop:13}]}>
          <Press compact secondary onPress={()=>setEditAlbum(null)}>Cancelar</Press>
          <Press compact disabled={busy} onPress={saveAlbum}>{editAlbum._id?'Guardar lanzamiento':'Crear álbum'}</Press>
        </View>
      </View>}
      <View style={styles.albumAdminGrid}>
        {items.map((album,i)=><View key={album._id} style={styles.albumAdminCard}>
          <Cover uri={album.portadaUrl} size={104} index={i}/>
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.itemTitle} numberOfLines={2}>{album.nombre}</Text>
            <Text style={styles.itemDescription} numberOfLines={2}>{album.artistaId?.nombreArtistico||'Artista'}</Text>
            <Text style={styles.albumAdminMeta}>{album.tipo==='sencillo'?'Sencillo':album.tipo==='ep'?'EP':'Álbum'} · {album.anio||'Sin fecha'}</Text>
            <Text style={styles.albumAdminMeta}>{album.origen==='referencia'?'Ficha informativa':'Música propia'} · {album.portadaConceptual?'Arte MusicAlg':'Portada pendiente'}</Text>
            <View style={[styles.actions,{marginTop:9}]}>
              <Status value={album.estado==='desactivado'?'desactivado':'activo'}/>
              <Press compact secondary onPress={()=>router.push({pathname:'/album/[id]',params:{id:album._id}})}>Ver</Press>
              {can('albums:manage')&&<Press compact onPress={()=>editAlbumRecord(album)}>Editar</Press>}
              {can('albums:manage')&&(album.estado==='desactivado'
                ?<Press compact secondary disabled={busy} onPress={()=>run(()=>request(`/admin/albums/${album._id}/restore`,{token,method:'PATCH'}),'Álbum restaurado.')}>Restaurar</Press>
                :<Press compact danger disabled={busy} onPress={()=>run(()=>request(`/admin/albums/${album._id}`,{token,method:'DELETE'}),'Álbum desactivado.',`¿Desactivar «${album.nombre}»? Dejará de mostrarse a los oyentes.`)}>Eliminar</Press>)}
            </View>
          </View>
        </View>)}
      </View>
      {!items.length&&<NoData>Aún no hay álbumes. {can('albums:manage')?'Crea el primero con «Nuevo álbum».':''}</NoData>}
    </Box>;
    if(view==='canciones'){
      const textFilter=filter.trim().toLocaleLowerCase('es');
      const includesSearch=record=>JSON.stringify(record).toLocaleLowerCase('es').includes(textFilter);
      const catalogSongs=(data.songs||[]).filter(includesSearch);
      const references=(data.references||[]).filter(includesSearch);
      return <>
        {can('songs:edit')&&editSong&&<Box>
          <Text style={styles.sectionTitle}>Editar «{editSong.nombre}»</Text>
          <Text style={styles.description}>Puedes corregir los datos de cualquier canción. El audio y su propietario no se modifican desde aquí.</Text>
          <View style={[styles.columns,tablet&&{flexDirection:'row'}]}>
            <View style={styles.column}>
              <Field label="Nombre de la canción *" value={editSong.nombre||''} onChangeText={v=>setEditSong(x=>({...x,nombre:v}))}/>
              <Field label="Artista *" value={editSong.artistaNombre||''} onChangeText={v=>setEditSong(x=>({...x,artistaNombre:v}))}/>
            </View>
            <View style={styles.column}>
              <Label>Género *</Label>
              <View style={styles.actions}>{genresList.map(g=><Press key={g._id} compact secondary={String(editSong.generoSel)!==String(g._id)}
                onPress={()=>setEditSong(x=>({...x,generoSel:String(g._id)}))}>{g.nombre}</Press>)}</View>
              <View style={{marginTop:13}}><Label>Tipo</Label></View>
              <View style={styles.actions}>{[['cancion','Canción'],['instrumental','Instrumental'],['remix','Remix'],['en_vivo','En vivo']].map(([k,l])=>
                <Press key={k} compact secondary={(editSong.tipo||'cancion')!==k} onPress={()=>setEditSong(x=>({...x,tipo:k}))}>{l}</Press>)}</View>
              <View style={{marginTop:13}}><Label>Clasificación</Label></View>
              <View style={styles.actions}>{[['todo_publico','Todo público'],['explicita','Explícita']].map(([k,l])=>
                <Press key={k} compact secondary={(editSong.clasificacion||'todo_publico')!==k} onPress={()=>setEditSong(x=>({...x,clasificacion:k}))}>{l}</Press>)}</View>
            </View>
          </View>
          <View style={[styles.actions,{marginTop:13}]}>
            <Press secondary compact onPress={()=>setEditSong(null)}>Cancelar</Press>
            <Press compact disabled={busy} onPress={saveSong}>Guardar canción</Press>
          </View>
        </Box>}
        <Box>
          <Text style={styles.sectionTitle}>Catálogo de canciones y fichas</Text>
          <Text style={styles.description}>Aquí aparece toda la música catalogada. Las canciones de usuarios se publican cuando apruebas su solicitud; puedes editarlas o desactivarlas (y restaurarlas). Las fichas informativas no contienen audio.</Text>
          {user.rol==='superadmin'&&<View style={styles.referenceActions}>
            <Press compact disabled={busy} onPress={loadStarterReferences}>＋ Completar catálogo musical</Press>
            <Text style={styles.muted}>Esta carga no duplica registros y no incorpora audio ni portadas ajenas.</Text>
          </View>}
          <Text style={styles.catalogSubheading}>♫  Grabaciones registradas ({catalogSongs.length})</Text>
          {catalogSongs.map(song=><Item key={song._id} title={song.nombre} description={`${song.artistaNombre||'—'} · ${song.generoId?.nombre||'Sin género'} · QR ${song.qrCodigo||'—'}`}>
            <View style={styles.actions}><Status value={song.estado}/>
              {song.estado==='publicada'&&<Press compact secondary onPress={()=>Linking.openURL(`${API_URL}/songs/${song._id}/qr.png`)}>Ver QR</Press>}
              {can('songs:edit')&&<Press compact onPress={()=>editSongRecord(song)}>Editar</Press>}
              {can('songs:delete')&&(song.estado==='desactivada'
                ?<Press compact secondary disabled={busy} onPress={()=>run(()=>request(`/admin/songs/${song._id}/restore`,{token,method:'PATCH'}),'Canción restaurada.')}>Restaurar</Press>
                :<Press compact danger disabled={busy}
                  onPress={()=>run(()=>request(`/admin/songs/${song._id}`,{token,method:'DELETE'}),'Canción desactivada.',`¿Eliminar (desactivar) «${song.nombre}»? Dejará de mostrarse a los oyentes.`)}>
                  Eliminar
                </Press>)}
            </View>
          </Item>)}
          {!catalogSongs.length&&<Text style={styles.muted}>No hay grabaciones registradas en esta búsqueda.</Text>}
          <Text style={[styles.catalogSubheading,{marginTop:24}]}>♬  Fichas informativas ({references.length})</Text>
          {references.map(r=><Item key={r._id||r.clave} icon="♬" title={r.nombre}
            description={`${r.artistaNombre} · ${r.genero||'Electrónica'}`}>
            <View style={styles.actions}>
              <Status value="sin audio"/>
              <Text style={styles.muted}>QR: {r.qrCodigo||'Pendiente'}</Text>
            </View>
          </Item>)}
          {!references.length&&<Text style={styles.muted}>No hay fichas informativas en esta búsqueda.</Text>}
        </Box>
      </>;
    }
    if(view==='generos')return <>
      <Box>
        <Text style={styles.sectionTitle}>{editGenre?'Editar género':'Crear género musical'}</Text>
        <Field label="Nombre del género" value={editGenre?editGenre.nombre:genreName}
          onChangeText={v=>editGenre?setEditGenre(g=>({...g,nombre:v})):setGenreName(v)}/>
        {editGenre&&<Field label="Descripción" value={editGenre.descripcion||''} onChangeText={v=>setEditGenre(g=>({...g,descripcion:v}))} multiline/>}
        <View style={styles.actions}>
          {editGenre&&<Press secondary compact onPress={()=>setEditGenre(null)}>Cancelar</Press>}
          <Press compact disabled={busy} onPress={editGenre?saveGenre:createGenre}>{editGenre?'Guardar cambios':'＋ Crear género'}</Press>
        </View>
      </Box>
      <Box><Text style={styles.sectionTitle}>Géneros registrados</Text>
        {items.map(g=><Item key={g._id} icon="◈" title={g.nombre} description={g.descripcion||'Género musical'}>
          <View style={styles.actions}><Status value={g.activo?'activo':'inactivo'}/>
            <Press compact secondary onPress={()=>setEditGenre({...g})}>Editar</Press>
            <Press compact danger={!!g.activo} secondary={!g.activo} disabled={busy}
              onPress={()=>run(()=>request(`/admin/genres/${g._id}${g.activo?'':'/restore'}`,{token,method:g.activo?'DELETE':'PATCH'}),g.activo?'Género desactivado.':'Género restaurado.',g.activo?`¿Desactivar «${g.nombre}»?`:null)}>
              {g.activo?'Desactivar':'Restaurar'}
            </Press>
          </View>
        </Item>)}
        {!items.length&&<NoData>No hay géneros.</NoData>}
      </Box>
    </>;
    if(view==='usuarios')return <Box>
      <Text style={styles.sectionTitle}>Cuentas de usuarios</Text>
      <Text style={styles.description}>Bloquea o reactiva cuentas musicales. No afecta a los empleados.</Text>
      {items.map(u=><Item key={u._id} icon="♙" title={u.nombre} description={u.correo}>
        <View style={styles.actions}><Status value={u.estado}/>
          <Press compact danger={u.estado==='activo'} secondary={u.estado!=='activo'} disabled={busy}
            onPress={()=>run(()=>request(`/admin/users/${u._id}/status`,{token,method:'PATCH',body:{estado:u.estado==='activo'?'suspendido':'activo'}}),
            'Estado actualizado.',`¿${u.estado==='activo'?'Bloquear':'Reactivar'} a ${u.nombre}?`)}>
            {u.estado==='activo'?'Bloquear':'Reactivar'}
          </Press>
        </View>
      </Item>)}
      {!items.length&&<NoData>No hay cuentas para mostrar.</NoData>}
    </Box>;
    if(view==='solicitudes')return <Box>
      <Text style={styles.sectionTitle}>Solicitudes de publicación</Text>
      <Text style={styles.description}>Revisa la autorización y los derechos del audio antes de aprobarlo.</Text>
      {items.map(s=><Item key={s._id} icon="✉" title={s.cancionId?.nombre||'Canción'} description={s.cancionId?.artistaNombre||'Artista no especificado'}>
        <Press compact disabled={busy} onPress={()=>run(()=>request(`/admin/submissions/${s._id}/approve`,{token,method:'POST'}),
          'Canción aprobada y publicada.',`¿Aprobar la publicación de «${s.cancionId?.nombre||'esta canción'}»?`)}>
          Aprobar
        </Press>
      </Item>)}
      {!items.length&&<NoData>No hay solicitudes pendientes.</NoData>}
    </Box>;
    if(view==='empleados')return <>
      {user.rol==='superadmin'&&<Box>
        <Text style={styles.sectionTitle}>{editEmployee?'Editar empleado':'Registrar personal'}</Text>
        {editEmployee?<><Field label="Puesto" value={editEmployee.puesto} onChangeText={v=>setEditEmployee(e=>({...e,puesto:v}))}/>
          <Label>Permisos asignados</Label>
          <PermissionOptions selected={editEmployee.permisos||[]} onChange={v=>setEditEmployee(e=>({...e,permisos:v}))}/>
          <View style={styles.actions}><Press secondary compact onPress={()=>setEditEmployee(null)}>Cancelar</Press>
            <Press compact disabled={busy} onPress={saveEmployee}>Guardar empleado</Press></View>
        </>:<>
          <View style={[styles.columns,tablet&&{flexDirection:'row'}]}>
            <View style={styles.column}>
              <Field label="Nombre completo" value={staff.nombre} onChangeText={v=>setStaff(s=>({...s,nombre:v}))}/>
              <Field label="Correo electrónico" value={staff.correo} keyboardType="email-address" onChangeText={v=>setStaff(s=>({...s,correo:v}))}/>
            </View>
            <View style={styles.column}>
              <Field label="Contraseña nueva (mínimo 12 caracteres)" secureTextEntry value={staff.password} onChangeText={v=>setStaff(s=>({...s,password:v}))}/>
              <Field label="Puesto" value={staff.puesto} onChangeText={v=>setStaff(s=>({...s,puesto:v}))}/>
            </View>
          </View>
          <Label>Rol del nuevo integrante</Label>
          <View style={styles.actions}>
            {['empleado','administrador'].map(k=><Press key={k} compact secondary={staff.rol!==k} onPress={()=>setStaff(s=>({...s,rol:k}))}>{roleLabel[k]}</Press>)}
          </View>
          <Label>Permisos asignados</Label>
          <PermissionOptions selected={staff.permisos} onChange={v=>setStaff(s=>({...s,permisos:v}))}/>
          <Press disabled={busy} onPress={createEmployee} style={{marginTop:12}}>＋ Crear cuenta de personal</Press>
        </>}
      </Box>}
      <Box><Text style={styles.sectionTitle}>Equipo MusicAlg</Text>
        {items.map(e=><Item key={e._id} icon="▤" title={e.usuarioId?.nombre||'Empleado'} description={`${e.puesto} · ${e.usuarioId?.correo||''}`}>
          <View style={styles.actions}><Status value={e.estado}/>
            {user.rol==='superadmin'&&<>
              <Press compact secondary onPress={()=>setEditEmployee({...e,permisos:[...(e.permisos||[])]})}>Editar</Press>
              <Press compact danger={e.estado==='activo'} secondary={e.estado!=='activo'} disabled={busy}
                onPress={()=>run(()=>request(`/admin/employees/${e._id}`,{token,method:'PATCH',body:{estado:e.estado==='activo'?'suspendido':'activo'}}),
                  'Estado del empleado actualizado.',`¿${e.estado==='activo'?'Suspender':'Reactivar'} este empleado?`)}>
                {e.estado==='activo'?'Suspender':'Reactivar'}
              </Press>
            </>}
          </View>
        </Item>)}
        {!items.length&&<NoData>No hay empleados para mostrar.</NoData>}
      </Box>
    </>;
  }

  return <View style={[styles.root,{paddingTop:desktop?0:Math.max(insets.top,12)}]}>
    {desktop&&<View style={styles.sidebar}>
      <View style={styles.brand}><Icon name="wave" size={30} color={c.aqua} stroke={2.4}/>
        <Text style={styles.brandText}>Music<Text style={styles.highlight}>Alg</Text></Text>
      </View>
      <Text style={styles.sideCaption}>ADMINISTRACIÓN</Text>
      {nav.map(s=><TouchableOpacity key={s.id} accessibilityRole="button" accessibilityState={{selected:view===s.id}}
        onPress={()=>navigate(s.id)} style={[styles.sideLink,view===s.id&&styles.sideLinkActive]}>
        <Icon name={iconMap[s.icon]||'music'} size={19} color={view===s.id?c.aqua:'#A4ADB8'}/><Text style={[styles.sideText,view===s.id&&{color:c.aqua}]}>{s.label}</Text>
      </TouchableOpacity>)}
      <View style={styles.sideFooter}><Text style={styles.sideUser}>{user.nombre}</Text>
        <Text style={styles.muted}>{roleLabel[user.rol]}</Text>
        <Press secondary compact onPress={logout} style={{marginTop:14}}>Cerrar sesión</Press>
      </View>
    </View>}
    <View style={styles.main}>
      {!desktop&&<View style={styles.mobileBrand}>
        <Text style={styles.brandText}>♫ Music<Text style={styles.highlight}>Alg</Text></Text>
        <Text style={styles.badge}>{roleLabel[user.rol]}</Text>
      </View>}
      {!desktop&&<ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={styles.mobileNav} contentContainerStyle={styles.mobileNavContent}>
        {nav.map(s=><TouchableOpacity key={s.id} accessibilityRole="button"
          accessibilityState={{selected:view===s.id}} onPress={()=>navigate(s.id)}
          style={[styles.mobileTab,view===s.id&&styles.mobileTabActive]}>
          <Text style={[styles.mobileTabText,view===s.id&&{color:'#022D27'}]}>{s.label}</Text>
        </TouchableOpacity>)}
      </ScrollView>}
      <ScrollView contentContainerStyle={[styles.scrollContent,{paddingBottom:Math.max(insets.bottom+42,66)}]}
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={{flex:1,minWidth:0}}>
              <View style={styles.accent}/>
              <Text style={styles.heading}>{activeTitle}</Text>
              <Text style={styles.subtitle}>Tu comunidad, tus lanzamientos y todo lo que está sonando.</Text>
            </View>
            {view!=='cuenta'&&<Press secondary compact onPress={()=>setRefresh(n=>n+1)}>↻ Actualizar</Press>}
          </View>
          {!!error&&<View style={styles.error}><Text style={styles.errorText}>{error}</Text></View>}
          {!!notice&&<View style={styles.notice}><Text style={styles.noticeText}>{notice}</Text></View>}
          {['canciones','artistas','albumes','generos','usuarios','empleados','solicitudes'].includes(view)&&<TextInput
            placeholder="Buscar en esta sección…" placeholderTextColor={c.muted}
            accessibilityLabel="Buscar registros" value={filter} onChangeText={setFilter} style={styles.search}/>}
          {content()}
          <Text style={styles.footer}>MusicAlg · Panel de administración · Permisos verificados por el servidor</Text>
        </View>
      </ScrollView>
    </View>
  </View>;
}

const styles=StyleSheet.create({
  root:{flex:1,flexDirection:'row',backgroundColor:'#101214'},
  loadingFull:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:c.bg},
  sidebar:{width:245,backgroundColor:'#0A0C0E',borderRightColor:'#2B3037',borderRightWidth:1,paddingTop:35,paddingHorizontal:17,paddingBottom:23},
  brand:{flexDirection:'row',alignItems:'center',gap:8,marginBottom:36},
  brandIcon:{color:c.aqua,fontSize:34},brandText:{fontSize:25,fontWeight:'900',color:c.ink},
  sideCaption:{fontSize:12,color:c.muted,fontWeight:'800',letterSpacing:1.7,marginBottom:14,paddingLeft:10},
  sideLink:{paddingVertical:13,paddingHorizontal:14,borderRadius:13,flexDirection:'row',alignItems:'center',gap:14,marginBottom:7},
  sideLinkActive:{backgroundColor:'#223832',borderWidth:1,borderColor:'#44665A'},
  sideIcon:{fontSize:20,color:c.aqua,width:26},sideText:{color:c.muted,fontWeight:'800',fontSize:14},
  sideFooter:{marginTop:'auto',padding:13,backgroundColor:'#1D2529',borderRadius:15,borderWidth:1,borderColor:c.border},
  sideUser:{fontSize:14,fontWeight:'900',color:c.ink,marginBottom:5},
  main:{flex:1,minWidth:0},mobileBrand:{paddingHorizontal:16,paddingVertical:13,flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},
  badge:{color:c.aqua,fontSize:12,fontWeight:'800'},
  mobileNav:{flexGrow:0,maxHeight:63,borderBottomWidth:1,borderColor:c.border},
  mobileNavContent:{paddingHorizontal:14,alignItems:'center',gap:7,paddingBottom:8},
  mobileTab:{borderWidth:1,borderColor:c.border,backgroundColor:'#1B2025',borderRadius:11,paddingHorizontal:15,paddingVertical:12},
  mobileTabActive:{backgroundColor:c.aqua,borderColor:c.aqua},
  mobileTabText:{fontSize:14,fontWeight:'900',color:c.muted},
  scrollContent:{paddingHorizontal:17,paddingTop:24,flexGrow:1},
  content:{width:'100%',maxWidth:1200,alignSelf:'center',minWidth:0},
  header:{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',gap:12,marginBottom:24,flexWrap:'wrap'},
  accent:{backgroundColor:c.aqua,width:40,height:4,borderRadius:4,marginBottom:12},
  heading:{fontSize:36,fontWeight:'900',color:c.ink,letterSpacing:-.5},
  subtitle:{fontSize:14,color:c.muted,marginTop:7},
  card:{backgroundColor:'#191C20',borderWidth:1,borderColor:'#353C44',borderRadius:18,padding:18,marginBottom:16,minWidth:0},
  sectionTitle:{fontSize:19,fontWeight:'900',color:c.ink,marginBottom:11},
  description:{fontSize:14,color:c.muted,lineHeight:21,marginBottom:17},
  muted:{fontSize:14,color:c.muted,lineHeight:20},
  mutedCenter:{textAlign:'center',fontSize:14,color:c.muted,lineHeight:21},
  mutedTitle:{fontSize:15,fontWeight:'800',color:c.ink},
  highlight:{color:c.aqua,fontWeight:'900'},
  metrics:{flexDirection:'row',flexWrap:'wrap',gap:13,marginBottom:1},
  metric:{borderTopWidth:3,borderTopColor:c.aqua,minHeight:150,flexGrow:1,justifyContent:'space-between'},
  metricIcon:{color:c.aqua,fontSize:24},
  metricValue:{fontSize:40,color:c.ink,fontWeight:'900',letterSpacing:-1},
  metricLabel:{fontSize:14,color:c.muted,fontWeight:'700'},
  adminArtistImages:{flexDirection:'row',alignItems:'center',gap:8},
  editorListRow:{flexDirection:'row',alignItems:'center',gap:15,flexWrap:'wrap',paddingVertical:15,borderBottomWidth:1,borderColor:'#254C43'},
  editorForm:{borderWidth:1,borderColor:'#276F61',backgroundColor:'#20272B',padding:17,borderRadius:16,marginBottom:20},
  albumAdminGrid:{flexDirection:'row',flexWrap:'wrap',gap:13,marginTop:10},
  albumAdminCard:{flexDirection:'row',alignItems:'center',gap:13,borderWidth:1,borderColor:'#234C43',backgroundColor:'#1D2228',borderRadius:15,padding:12,flexGrow:1,flexBasis:'46%',minWidth:270},
  albumAdminMeta:{color:c.aqua,fontSize:12,fontWeight:'800',marginTop:6},
  referenceSummary:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:14,flexWrap:'wrap',marginTop:14},
  referenceText:{flex:1,minWidth:240},
  referencesInfo:{borderRadius:15,backgroundColor:'#22332E',padding:15,flexDirection:'row',alignItems:'center',gap:15,marginBottom:16},
  referencesCount:{fontSize:31,color:c.aqua,fontWeight:'900'},
  referenceActions:{marginBottom:15,gap:12,alignItems:'flex-start'},
  referenceDetails:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:10},
  columns:{gap:16},column:{flex:1,minWidth:0},
  barChart:{height:192,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-around',gap:8,marginVertical:8},
  barColumn:{flex:1,alignItems:'center',justifyContent:'flex-end',height:'100%'},
  barTrack:{width:'75%',maxWidth:42,height:164,justifyContent:'flex-end',backgroundColor:'#252C31',borderRadius:8,overflow:'hidden'},
  bar:{backgroundColor:c.aqua,width:'100%',borderRadius:8},
  barLabel:{color:c.muted,fontSize:12,marginTop:7},
  genreStat:{flexDirection:'row',justifyContent:'space-between',gap:14,alignItems:'center',paddingVertical:11,borderBottomWidth:1,borderColor:'#1D413A'},
  genreBreakdown:{fontSize:12,color:c.muted,marginTop:5},
  catalogSubheading:{fontSize:16,color:c.aqua,fontWeight:'900',marginBottom:10},
  item:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:12,paddingVertical:15,borderBottomWidth:1,borderBottomColor:'#1D413A'},
  itemIcon:{width:42,height:42,borderRadius:11,backgroundColor:'#243E37',alignItems:'center',justifyContent:'center'},
  itemIconText:{fontSize:21,color:c.aqua},
  itemBody:{flexGrow:1,flexShrink:1,flexBasis:180,minWidth:100},
  itemTitle:{fontSize:14,color:c.ink,fontWeight:'800'},
  itemDescription:{fontSize:14,color:c.muted,marginTop:4,lineHeight:19},
  actions:{flexDirection:'row',gap:8,alignItems:'center',flexWrap:'wrap',marginVertical:6},
  status:{borderRadius:30,borderColor:'#71564A',borderWidth:1,backgroundColor:'#362823',paddingHorizontal:9,paddingVertical:5},
  statusActive:{borderColor:'#2B947A',backgroundColor:'#104335'},
  statusText:{fontSize:12,fontWeight:'800',color:'#FFC4AE'},
  statusTextActive:{color:'#82F5D2'},
  button:{backgroundColor:c.aqua,paddingHorizontal:16,paddingVertical:12,borderRadius:12,alignItems:'center',justifyContent:'center',minHeight:43,overflow:'hidden'},
  buttonSecondary:{backgroundColor:'#102E2B',borderWidth:1,borderColor:'#318B77'},
  buttonDanger:{backgroundColor:'#3C242A',borderWidth:1,borderColor:'#A96672'},
  buttonCompact:{paddingVertical:9,paddingHorizontal:12,minHeight:37},
  buttonText:{fontSize:14,color:'#012B24',fontWeight:'900',textAlign:'center'},
  secondaryText:{color:c.aqua},dangerText:{color:'#FFAFBB'},
  disabled:{opacity:.55},
  field:{marginBottom:14},
  fieldLabel:{color:c.ink,fontSize:14,fontWeight:'800',marginBottom:7},
  input:{backgroundColor:'#111519',color:c.ink,borderWidth:1,borderColor:'#38434A',borderRadius:12,paddingVertical:13,paddingHorizontal:14,minHeight:48},
  permissions:{flexDirection:'row',flexWrap:'wrap',gap:8,marginVertical:12},
  permission:{borderWidth:1,borderColor:'#24534A',borderRadius:12,paddingHorizontal:12,paddingVertical:10,backgroundColor:'#0D2825'},
  permissionActive:{borderColor:c.aqua,backgroundColor:'#11473D'},
  permissionText:{color:c.muted,fontSize:14,fontWeight:'700'},
  noData:{alignItems:'center',padding:28,gap:11},
  noDataIcon:{fontSize:32,color:c.aqua},
  center:{alignItems:'center',padding:45,gap:15},
  error:{backgroundColor:'#41232A',borderWidth:1,borderColor:'#8F4355',padding:13,borderRadius:13,marginBottom:17},
  errorText:{color:'#FFD5DD',fontSize:14,lineHeight:21},
  notice:{backgroundColor:'#123D34',borderWidth:1,borderColor:'#2D947B',padding:13,borderRadius:13,marginBottom:17},
  noticeText:{color:'#B2FFE8',fontSize:14},
  search:{minHeight:49,backgroundColor:'#1B2025',color:c.ink,borderRadius:13,borderWidth:1,borderColor:c.border,paddingHorizontal:15,marginBottom:16},
  footer:{textAlign:'center',fontSize:12,color:'#789B94',paddingVertical:20}
});

