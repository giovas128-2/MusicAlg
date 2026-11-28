import React,{useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,StyleSheet} from 'react-native';
import {useRouter,Redirect} from 'expo-router';
import {useSession} from '../src/session';
import {MusicScreen,Panel,ActionButton} from '../src/ui';
import {colors as c} from '../src/theme';
export default function Login(){
 const [registering,setRegistering]=useState(false),[nombre,setNombre]=useState(''),[correo,setCorreo]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const {signIn,register,token,user,ready}=useSession();const router=useRouter();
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
    const staff=['empleado','administrador','superadmin'].includes(account?.rol);
    router.replace(staff?'/admin':'/(tabs)');
  }catch(e){
    setError(e?.message||'No se pudo iniciar sesión. Inténtalo nuevamente.');
  }finally{setBusy(false);}
 }
 if(ready&&token&&user)return <Redirect href={['empleado','administrador','superadmin'].includes(user.rol)?'/admin':'/(tabs)'}/>;
 return <MusicScreen innerMaxWidth={500} contentContainerStyle={{justifyContent:'center',paddingTop:45,paddingBottom:55}}>
  <View style={styles.brandWrap}><View style={styles.emblem}><Text style={styles.note}>♫</Text></View><Text style={styles.brand}>Music<Text style={{color:c.aqua}}>Alg</Text></Text><Text style={styles.subtitle}>Tu música, tu espacio.</Text></View>
  <Panel style={{padding:23}}><Text style={styles.caption}>{registering?'COMIENZA TU HISTORIA':'TU MÚSICA TE ESPERA'}</Text><Text style={styles.heading}>{registering?'Crea tu cuenta':'Bienvenido de nuevo'}</Text><Text style={styles.description}>{registering?'Escucha, comparte y crea tus canciones.':'Inicia sesión para seguir descubriendo música.'}</Text>
   {registering&&<View style={styles.field}><Text style={styles.label}>Nombre completo</Text><TextInput placeholder="Tu nombre" placeholderTextColor={c.muted} style={styles.input} value={nombre} onChangeText={setNombre} autoComplete="name"/></View>}
   <View style={styles.field}><Text style={styles.label}>Correo electrónico</Text><TextInput placeholder="correo@ejemplo.com" placeholderTextColor={c.muted} style={styles.input} value={correo} onChangeText={setCorreo} keyboardType="email-address" autoCapitalize="none" autoComplete="email"/></View>
   <View style={styles.field}><Text style={styles.label}>Contraseña</Text><TextInput placeholder="Tu contraseña" placeholderTextColor={c.muted} style={styles.input} value={password} onChangeText={setPassword} secureTextEntry autoComplete={registering?'new-password':'current-password'}/></View>
   <ActionButton disabled={busy} onPress={submit}>{busy?'Conectando…':registering?'Crear cuenta →' :'Iniciar sesión →'}</ActionButton>
   {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
   <TouchableOpacity onPress={()=>{setError('');setRegistering(!registering);}}><Text style={styles.link}>{registering?'¿Ya tienes una cuenta? Inicia sesión':'¿No tienes cuenta? Regístrate'}</Text></TouchableOpacity>
  </Panel><Text style={styles.footer}>MusicAlg · Música compartida con autorización</Text>
 </MusicScreen>;
}
const styles=StyleSheet.create({error:{color:'#FFD0D8',borderWidth:1,borderColor:'rgba(255,129,148,.4)',backgroundColor:'rgba(133,25,44,.19)',borderRadius:12,paddingVertical:12,paddingHorizontal:14,marginTop:12,fontSize:13,lineHeight:20},brandWrap:{alignItems:'center',marginBottom:26},emblem:{width:78,height:78,borderRadius:23,backgroundColor:'#134E48',borderWidth:1,borderColor:c.aqua,alignItems:'center',justifyContent:'center'},note:{fontSize:48,color:c.aqua},brand:{fontSize:36,fontWeight:'900',color:c.ink,marginTop:12},subtitle:{color:c.muted,marginTop:6},caption:{color:c.aqua,letterSpacing:1.5,fontSize:11,fontWeight:'900'},heading:{fontSize:24,fontWeight:'900',color:c.ink,marginTop:8},description:{color:c.muted,marginTop:9,marginBottom:15,lineHeight:20,fontSize:13},field:{marginBottom:15},label:{color:c.ink,fontWeight:'700',fontSize:13,marginBottom:7},input:{backgroundColor:c.bg,color:c.ink,borderWidth:1,borderColor:c.border,padding:14,borderRadius:12},link:{color:c.aqua,textAlign:'center',fontWeight:'750',marginTop:18,marginBottom:4},footer:{color:c.muted,textAlign:'center',fontSize:11,marginBottom:20}});
