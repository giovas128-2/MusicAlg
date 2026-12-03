import React from 'react';
import {Tabs,Redirect} from 'expo-router';
import {View,Text,Platform,StyleSheet,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useSession} from '../../src/session';
import {isStaffRole} from '../../src/access';
import Icon from '../../src/icons';
import {colors as c} from '../../src/theme';

// La barra lateral, el buscador y el reproductor viven en el marco global (src/shell.jsx).
// Aquí solo se define la barra de pestañas del móvil.
export default function TabLayout(){
  const {width}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const {token,user,ready}=useSession();
  const desktop=Platform.OS==='web'&&width>=1000;
  const tabHeight=68+insets.bottom;
  if(!ready)return <View style={styles.loading}><Text style={{color:c.muted}}>Cargando MusicAlg…</Text></View>;
  if(!token||!user)return <Redirect href="/login"/>;
  if(isStaffRole(user.rol))return <Redirect href="/admin"/>;
  if(user.rol!=='usuario')return <Redirect href="/login"/>;
  const icon=name=>({color,focused})=><View style={[styles.iconWrap,focused&&styles.iconOn]}><Icon name={name} size={22} color={color} stroke={focused?2.4:2}/></View>;
  return <Tabs screenOptions={{
    headerShown:false,tabBarActiveTintColor:c.aqua,tabBarInactiveTintColor:'#A4ADB8',
    tabBarLabelStyle:{fontWeight:'800',fontSize:12},
    tabBarStyle:desktop?{display:'none'}:{height:tabHeight,backgroundColor:'#0A0C0E',borderTopWidth:1,borderTopColor:'rgba(42,242,208,.22)',paddingTop:8,paddingBottom:Math.max(10,insets.bottom)}
  }}>
    <Tabs.Screen name="index" options={{title:'Inicio',tabBarIcon:icon('home')}}/>
    <Tabs.Screen name="search" options={{title:'Buscar',tabBarIcon:icon('search')}}/>
    <Tabs.Screen name="library" options={{title:'Biblioteca',tabBarIcon:icon('library')}}/>
    <Tabs.Screen name="profile" options={{title:'Perfil',tabBarIcon:icon('user')}}/>
  </Tabs>;
}
const styles=StyleSheet.create({
  loading:{flex:1,backgroundColor:'#101214',alignItems:'center',justifyContent:'center'},
  iconWrap:{width:46,height:28,borderRadius:14,alignItems:'center',justifyContent:'center'},
  iconOn:{backgroundColor:'rgba(42,242,208,.14)'}
});

