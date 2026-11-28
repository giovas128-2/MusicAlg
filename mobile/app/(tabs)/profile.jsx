import React from 'react';
import {View,Text,StyleSheet,useWindowDimensions} from 'react-native';
import {router} from 'expo-router';
import {useSession} from '../../src/session';
import {MusicScreen,Panel,Heading,ActionButton} from '../../src/ui';
import {colors as c} from '../../src/theme';
export default function Profile(){
 const {width}=useWindowDimensions();const wide=width>=960;
 const {user,signOut}=useSession();async function logout(){await signOut();router.replace('/login');}
 return <MusicScreen><Heading subtitle="Administra tu cuenta y tus creaciones.">Mi perfil</Heading>
  <View style={[styles.sections,wide&&styles.sectionsWide]}><View style={styles.profileColumn}><Panel style={{alignItems:'center',paddingVertical:28}}><View style={styles.avatar}><Text style={styles.initial}>{user?.nombre?.[0]?.toUpperCase()||'M'}</Text></View><Text style={styles.name}>{user?.nombre||'Usuario'}</Text><Text style={styles.muted}>{user?.correo}</Text><View style={styles.role}><Text style={styles.roleText}>Cuenta: {user?.rol}</Text></View></Panel></View>
  <View style={styles.actionsColumn}>{user?.rol==='usuario'&&<Panel><Text style={styles.heading}>♫  Crear música</Text><Text style={styles.description}>Sube tus archivos de audio, edita los datos de tus canciones y consulta su estado de revisión.</Text><ActionButton onPress={()=>router.push('/my-music')}>Abrir mis canciones  →</ActionButton><Text style={styles.hint}>Tus canciones no pueden eliminarse desde tu cuenta.</Text></Panel>}
  <Panel><Text style={styles.heading}>♢  Mi cuenta</Text><Text style={styles.description}>Mantén tus credenciales privadas y no compartas tu contraseña.</Text><ActionButton secondary onPress={logout}>↪  Cerrar sesión</ActionButton></Panel></View></View>
 </MusicScreen>;
}
const styles=StyleSheet.create({sections:{gap:18},sectionsWide:{flexDirection:'row',alignItems:'flex-start'},profileColumn:{flex:1,minWidth:0},actionsColumn:{flex:1.2,minWidth:0},avatar:{width:80,height:80,borderRadius:40,backgroundColor:'#155D54',borderWidth:1,borderColor:c.aqua,alignItems:'center',justifyContent:'center'},initial:{fontSize:34,fontWeight:'900',color:c.aqua},name:{fontSize:23,fontWeight:'900',color:c.ink,marginTop:16},muted:{fontSize:13,color:c.muted,marginTop:8},role:{borderColor:c.border,borderWidth:1,borderRadius:20,paddingVertical:7,paddingHorizontal:14,marginTop:13},roleText:{color:c.aqua,fontSize:12,fontWeight:'800'},heading:{color:c.ink,fontSize:20,fontWeight:'900',marginBottom:10},description:{color:c.muted,fontSize:13,lineHeight:21,marginBottom:18},hint:{color:c.muted,fontSize:12,marginTop:13,textAlign:'center'}});
