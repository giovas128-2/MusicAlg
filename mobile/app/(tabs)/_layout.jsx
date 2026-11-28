import React from 'react';
import {Tabs,router,usePathname,Redirect} from 'expo-router';
import {View,Text,TouchableOpacity,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useMusicPlayer} from '../../src/player';
import {useSession} from '../../src/session';
import {isStaffRole} from '../../src/access';
import {Cover,ink} from '../../src/design';
import {colors as c} from '../../src/theme';

const navigation=[
 {href:'/(tabs)',label:'Inicio',icon:'⌂',match:'/'},
 {href:'/(tabs)/search',label:'Explorar',icon:'⌕',match:'/search'},
 {href:'/(tabs)/library',label:'Mi biblioteca',icon:'▥',match:'/library'},
 {href:'/favorites',label:'Favoritos',icon:'♡',match:'/favorites'},
 {href:'/my-music',label:'Mis canciones',icon:'♫',match:'/my-music'},
 {href:'/(tabs)/profile',label:'Mi perfil',icon:'♙',match:'/profile'}
];
function DesktopSidebar(){
 const path=usePathname(),{user}=useSession();
 return <View style={styles.sidebar}>
   <View style={styles.brand}><Text style={styles.brandIcon}>♫</Text>
     <Text style={styles.brandName}>Music<Text style={{color:c.aqua}}>Alg</Text></Text>
   </View>
   <Text style={styles.caption}>MENÚ PRINCIPAL</Text>
   <View style={styles.nav}>
     {navigation.map(item=>{
       const selected=path===item.match||(item.match==='/'&&path==='/(tabs)');
       return <TouchableOpacity accessibilityRole="button" accessibilityState={{selected}} key={item.href}
         onPress={()=>router.navigate(item.href)} style={[styles.item,selected&&styles.itemSelected]}>
         <Text style={[styles.itemIcon,selected&&{color:c.aqua}]}>{item.icon}</Text>
         <Text style={[styles.itemLabel,selected&&{color:c.ink}]}>{item.label}</Text>
       </TouchableOpacity>;
     })}
   </View>
   <View style={styles.divider}/>
   <Text style={styles.caption}>DESCUBRE</Text>
   <TouchableOpacity onPress={()=>router.push('/(tabs)/search')} style={styles.suggest}>
     <Text style={{color:c.aqua,fontSize:21}}>✦</Text><Text style={styles.suggestText}>Géneros y artistas</Text>
   </TouchableOpacity>
   <TouchableOpacity onPress={()=>router.push('/notifications')} style={styles.suggest}>
     <Text style={{color:c.aqua,fontSize:21}}>♧</Text><Text style={styles.suggestText}>Notificaciones</Text>
   </TouchableOpacity>
   <View style={styles.sidebarBottom}>
     <Text style={styles.sidebarNote}>TU ESTUDIO</Text>
     <Text style={styles.sidebarTitle}>Comparte tu música</Text>
     <Text style={styles.sidebarText}>Publica tus canciones originales en MusicAlg.</Text>
     <TouchableOpacity onPress={()=>router.push('/my-music')} style={styles.create}>
       <Text style={styles.createText}>＋  Crear canción</Text>
     </TouchableOpacity>
   </View>
   <View style={styles.identity}><View style={styles.userAvatar}><Text style={styles.initial}>{user?.nombre?.charAt(0)?.toUpperCase()||'M'}</Text></View>
     <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={styles.userName}>{user?.nombre||'Usuario'}</Text>
       <Text style={styles.userRole}>Oyente MusicAlg</Text></View>
   </View>
 </View>;
}
function MiniPlayer({desktop,bottom}){
 const {song,status,toggle,previous,next}=useMusicPlayer();
 if(!song)return null;
 return <View style={[styles.mini,{left:desktop?257:12,right:desktop?25:12,bottom}]}>
   <TouchableOpacity style={styles.songTouch} accessibilityRole="button" onPress={()=>router.push('/player')}>
     <Cover uri={song.portadaUrl} size={47}/>
     <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={styles.songName}>{song.nombre}</Text>
       <Text numberOfLines={1} style={styles.songArtist}>{song.artistaNombre}</Text></View>
   </TouchableOpacity>
   {desktop&&<TouchableOpacity onPress={()=>previous().catch(()=>{})} style={styles.skip} accessibilityLabel="Canción anterior">
      <Text style={styles.skipLabel}>Ⅰ◀</Text></TouchableOpacity>}
   <TouchableOpacity style={styles.play} onPress={toggle} accessibilityLabel={status?.playing?'Pausar':'Reproducir'}>
     <Text style={styles.playText}>{status?.playing?'Ⅱ':'▶'}</Text>
   </TouchableOpacity>
   {desktop&&<TouchableOpacity onPress={()=>next().catch(()=>{})} style={styles.skip} accessibilityLabel="Siguiente canción">
      <Text style={styles.skipLabel}>▶Ⅰ</Text></TouchableOpacity>}
 </View>;
}
export default function TabLayout(){
 const {width}=useWindowDimensions();
 const insets=useSafeAreaInsets();
 const {token,user,ready}=useSession();
 const desktop=Platform.OS==='web'&&width>=1000;
 const tabHeight=62+insets.bottom;
 if(!ready)return <View style={[styles.root,{alignItems:'center',justifyContent:'center'}]}><Text style={{color:c.muted}}>Cargando MusicAlg…</Text></View>;
 if(!token||!user)return <Redirect href="/login"/>;
 if(isStaffRole(user.rol))return <Redirect href="/admin"/>;
 if(user.rol!=='usuario')return <Redirect href="/login"/>;
 return <View style={[styles.root,desktop&&{flexDirection:'row'}]}>
   {desktop&&<DesktopSidebar/>}
   <Tabs screenOptions={{
     headerShown:false,tabBarActiveTintColor:c.aqua,tabBarInactiveTintColor:'#8BAFA9',
     tabBarLabelStyle:{fontWeight:'800',fontSize:11},
     tabBarStyle:desktop?{display:'none'}:{
       height:tabHeight,backgroundColor:'#071518',borderTopWidth:1,borderTopColor:'#214840',
       paddingTop:7,paddingBottom:Math.max(9,insets.bottom)
     }
   }}>
     <Tabs.Screen name="index" options={{title:'Inicio',tabBarIcon:({color})=><Text style={{fontSize:24,color}}>⌂</Text>}}/>
     <Tabs.Screen name="search" options={{title:'Buscar',tabBarIcon:({color})=><Text style={{fontSize:24,color}}>⌕</Text>}}/>
     <Tabs.Screen name="library" options={{title:'Biblioteca',tabBarIcon:({color})=><Text style={{fontSize:22,color}}>▥</Text>}}/>
     <Tabs.Screen name="profile" options={{title:'Perfil',tabBarIcon:({color})=><Text style={{fontSize:21,color}}>♙</Text>}}/>
   </Tabs>
   <MiniPlayer desktop={desktop} bottom={desktop?20:tabHeight+7}/>
 </View>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:ink.bg},
 sidebar:{width:234,backgroundColor:'#081418',borderRightWidth:1,borderRightColor:'#1D3839',paddingTop:32,paddingHorizontal:16,paddingBottom:21},
 brand:{flexDirection:'row',alignItems:'center',gap:7,marginBottom:36},
 brandIcon:{fontSize:34,color:c.aqua},brandName:{fontWeight:'900',fontSize:23,color:c.ink,letterSpacing:-.5},
 caption:{fontSize:10,letterSpacing:2,color:'#81AFA4',fontWeight:'900',marginBottom:13,paddingLeft:9},
 nav:{gap:4},item:{paddingHorizontal:13,paddingVertical:13,minHeight:49,flexDirection:'row',alignItems:'center',gap:14,borderRadius:12},
 itemSelected:{backgroundColor:'#124C41',borderWidth:1,borderColor:'#277969'},
 itemIcon:{color:'#A4B5B3',fontSize:22,width:27,textAlign:'center'},
 itemLabel:{color:'#B6CBC6',fontSize:13,fontWeight:'800'},
 divider:{height:1,backgroundColor:'#1C383B',marginVertical:23},
 suggest:{flexDirection:'row',alignItems:'center',gap:13,paddingHorizontal:12,paddingVertical:12},
 suggestText:{color:'#B6CBC6',fontWeight:'750',fontSize:12},
 sidebarBottom:{marginTop:'auto',padding:17,backgroundColor:'#0D2927',borderWidth:1,borderColor:'#2B6459',borderRadius:17},
 sidebarNote:{color:c.aqua,fontWeight:'900',letterSpacing:1.3,fontSize:10},
 sidebarTitle:{color:c.ink,fontWeight:'900',fontSize:15,marginTop:8},
 sidebarText:{color:'#A7BDB8',fontSize:12,lineHeight:18,marginTop:7},
 create:{backgroundColor:c.aqua,borderRadius:12,alignItems:'center',padding:12,marginTop:17},
 createText:{color:'#002C25',fontWeight:'900',fontSize:12},
 identity:{flexDirection:'row',alignItems:'center',gap:11,marginTop:19,paddingHorizontal:4},
 userAvatar:{width:37,height:37,borderRadius:20,alignItems:'center',justifyContent:'center',backgroundColor:'#1B584E'},
 initial:{color:c.aqua,fontWeight:'900',fontSize:18},
 userName:{fontSize:12,fontWeight:'900',color:c.ink},userRole:{color:'#97B2AB',fontSize:10,marginTop:3},
 mini:{position:'absolute',padding:8,borderRadius:17,borderWidth:1,borderColor:'#2F9A81',backgroundColor:'#102B29',minHeight:63,flexDirection:'row',alignItems:'center',gap:10,
   ...Platform.select({web:{boxShadow:'0 10px 30px rgba(0,0,0,.46)'},default:{elevation:7}})},
 songTouch:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:10},
 songName:{fontSize:13,fontWeight:'900',color:c.ink},songArtist:{fontSize:11,color:'#A7C1B8',marginTop:3},
 play:{width:44,height:44,borderRadius:23,alignItems:'center',justifyContent:'center',backgroundColor:c.aqua},
 playText:{fontSize:19,fontWeight:'900',color:'#002A24'},
 skip:{padding:9},skipLabel:{color:c.ink,fontSize:16,fontWeight:'900'}
});
