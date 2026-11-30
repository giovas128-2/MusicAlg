import React from 'react';
import {View,Text,Image,ScrollView,StyleSheet,useWindowDimensions,Platform} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {colors as c,gradients} from './theme';
import {useShell} from './shell-context';
import {Hoverable} from './design';
import Icon from './icons';

const rose=require('../assets/rose.jpg');

// Superficie responsiva compartida por Android, tablets y Expo Web.
// El fondo (luz aqua + rosa) es decorativo y nunca intercepta toques.
export function MusicScreen({children,contentContainerStyle,scroll=true,innerMaxWidth=1120}){
  const {width}=useWindowDimensions();
  const {desktop}=useShell();
  const insets=useSafeAreaInsets();
  const pad=width<430?16:width<760?24:width<1024?30:40;
  const top=Platform.OS==='web'?28:Math.max(28,insets.top+14);
  const container=[styles.content,{paddingHorizontal:pad,paddingTop:top,paddingBottom:desktop?44:190},contentContainerStyle];
  const inner=[styles.contentInner,{maxWidth:innerMaxWidth}];
  return <View style={styles.root}>
    <Image pointerEvents="none" source={rose} resizeMode="cover" style={styles.rose}/>
    <LinearGradient pointerEvents="none" colors={['rgba(42,242,208,.22)','rgba(42,242,208,0)']} start={{x:0,y:0}} end={{x:0,y:1}} style={styles.glow}/>
    <LinearGradient pointerEvents="none" colors={['rgba(14,140,160,.18)','rgba(14,140,160,0)']} start={{x:1,y:0}} end={{x:0,y:0}} style={styles.glow}/>
    <LinearGradient pointerEvents="none" colors={['rgba(5,12,15,.1)','rgba(5,12,15,.9)','#050C0F']} locations={[0,.72,1]} style={styles.glow}/>
    {scroll
      ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={container}>
          <View style={inner}>{children}</View>
        </ScrollView>
      : <View style={[styles.fixedContent,{paddingHorizontal:pad,paddingTop:top},contentContainerStyle]}><View style={[inner,{flex:1}]}>{children}</View></View>}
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
export function Empty({children,icon='music'}){
  return <View style={styles.empty}>
    <Icon name={icon==='♫'?'music':icon} size={34} color={c.aqua}/>
    <Text style={styles.emptyText}>{children}</Text>
  </View>;
}
export function ActionButton({children,onPress,secondary=false,disabled=false,style}){
  if(secondary)return <Hoverable onPress={onPress} disabled={disabled} hoverStyle={{backgroundColor:'rgba(42,242,208,.12)'}}
    style={[styles.buttonSecondary,disabled&&{opacity:.5},style]}>
    <Text style={styles.buttonTextSecondary}>{children}</Text>
  </Hoverable>;
  return <Hoverable onPress={onPress} disabled={disabled} hoverStyle={{transform:[{scale:1.02}]}} style={[disabled&&{opacity:.5},style]}>
    <LinearGradient colors={gradients.aqua} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.button}>
      <Text style={styles.buttonText}>{children}</Text>
    </LinearGradient>
  </Hoverable>;
}
export function Tag({children,active,onPress}){
  return <Hoverable accessibilityState={{selected:!!active}} onPress={onPress}
    style={[styles.chip,active&&styles.chipSelected]}>
    <Text style={[styles.chipText,active&&styles.chipTextSelected]}>{children}</Text>
  </Hoverable>;
}

const styles=StyleSheet.create({
  root:{flex:1,backgroundColor:'#050C0F',overflow:'hidden'},
  rose:{position:'absolute',top:0,left:0,right:0,width:'100%',height:460,opacity:.2},
  glow:{position:'absolute',top:0,left:0,right:0,height:460},
  content:{flexGrow:1},
  fixedContent:{flex:1,paddingBottom:25},
  contentInner:{width:'100%',alignSelf:'center',minWidth:0},
  panel:{
    backgroundColor:'rgba(9,22,26,.9)',borderWidth:1,borderColor:'rgba(42,242,208,.16)',
    borderRadius:24,padding:22,marginBottom:17,
    ...Platform.select({web:{boxShadow:'0 18px 50px rgba(0,0,0,.45)'},default:{elevation:4}})
  },
  headingBlock:{marginBottom:24},
  accent:{width:38,height:4,backgroundColor:c.aqua,borderRadius:4,marginBottom:12},
  heading:{fontSize:29,fontWeight:'900',color:c.ink,letterSpacing:-.6},
  subtitle:{color:c.muted,fontSize:14,marginTop:8,lineHeight:22},
  empty:{padding:28,alignItems:'center',justifyContent:'center',borderRadius:18,backgroundColor:c.surface,borderWidth:1,borderColor:c.border,minHeight:142,gap:10},
  emptyText:{color:c.muted,textAlign:'center',fontSize:14,lineHeight:22},
  button:{paddingHorizontal:22,paddingVertical:15,alignItems:'center',justifyContent:'center',borderRadius:28,minHeight:54},
  buttonSecondary:{paddingHorizontal:22,paddingVertical:15,alignItems:'center',justifyContent:'center',borderRadius:28,minHeight:54,borderWidth:1,borderColor:c.aqua},
  buttonText:{color:'#012C27',fontWeight:'900',fontSize:15,textAlign:'center'},
  buttonTextSecondary:{color:c.aqua,fontWeight:'900',fontSize:15,textAlign:'center'},
  chip:{paddingHorizontal:17,paddingVertical:11,backgroundColor:'#101F24',borderWidth:1,borderColor:'#22464A',borderRadius:28,marginRight:8,marginBottom:5,minHeight:43,justifyContent:'center'},
  chipSelected:{backgroundColor:c.aqua,borderColor:c.aqua},
  chipText:{color:c.ink,fontWeight:'700',fontSize:13},
  chipTextSelected:{color:'#052623'}
});
