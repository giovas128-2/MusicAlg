import React from 'react';
import {View,Text,TouchableOpacity,Image,ImageBackground,ScrollView,StyleSheet} from 'react-native';
import {useRouter} from 'expo-router';
import {colors as c} from './theme';
import {useMusicPlayer} from './player';
const rose=require('../assets/rose.jpg');
export function MusicScreen({children,contentContainerStyle,scroll=true}){
 return <View style={styles.root}>
  <ImageBackground source={rose} resizeMode="cover" style={styles.rose} imageStyle={{opacity:.24}}><View style={styles.tint}/></ImageBackground>
  {scroll?<ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content,contentContainerStyle]}>{children}</ScrollView>:<View style={[{flex:1},contentContainerStyle]}>{children}</View>}
 </View>;
}
export function Panel({children,style}){return <View style={[styles.panel,style]}>{children}</View>}
export function Heading({children,subtitle}){return <View style={styles.headingBlock}><View style={styles.accent}/><Text style={styles.heading}>{children}</Text>{subtitle?<Text style={styles.subtitle}>{subtitle}</Text>:null}</View>}
export function Empty({children,icon='♫'}){return <View style={styles.empty}><Text style={styles.emptyIcon}>{icon}</Text><Text style={styles.emptyText}>{children}</Text></View>}
export function ActionButton({children,onPress,secondary=false,disabled=false,style}){return <TouchableOpacity accessibilityRole="button" activeOpacity={.78} disabled={disabled} onPress={onPress} style={[styles.button,secondary&&styles.buttonSecondary,disabled&&{opacity:.5},style]}><Text style={[styles.buttonText,secondary&&styles.buttonTextSecondary]}>{children}</Text></TouchableOpacity>}
export function Tag({children,active,onPress}){return <TouchableOpacity accessibilityRole="button" onPress={onPress} activeOpacity={.7} style={[styles.chip,active&&styles.chipSelected]}><Text style={[styles.chipText,active&&styles.chipTextSelected]}>{children}</Text></TouchableOpacity>}
export function SongRow({song,onPress}){
 const {playSong}=useMusicPlayer();const router=useRouter();
 async function play(){try{await playSong(song);router.push('/player');}catch(error){onPress?.(error.message);}}
 return <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Reproducir ${song.nombre}`} onPress={play} activeOpacity={.76} style={styles.song}>
  {song.portadaUrl?<Image source={{uri:song.portadaUrl}} style={styles.art}/>:<View style={[styles.art,styles.placeholder]}><Text style={styles.note}>♫</Text></View>}
  <View style={{flex:1}}><Text style={styles.songTitle} numberOfLines={1}>{song.nombre}</Text><Text style={styles.songSub} numberOfLines={1}>{song.artistaNombre} · {song.generoId?.nombre||'Música'}</Text></View>
  <View style={styles.playSmall}><Text style={{color:'#012A26',fontWeight:'900'}}>▶</Text></View>
 </TouchableOpacity>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:c.bg},rose:{position:'absolute',top:0,left:0,right:0,height:390},tint:{flex:1,backgroundColor:'rgba(1,16,18,.25)'},
 content:{paddingHorizontal:20,paddingTop:55,paddingBottom:110,flexGrow:1},
 panel:{backgroundColor:'rgba(11,38,41,.93)',borderWidth:1,borderColor:c.border,borderRadius:20,padding:18,marginBottom:16},
 headingBlock:{marginBottom:21},accent:{width:36,height:3,backgroundColor:c.aqua,borderRadius:4,marginBottom:11},heading:{fontSize:27,fontWeight:'900',color:c.ink,letterSpacing:-.5},subtitle:{color:c.muted,fontSize:14,marginTop:7,lineHeight:21},
 empty:{padding:27,alignItems:'center',justifyContent:'center',borderRadius:18,backgroundColor:c.surface,borderWidth:1,borderColor:c.border,minHeight:135},emptyIcon:{fontSize:34,color:c.aqua,marginBottom:10},emptyText:{color:c.muted,textAlign:'center',fontSize:13,lineHeight:20},
 button:{padding:16,alignItems:'center',justifyContent:'center',backgroundColor:c.aqua,borderRadius:14,minHeight:51},buttonSecondary:{backgroundColor:c.surface,borderWidth:1,borderColor:c.aqua},buttonText:{color:'#012C27',fontWeight:'900',fontSize:15},buttonTextSecondary:{color:c.aqua},
 chip:{paddingHorizontal:16,paddingVertical:10,backgroundColor:c.surface,borderWidth:1,borderColor:c.border,borderRadius:28,marginRight:8,marginBottom:5},chipSelected:{backgroundColor:c.aqua,borderColor:c.aqua},chipText:{color:c.ink,fontWeight:'700',fontSize:12},chipTextSelected:{color:'#052623'},
 song:{flexDirection:'row',alignItems:'center',backgroundColor:'rgba(11,38,41,.94)',borderWidth:1,borderColor:c.border,borderRadius:16,padding:11,marginBottom:10,gap:12},art:{width:53,height:53,borderRadius:11},placeholder:{backgroundColor:'#14504A',alignItems:'center',justifyContent:'center'},note:{fontSize:25,color:c.aqua},songTitle:{color:c.ink,fontSize:15,fontWeight:'800'},songSub:{color:c.muted,fontSize:12,marginTop:4},playSmall:{backgroundColor:c.aqua,borderRadius:40,width:33,height:33,alignItems:'center',justifyContent:'center'}
});
