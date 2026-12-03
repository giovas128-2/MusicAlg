import React from 'react';
import {View,StyleSheet} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {colors as c} from './theme';
import Icon from './icons';

// Original, resolution-independent record artwork for empty/editorial surfaces.
export default function SoundArt({size=240}){
  return <View pointerEvents="none" accessible={false} style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
    <LinearGradient colors={['#AA8BFA','#475B92','#163A36']} start={{x:0,y:0}} end={{x:1,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:size*.13,transform:[{rotate:'-9deg'}]}]}/>
    <View style={{width:size*.9,height:size*.9,borderRadius:size,backgroundColor:'#151719',borderWidth:1,borderColor:'#51575A',alignItems:'center',justifyContent:'center',transform:[{translateX:size*.12}]}}>
      {[.81,.68,.55].map(scale=><View key={scale} style={{position:'absolute',width:size*scale,height:size*scale,borderRadius:size,borderWidth:1,borderColor:'#363A3E'}}/>)}
      <LinearGradient colors={[c.aqua,'#1C8B75']} style={{width:size*.35,height:size*.35,borderRadius:size,alignItems:'center',justifyContent:'center'}}><Icon name="wave" size={size*.16} color="#0C2822"/></LinearGradient>
    </View>
  </View>;
}
