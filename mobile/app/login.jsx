import React,{useState} from 'react';
import {View,Text,TextInput,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {useRouter,Redirect,useLocalSearchParams} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useSession} from '../src/session';
import {startRouteForRole} from '../src/access';
import {MusicScreen} from '../src/ui';
import {GradientButton,Hoverable} from '../src/design';
import {Brand} from '../src/shell';
import Icon from '../src/icons';
import SoundArt from '../src/sound-art';
import {colors as c,gradients} from '../src/theme';

const web=Platform.OS==='web';
const features=[
  ['music','Encuentra tu sonido','Canciones publicadas por la comunidad, con reproductor siempre a la mano.'],
  ['upload','Publica tu música','Sube tus temas y te damos un código QR para compartirlos.'],
  ['shield','Contenido revisado','Cada publicación pasa por la revisión de un administrador.']
];
function Field({label,icon,secure,toggle,...props}){
  const [focus,setFocus]=useState(false);
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={[styles.inputWrap,focus&&styles.inputFocus]}>
      <Icon name={icon} size={18} color={focus?c.aqua:'#A4ADB8'}/>
      <TextInput placeholderTextColor="#648780" accessibilityLabel={label} style={[styles.input,web&&{outlineStyle:'none'}]}
        onFocus={()=>setFocus(true)} onBlur={()=>setFocus(false)} secureTextEntry={secure} {...props}/>
      {toggle}
    </View>
  </View>;
}
export default function Login(){
 const [registering,setRegistering]=useState(false),[nombre,setNombre]=useState(''),[correo,setCorreo]=useState(''),[password,setPassword]=useState(''),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const {signIn,register,token,user,ready}=useSession();const router=useRouter();
 const {next}=useLocalSearchParams();
 const {width}=useWindowDimensions();
 const wide=width>=900;
 // Solo se aceptan rutas internas como destino posterior al inicio de sesión (p. ej. el enlace de un QR).
 const target=role=>typeof next==='string'&&next.startsWith('/')&&!next.startsWith('//')&&role==='usuario'?next:startRouteForRole(role);
 async function submit(){
  if(busy)return;
  setError('');
  if(!correo.trim()||!password||registering&&!nombre.trim()){
    setError('Completa los campos para continuar.');
    return;
  }
  setBusy(true);
  try{
    const account=registering
      ? await register(nombre.trim(),correo.trim(),password)
      : await signIn(correo.trim(),password);
    router.replace(target(account?.rol));
  }catch(e){
    setError(e?.message||'No se pudo iniciar sesión. Inténtalo nuevamente.');
  }finally{setBusy(false);}
 }
 if(ready&&token&&user)return <Redirect href={target(user.rol)}/>;
 return <MusicScreen innerMaxWidth={1120} contentContainerStyle={{paddingTop:wide?32:36,paddingBottom:40,justifyContent:'center'}}>
  <View style={[styles.layout,wide&&styles.layoutWide]}>
    {wide&&<View style={styles.showcase}>
      <LinearGradient colors={['#2D2A3E','#1D3430','#161E23']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <Brand size={1.25}/>
      <Text style={styles.headline}>Todo empieza{'\n'}<Text style={{color:c.aqua}}>con un play.</Text></Text>
      <Text style={styles.lead}>Descubre, escucha y comparte canciones originales con un reproductor pensado para ti.</Text>
      <View style={{gap:16,marginTop:26}}>
        {features.map(([icon,title,text])=><View key={title} style={styles.feature}>
          <LinearGradient colors={['rgba(42,242,208,.22)','rgba(42,242,208,.05)']} style={styles.featureIcon}><Icon name={icon} size={20} color={c.aqua}/></LinearGradient>
          <View style={{flex:1}}><Text style={styles.featureTitle}>{title}</Text><Text style={styles.featureText}>{text}</Text></View>
        </View>)}
      </View>
<View style={{alignSelf:'center',marginTop:34,marginBottom:12}}><SoundArt size={190}/></View>
    </View>}
    <View style={[styles.formWrap,wide&&{width:440}]}>
      {!wide&&<View style={{alignItems:'center',marginBottom:26}}><Brand size={1.3}/><Text style={styles.subtitle}>Tu música, tu espacio</Text></View>}
      <View style={styles.card}>
        <LinearGradient pointerEvents="none" colors={['rgba(42,242,208,.14)','rgba(42,242,208,0)']} style={[StyleSheet.absoluteFill,{height:180}]}/>
        <Text style={styles.caption}>{registering?'COMIENZA TU HISTORIA':'TU MÚSICA TE ESPERA'}</Text>
        <Text style={styles.heading}>{registering?'Crea tu cuenta':'Bienvenido de nuevo'}</Text>
        <Text style={styles.copy}>{registering?'Regístrate para escuchar, guardar tus favoritos y publicar tu música.':'Inicia sesión para continuar donde lo dejaste.'}</Text>
        {registering&&<Field label="Nombre completo" icon="user" placeholder="Tu nombre" value={nombre} onChangeText={setNombre} autoComplete="name"/>}
        <Field label="Correo electrónico" icon="mail" placeholder="correo@ejemplo.com" value={correo} onChangeText={setCorreo} keyboardType="email-address" autoCapitalize="none" autoComplete="email"/>
        <Field label="Contraseña" icon="lock" placeholder="Tu contraseña" value={password} onChangeText={setPassword} secure={!show} onSubmitEditing={submit}
          toggle={<Hoverable onPress={()=>setShow(v=>!v)} accessibilityLabel={show?'Ocultar contraseña':'Mostrar contraseña'}><Icon name={show?'eyeoff':'eye'} size={18} color="#A4ADB8"/></Hoverable>}/>
        <GradientButton disabled={busy} onPress={submit} style={{marginTop:8}}>{busy?'Conectando…':registering?'Crear cuenta':'Iniciar sesión'}</GradientButton>
        {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Hoverable onPress={()=>{setError('');setRegistering(!registering);}} hoverStyle={{opacity:.75}} style={{marginTop:18}}>
          <Text style={styles.link}>{registering?'¿Ya tienes una cuenta? Inicia sesión':'¿No tienes cuenta? Regístrate'}</Text></Hoverable>
      </View>
      <Text style={styles.footer}>MusicAlg · Música compartida con autorización</Text>
    </View>
  </View>
 </MusicScreen>;
}
const styles=StyleSheet.create({
  layout:{gap:20,alignItems:'center'},
  layoutWide:{flexDirection:'row',alignItems:'stretch',gap:34,minHeight:640},
  showcase:{flex:1,minWidth:0,padding:40,borderRadius:30,borderWidth:1,borderColor:'rgba(42,242,208,.2)',overflow:'hidden',backgroundColor:'rgba(8,22,26,.6)',justifyContent:'center'},
  headline:{color:c.ink,fontSize:48,lineHeight:53,fontWeight:'900',letterSpacing:-2,marginTop:26},
  lead:{color:'#CBD1DA',fontSize:16,lineHeight:25,marginTop:16,maxWidth:480},
  feature:{flexDirection:'row',alignItems:'center',gap:14},
  featureIcon:{width:46,height:46,borderRadius:14,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(42,242,208,.25)'},
  featureTitle:{color:c.ink,fontWeight:'900',fontSize:14.5},featureText:{color:'#BFC7D2',fontSize:14,lineHeight:19,marginTop:3},
  nowCard:{flexDirection:'row',alignItems:'center',gap:14,marginTop:34,alignSelf:'flex-start',paddingVertical:14,paddingHorizontal:18,borderRadius:18,backgroundColor:'rgba(255,255,255,.05)',borderWidth:1,borderColor:'rgba(42,242,208,.2)'},
  nowTitle:{color:c.ink,fontWeight:'900',fontSize:14},nowText:{color:'#A8AFBA',fontSize:12,marginTop:3},
  formWrap:{width:'100%',maxWidth:470,justifyContent:'center'},
  subtitle:{color:'#A8AFBA',fontSize:14,marginTop:10},
  card:{padding:28,borderRadius:28,backgroundColor:'rgba(24,28,33,.97)',borderWidth:1,borderColor:'rgba(42,242,208,.25)',overflow:'hidden',
    ...(web?{boxShadow:'0 28px 70px rgba(0,0,0,.55)'}:{elevation:8})},
  caption:{color:c.aqua,fontWeight:'900',fontSize:12,letterSpacing:2.2},
  heading:{color:c.ink,fontWeight:'900',fontSize:30,letterSpacing:-.8,marginTop:10},
  copy:{color:'#A8AFBA',fontSize:16,lineHeight:20,marginTop:8,marginBottom:20},
  field:{marginBottom:14},label:{color:'#D5DAE2',fontWeight:'800',fontSize:14,marginBottom:8},
  inputWrap:{flexDirection:'row',alignItems:'center',gap:12,minHeight:52,paddingHorizontal:16,borderRadius:16,backgroundColor:'#101214',borderWidth:1,borderColor:'#353C44'},
  inputFocus:{borderColor:c.aqua,...(web?{boxShadow:'0 0 0 3px rgba(42,242,208,.16)'}:{})},
  input:{flex:1,color:c.ink,fontSize:16,minHeight:50},
  error:{color:'#FFD0D8',borderWidth:1,borderColor:'rgba(255,129,148,.4)',backgroundColor:'rgba(133,25,44,.19)',borderRadius:12,paddingVertical:12,paddingHorizontal:14,marginTop:14,fontSize:14,lineHeight:19},
  link:{color:c.aqua,fontWeight:'800',textAlign:'center',fontSize:14},
  footer:{color:'#A4ADB8',textAlign:'center',fontSize:12,marginTop:20}
});

