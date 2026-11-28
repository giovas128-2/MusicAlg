import React from 'react';
import {Tabs,router,usePathname,Redirect} from 'expo-router';
import {View,Text,TouchableOpacity,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useMusicPlayer} from '../../src/player';
import {useSession} from '../../src/session';
import {isStaffRole} from '../../src/access';
import {colors as c} from '../../src/theme';

const nav=[
  {href:'/(tabs)',label:'Inicio',icon:'⌂',key:'index'},
  {href:'/(tabs)/search',label:'Buscar',icon:'⌕',key:'search'},
  {href:'/(tabs)/library',label:'Biblioteca',icon:'♫',key:'library'},
  {href:'/(tabs)/profile',label:'Perfil',icon:'♙',key:'profile'}
];

function DesktopSidebar(){
  const path=usePathname();
  const {user}=useSession();
  return <View style={styles.sidebar}>
    <View style={styles.brandRow}><Text style={styles.brandIcon}>♫</Text><Text style={styles.brand}>Music<Text style={styles.brandHighlight}>Alg</Text></Text></View>
    <Text style={styles.sideCaption}>TU ESPACIO MUSICAL</Text>
    {nav.map(n=>{
      const active=n.key==='index'?path==='/'||path==='/(tabs)':path.includes(n.key);
      return <TouchableOpacity key={n.key} accessibilityRole="button" accessibilityState={{selected:active}}
        onPress={()=>router.navigate(n.href)} style={[styles.sideItem,active&&styles.sideItemActive]}>
        <Text style={[styles.sideIcon,active&&styles.sideTextActive]}>{n.icon}</Text>
        <Text style={[styles.sideLabel,active&&styles.sideTextActive]}>{n.label}</Text>
      </TouchableOpacity>;
    })}
    <View style={styles.sideBottom}>
      <Text style={styles.sideBottomTitle}>MusicAlg Studio</Text>
      <Text style={styles.sideBottomInfo}>Comparte tu música con el mundo.</Text>
      <TouchableOpacity style={styles.studioButton} accessibilityRole="button" onPress={()=>router.push('/my-music')}>
        <Text style={styles.studioText}>Mis canciones  ↗</Text>
      </TouchableOpacity>
      <Text style={styles.sideUser} numberOfLines={1}>{user?.nombre||'MusicAlg'}</Text>
    </View>
  </View>;
}

function MiniPlayer({bottom,desktop}){
  const {song,status,toggle}=useMusicPlayer();
  if(!song)return null;
  return <View style={[styles.mini,{bottom,left:desktop?265:12,right:desktop?28:12}]}>
    <TouchableOpacity style={styles.details} onPress={()=>router.push('/player')} accessibilityRole="button">
      <View style={styles.art}><Text style={styles.music}>♫</Text></View>
      <View style={{flex:1,minWidth:0}}>
        <Text numberOfLines={1} style={styles.title}>{song.nombre}</Text>
        <Text numberOfLines={1} style={styles.sub}>{song.artistaNombre}</Text>
      </View>
    </TouchableOpacity>
    <TouchableOpacity accessibilityLabel={status?.playing?'Pausar':'Reproducir'} accessibilityRole="button"
      style={styles.pause} onPress={toggle}>
      <Text style={styles.pauseText}>{status?.playing?'Ⅱ':'▶'}</Text>
    </TouchableOpacity>
  </View>;
}

