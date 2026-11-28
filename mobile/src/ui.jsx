import React from 'react';
import {View,Text,TouchableOpacity,Image,ScrollView,StyleSheet,useWindowDimensions,Platform} from 'react-native';
import {useRouter} from 'expo-router';
import {colors as c} from './theme';
import {useMusicPlayer} from './player';

const rose=require('../assets/rose.jpg');

// Shared responsive surface for Android, tablets and Expo Web.
// The image is decorative and never intercepts touch events.
export function MusicScreen({children,contentContainerStyle,scroll=true,innerMaxWidth=1120}){
  const {width}=useWindowDimensions();
  const pad=width<430?16:width<760?24:width<1024?30:40;
  const container=[styles.content,{paddingHorizontal:pad},contentContainerStyle];
  const inner=[styles.contentInner,{maxWidth:innerMaxWidth}];
  return <View style={styles.root}>
    <Image pointerEvents="none" source={rose} resizeMode="cover" style={styles.rose}/>
    <View pointerEvents="none" style={styles.tint}/>
    {scroll
      ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={container}>
          <View style={inner}>{children}</View>
        </ScrollView>
      : <View style={[styles.fixedContent,{paddingHorizontal:pad},contentContainerStyle]}><View style={[inner,{flex:1}]}>{children}</View></View>}
  </View>;
}

export function Panel({children,style}){return <View style={[styles.panel,style]}>{children}</View>;}
export function Heading({children,subtitle}){
  return <View style={styles.headingBlock}>
    <View style={styles.accent}/>
    <Text style={styles.heading}>{children}</Text>
    {subtitle?<Text style={styles.subtitle}>{subtitle}</Text>:null}
  </View>;
}
export function Empty({children,icon='♫'}){
  return <View style={styles.empty}>
    <Text style={styles.emptyIcon}>{icon}</Text>
    <Text style={styles.emptyText}>{children}</Text>
  </View>;
}
export function ActionButton({children,onPress,secondary=false,disabled=false,style}){
  return <TouchableOpacity accessibilityRole="button" activeOpacity={.78} disabled={disabled} onPress={onPress}
    style={[styles.button,secondary&&styles.buttonSecondary,disabled&&{opacity:.5},style]}>
    <Text style={[styles.buttonText,secondary&&styles.buttonTextSecondary]}>{children}</Text>
  </TouchableOpacity>;
}
export function Tag({children,active,onPress}){
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:!!active}}
    onPress={onPress} activeOpacity={.7} style={[styles.chip,active&&styles.chipSelected]}>
    <Text style={[styles.chipText,active&&styles.chipTextSelected]}>{children}</Text>
  </TouchableOpacity>;
}
export function SongRow({song,onPress}){
  const {playSong}=useMusicPlayer();
  const router=useRouter();
  async function play(){try{await playSong(song);router.push('/player');}catch(error){onPress?.(error.message);}}
  return <TouchableOpacity accessibilityRole="button"
    accessibilityLabel={`Reproducir ${song.nombre}`} onPress={play} activeOpacity={.76} style={styles.song}>
    {song.portadaUrl
      ? <Image source={{uri:song.portadaUrl}} style={styles.art}/>
      : <View style={[styles.art,styles.placeholder]}><Text style={styles.note}>♫</Text></View>}
    <View style={{flex:1,minWidth:0}}>
      <Text style={styles.songTitle} numberOfLines={1}>{song.nombre}</Text>
      <Text style={styles.songSub} numberOfLines={1}>{song.artistaNombre} · {song.generoId?.nombre||'Música'}</Text>
    </View>
    <View style={styles.playSmall}><Text style={styles.playIcon}>▶</Text></View>
  </TouchableOpacity>;
}

const styles=StyleSheet.create({
  root:{flex:1,backgroundColor:'#050C0F',overflow:'hidden'},
  rose:{position:'absolute',top:0,left:0,right:0,width:'100%',height:420,opacity:.17},
  tint:{position:'absolute',top:0,left:0,right:0,height:420,backgroundColor:'rgba(1,13,15,.42)'},
  content:{paddingTop:28,paddingBottom:190,flexGrow:1},
  fixedContent:{flex:1,paddingTop:30,paddingBottom:25},
  contentInner:{width:'100%',alignSelf:'center',minWidth:0},
  panel:{
    backgroundColor:'rgba(9,25,28,.97)',borderWidth:1,borderColor:c.border,
    borderRadius:22,padding:20,marginBottom:17,
    ...Platform.select({web:{boxShadow:'0 12px 32px rgba(0,0,0,.15)'},default:{elevation:2}})
  },
  headingBlock:{marginBottom:24},
  accent:{width:38,height:4,backgroundColor:c.aqua,borderRadius:4,marginBottom:12},
  heading:{fontSize:29,fontWeight:'900',color:c.ink,letterSpacing:-.6},
  subtitle:{color:c.muted,fontSize:14,marginTop:8,lineHeight:22},
  empty:{padding:28,alignItems:'center',justifyContent:'center',borderRadius:18,backgroundColor:c.surface,borderWidth:1,borderColor:c.border,minHeight:142},
  emptyIcon:{fontSize:34,color:c.aqua,marginBottom:10},
  emptyText:{color:c.muted,textAlign:'center',fontSize:14,lineHeight:22},
  button:{paddingHorizontal:20,paddingVertical:15,alignItems:'center',justifyContent:'center',backgroundColor:c.aqua,borderRadius:14,minHeight:52},
  buttonSecondary:{backgroundColor:c.surface,borderWidth:1,borderColor:c.aqua},
  buttonText:{color:'#012C27',fontWeight:'900',fontSize:15,textAlign:'center'},
  buttonTextSecondary:{color:c.aqua},
  chip:{paddingHorizontal:17,paddingVertical:11,backgroundColor:c.surface,borderWidth:1,borderColor:c.border,borderRadius:28,marginRight:8,marginBottom:5,minHeight:43,justifyContent:'center'},
  chipSelected:{backgroundColor:c.aqua,borderColor:c.aqua},
  chipText:{color:c.ink,fontWeight:'700',fontSize:13},
  chipTextSelected:{color:'#052623'},
  song:{flexDirection:'row',alignItems:'center',backgroundColor:'rgba(11,38,41,.95)',borderWidth:1,borderColor:c.border,borderRadius:17,padding:12,marginBottom:11,gap:13,minHeight:77},
  art:{width:53,height:53,borderRadius:11},placeholder:{backgroundColor:'#14504A',alignItems:'center',justifyContent:'center'},
  note:{fontSize:25,color:c.aqua},
  songTitle:{color:c.ink,fontSize:15,fontWeight:'800'},
  songSub:{color:c.muted,fontSize:12,marginTop:5},
  playSmall:{backgroundColor:c.aqua,borderRadius:40,width:35,height:35,alignItems:'center',justifyContent:'center'},
  playIcon:{color:'#012A26',fontWeight:'900'}
});
