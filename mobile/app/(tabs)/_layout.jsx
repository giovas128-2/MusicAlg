import React from 'react';
import {Tabs,router} from 'expo-router';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useMusicPlayer} from '../../src/player';
import {colors as c} from '../../src/theme';

function MiniPlayer({bottom}){
  const {song,status,toggle}=useMusicPlayer();
  if(!song)return null;
  return <View style={[styles.mini,{bottom}]}>
    <TouchableOpacity style={styles.details} onPress={()=>router.push('/player')}>
      <View style={styles.art}><Text style={styles.music}>♫</Text></View>
      <View style={{flex:1}}>
        <Text numberOfLines={1} style={styles.title}>{song.nombre}</Text>
        <Text numberOfLines={1} style={styles.sub}>{song.artistaNombre}</Text>
      </View>
    </TouchableOpacity>
    <TouchableOpacity accessibilityLabel={status?.playing?'Pausar':'Reproducir'} style={styles.pause} onPress={toggle}>
      <Text style={{fontSize:19,fontWeight:'900',color:'#002B24'}}>{status?.playing?'Ⅱ':'▶'}</Text>
    </TouchableOpacity>
  </View>;
}

export default function TabLayout(){
  const insets=useSafeAreaInsets();
  const tabBarHeight=58+insets.bottom;
  return <View style={{flex:1,backgroundColor:c.bg}}>
    <Tabs screenOptions={{
      tabBarActiveTintColor:c.aqua,
      tabBarInactiveTintColor:c.muted,
      tabBarStyle:{
        height:tabBarHeight,
        paddingTop:6,
        paddingBottom:Math.max(insets.bottom,8),
        backgroundColor:'#081C1E',
        borderTopColor:c.border
      },
      headerShown:false,
      tabBarLabelStyle:{fontWeight:'700',fontSize:11}
    }}>
      <Tabs.Screen name="index" options={{title:'Inicio',tabBarIcon:({color})=><Text style={{fontSize:22,color}}>⌂</Text>}}/>
      <Tabs.Screen name="search" options={{title:'Buscar',tabBarIcon:({color})=><Text style={{fontSize:22,color}}>⌕</Text>}}/>
      <Tabs.Screen name="library" options={{title:'Biblioteca',tabBarIcon:({color})=><Text style={{fontSize:20,color}}>♫</Text>}}/>
      <Tabs.Screen name="profile" options={{title:'Perfil',tabBarIcon:({color})=><Text style={{fontSize:20,color}}>♙</Text>}}/>
    </Tabs>
    <MiniPlayer bottom={tabBarHeight+6}/>
  </View>;
}

const styles=StyleSheet.create({
  mini:{position:'absolute',left:12,right:12,backgroundColor:'#0C3936',borderWidth:1,borderColor:c.aqua,borderRadius:16,padding:9,flexDirection:'row',alignItems:'center',gap:11},
  details:{flex:1,flexDirection:'row',alignItems:'center',gap:10},
  art:{height:42,width:42,backgroundColor:'#18554D',borderRadius:10,alignItems:'center',justifyContent:'center'},
  music:{fontSize:24,color:c.aqua},
  title:{fontSize:13,fontWeight:'800',color:c.ink},
  sub:{fontSize:11,color:c.muted,marginTop:3},
  pause:{height:35,width:35,alignItems:'center',justifyContent:'center',borderRadius:30,backgroundColor:c.aqua}
});