export default function TabLayout(){
  const {width}=useWindowDimensions();
  const {token,user,ready}=useSession();
  const insets=useSafeAreaInsets();
  const desktop=Platform.OS==='web'&&width>=1000;
  const tabHeight=62+insets.bottom;
  if(!ready)return <View style={[styles.root,{justifyContent:'center',alignItems:'center'}]}><Text style={{color:c.muted}}>Cargando sesión…</Text></View>;
  if(!token||!user)return <Redirect href="/login"/>;
  if(isStaffRole(user.rol))return <Redirect href="/admin"/>;
  if(user.rol!=='usuario')return <Redirect href="/login"/>;
  return <View style={[styles.root,desktop&&styles.desktopRoot]}>
    {desktop&&<DesktopSidebar/>}
    <Tabs screenOptions={{
      tabBarActiveTintColor:c.aqua,
      tabBarInactiveTintColor:c.muted,
      headerShown:false,
      tabBarLabelStyle:{fontWeight:'800',fontSize:11},
      tabBarStyle:desktop?{display:'none'}:{
        height:tabHeight,
        paddingTop:7,
        paddingBottom:Math.max(10,insets.bottom),
        backgroundColor:'#071B1D',
        borderTopWidth:1,
        borderTopColor:c.border
      }
    }}>
      <Tabs.Screen name="index" options={{title:'Inicio',tabBarIcon:({color})=><Text style={{fontSize:23,color}}>⌂</Text>}}/>
      <Tabs.Screen name="search" options={{title:'Buscar',tabBarIcon:({color})=><Text style={{fontSize:22,color}}>⌕</Text>}}/>
      <Tabs.Screen name="library" options={{title:'Biblioteca',tabBarIcon:({color})=><Text style={{fontSize:20,color}}>♫</Text>}}/>
      <Tabs.Screen name="profile" options={{title:'Perfil',tabBarIcon:({color})=><Text style={{fontSize:20,color}}>♙</Text>}}/>
    </Tabs>
    <MiniPlayer desktop={desktop} bottom={desktop?20:tabHeight+9}/>
  </View>;
}

const styles=StyleSheet.create({
  root:{flex:1,backgroundColor:c.bg},
  desktopRoot:{flexDirection:'row'},
  sidebar:{width:238,paddingHorizontal:17,paddingTop:32,paddingBottom:22,borderRightWidth:1,borderRightColor:c.border,backgroundColor:'#071416'},
  brandRow:{flexDirection:'row',alignItems:'center',gap:9,marginBottom:38},
  brandIcon:{fontSize:32,fontWeight:'900',color:c.aqua},
  brand:{fontSize:25,fontWeight:'900',color:c.ink,letterSpacing:-.8},
  brandHighlight:{color:c.aqua},
  sideCaption:{fontSize:10,letterSpacing:2,fontWeight:'900',color:c.muted,marginBottom:16,paddingLeft:13},
  sideItem:{minHeight:52,flexDirection:'row',alignItems:'center',gap:14,borderRadius:13,paddingHorizontal:15,marginBottom:8,borderWidth:1,borderColor:'transparent'},
  sideItemActive:{backgroundColor:'#115048',borderColor:'#1EBF9F'},
  sideIcon:{fontSize:22,color:c.muted,width:24,textAlign:'center'},
  sideLabel:{fontSize:14,fontWeight:'700',color:c.muted},
  sideTextActive:{color:c.aqua},
  sideBottom:{marginTop:'auto',backgroundColor:'#0D2B29',borderColor:c.border,borderWidth:1,borderRadius:17,padding:15},
  sideBottomTitle:{fontSize:15,fontWeight:'900',color:c.ink},
  sideBottomInfo:{fontSize:12,color:c.muted,lineHeight:19,marginTop:8},
  studioButton:{backgroundColor:c.aqua,borderRadius:10,padding:11,marginTop:15,alignItems:'center'},
  studioText:{color:'#012B25',fontWeight:'900',fontSize:12},
  sideUser:{color:c.muted,marginTop:17,fontSize:12},
  mini:{position:'absolute',backgroundColor:'#0C3936',borderWidth:1,borderColor:c.aqua,borderRadius:16,padding:10,flexDirection:'row',alignItems:'center',gap:12,...Platform.select({web:{boxShadow:'0 10px 30px rgba(0,0,0,.4)'},default:{elevation:7}})},
  details:{flex:1,flexDirection:'row',alignItems:'center',gap:10},
  art:{height:43,width:43,backgroundColor:'#18554D',borderRadius:10,alignItems:'center',justifyContent:'center'},
  music:{fontSize:24,color:c.aqua},title:{fontSize:14,fontWeight:'900',color:c.ink},
  sub:{fontSize:12,color:c.muted,marginTop:3},
  pause:{height:40,width:40,alignItems:'center',justifyContent:'center',borderRadius:30,backgroundColor:c.aqua},
  pauseText:{fontSize:20,fontWeight:'900',color:'#002B24'}
});
