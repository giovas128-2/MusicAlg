import React from 'react';
import {View,Text,StyleSheet,Platform} from 'react-native';
import {router,Redirect} from 'expo-router';
import {useSession} from '../src/session';
import {useSettings} from '../src/settings';
import {MusicScreen} from '../src/ui';
import {PageTitle,Hoverable,OutlineButton,Badge,ink} from '../src/design';
import Icon from '../src/icons';
import {colors as c} from '../src/theme';

const web=Platform.OS==='web';
function Switch({value,onChange,label}){
  return <Hoverable accessibilityRole="switch" accessibilityState={{checked:value}} accessibilityLabel={label} onPress={()=>onChange(!value)}
    hoverStyle={{opacity:.9}} style={[styles.switch,value&&styles.switchOn]}>
    <View style={[styles.knob,value&&styles.knobOn]}/>
  </Hoverable>;
}
function Row({icon,title,text,right,onPress,last}){
  const body=<>
    <View style={styles.rowIcon}><Icon name={icon} size={19} color={c.aqua}/></View>
    <View style={{flex:1,minWidth:0}}><Text style={styles.rowTitle}>{title}</Text>{!!text&&<Text style={styles.rowText}>{text}</Text>}</View>
    {right}
  </>;
  return onPress
    ?<Hoverable onPress={onPress} hoverStyle={{backgroundColor:'rgba(42,242,208,.07)'}} style={[styles.row,last&&styles.rowLast]}>{body}</Hoverable>
    :<View style={[styles.row,last&&styles.rowLast]}>{body}</View>;
}
function Group({title,children}){
  return <View style={{marginBottom:30}}><Text style={styles.groupTitle}>{title}</Text><View style={styles.group}>{children}</View></View>;
}
const roleLabel={usuario:'Oyente'};
// Configuración inspirada en la de Spotify. Los interruptores guardan tu preferencia en este dispositivo
// y se aplican de inmediato; lo que aún no existe se marca como «Próximamente».
export default function Settings(){
  const {user,token,ready,signOut}=useSession();
  const {settings,setSetting,reset}=useSettings();
  if(ready&&!token)return <Redirect href="/login"/>;
  async function logout(){await signOut();router.replace('/login');}
  return <MusicScreen innerMaxWidth={820}>
    <PageTitle eyebrow="PREFERENCIAS" title="Configuración" subtitle="Ajusta cómo se reproduce, qué ves y qué se guarda de tu actividad."/>

    <Group title="Cuenta">
      <Row icon="user" title={user?.nombre||'Usuario'} text={user?.correo} right={<Badge>{roleLabel[user?.rol]||user?.rol||'Oyente'}</Badge>}/>
      <Row icon="upload" title="Mis canciones" text="Publica tu música y consulta su estado." onPress={()=>router.push('/my-music')} right={<Icon name="right" size={19} color="#6FB0A5"/>} last/>
    </Group>

    <Group title="Reproducción">
      <Row icon="refresh" title="Reproducción automática" text="Cuando termina tu cola, MusicAlg continúa con otra canción del catálogo."
        right={<Switch label="Reproducción automática" value={settings.autoplay} onChange={v=>setSetting('autoplay',v)}/>}/>
      <Row icon="volume" title="Calidad de audio" text="Se ajusta automáticamente a tu conexión." right={<Badge tone="muted">Próximamente</Badge>} last/>
    </Group>

    <Group title="Contenido">
      <Row icon="shield" title="Ocultar contenido explícito" text="Las canciones marcadas como explícitas no aparecerán ni se reproducirán."
        right={<Switch label="Ocultar contenido explícito" value={settings.hideExplicit} onChange={v=>setSetting('hideExplicit',v)}/>}/>
      <Row icon="list" title="Filas compactas" text="Muestra más canciones en pantalla con listas más densas."
        right={<Switch label="Filas compactas" value={settings.compactRows} onChange={v=>setSetting('compactRows',v)}/>} last/>
    </Group>

    <Group title="Privacidad">
      <Row icon="eyeoff" title="Sesión privada" text="Lo que escuches no se guardará en «Escuchadas recientemente»."
        right={<Switch label="Sesión privada" value={settings.privateSession} onChange={v=>setSetting('privateSession',v)}/>} last/>
    </Group>

    <Group title="Notificaciones y descargas">
      <Row icon="bell" title="Notificaciones" text="Revisa los avisos sobre tus canciones y su aprobación." onPress={()=>router.push('/notifications')} right={<Icon name="right" size={19} color="#6FB0A5"/>}/>
      <Row icon="download" title="Descargas sin conexión" text="Guarda música para escucharla sin internet." right={<Badge tone="muted">Próximamente</Badge>} last/>
    </Group>

    <Group title="General">
      <Row icon="globe" title="Idioma" text="Español" right={<Badge tone="muted">Predeterminado</Badge>}/>
      <Row icon="info" title="Acerca de MusicAlg" text="Tu música, tu espacio. Música compartida con autorización." last/>
    </Group>

    <View style={styles.actions}>
      <OutlineButton icon="refresh" onPress={reset}>Restablecer preferencias</OutlineButton>
      <Hoverable onPress={logout} hoverStyle={{backgroundColor:'rgba(255,129,148,.16)'}} style={styles.signOut} accessibilityLabel="Cerrar sesión">
        <Icon name="logout" size={18} color="#FFBCC7"/><Text style={styles.signOutText}>Cerrar sesión</Text>
      </Hoverable>
    </View>
  </MusicScreen>;
}
const styles=StyleSheet.create({
  groupTitle:{color:c.ink,fontSize:19,fontWeight:'900',marginBottom:12,letterSpacing:-.3},
  group:{borderRadius:20,backgroundColor:'rgba(14,28,33,.72)',borderWidth:1,borderColor:'rgba(42,242,208,.14)',overflow:'hidden'},
  row:{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:16,paddingHorizontal:16,borderBottomWidth:1,borderBottomColor:'rgba(42,242,208,.09)'},
  rowLast:{borderBottomWidth:0},
  rowIcon:{width:40,height:40,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(42,242,208,.1)',borderWidth:1,borderColor:'rgba(42,242,208,.2)'},
  rowTitle:{color:c.ink,fontWeight:'900',fontSize:14.5},rowText:{color:ink.muted,fontSize:12.5,lineHeight:19,marginTop:4},
  switch:{width:52,height:30,borderRadius:15,backgroundColor:'rgba(255,255,255,.14)',padding:3,justifyContent:'center'},
  switchOn:{backgroundColor:c.aqua},
  knob:{width:24,height:24,borderRadius:12,backgroundColor:'#fff',...(web?{transitionProperty:'transform',transitionDuration:'160ms'}:{})},
  knobOn:{transform:[{translateX:22}],backgroundColor:'#00302A'},
  actions:{flexDirection:'row',gap:12,flexWrap:'wrap',marginTop:4},
  signOut:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,borderWidth:1,borderColor:'rgba(255,129,148,.4)',borderRadius:26,minHeight:50,paddingHorizontal:24,backgroundColor:'rgba(255,129,148,.07)'},
  signOutText:{color:'#FFBCC7',fontWeight:'900',fontSize:14}
});
