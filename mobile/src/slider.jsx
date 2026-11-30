import React,{useRef,useState} from 'react';
import {View,PanResponder,StyleSheet,Platform} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {colors as c,gradients} from './theme';

// Control deslizante (progreso y volumen). Funciona con clic/arrastre en web y con el dedo en el móvil.
export default function Slider({value=0,max=1,onSlide,onChange,disabled=false,height=5,style,label}){
  const [width,setWidth]=useState(1);
  const [drag,setDrag]=useState(null);
  const [hover,setHover]=useState(false);
  const geometry=useRef({width:1,start:0});
  geometry.current.width=width;
  const ratio=Math.max(0,Math.min(1,drag??(max>0?value/max:0)));
  const pan=useRef(PanResponder.create({
    onStartShouldSetPanResponder:()=>!disabled,
    onMoveShouldSetPanResponder:()=>!disabled,
    onPanResponderTerminationRequest:()=>false,
    onPanResponderGrant:e=>{
      const x=Math.max(0,Math.min(1,e.nativeEvent.locationX/geometry.current.width));
      geometry.current.start=x;setDrag(x);onSlide?.(x);
    },
    onPanResponderMove:(_e,g)=>{
      const x=Math.max(0,Math.min(1,geometry.current.start+g.dx/geometry.current.width));
      setDrag(x);onSlide?.(x);
    },
    onPanResponderRelease:(_e,g)=>{
      const x=Math.max(0,Math.min(1,geometry.current.start+g.dx/geometry.current.width));
      setDrag(null);onChange?.(x);
    },
    onPanResponderTerminate:()=>setDrag(null)
  })).current;
  const active=hover||drag!==null;
  return <View accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{min:0,max:100,now:Math.round(ratio*100)}}
    onLayout={e=>setWidth(e.nativeEvent.layout.width||1)}
    {...(Platform.OS==='web'?{onMouseEnter:()=>setHover(true),onMouseLeave:()=>setHover(false)}:{})}
    {...pan.panHandlers}
    style={[{height:22,justifyContent:'center',opacity:disabled?.45:1},style]}>
    <View style={{height,borderRadius:height,backgroundColor:'rgba(255,255,255,.14)',overflow:'visible'}}>
      <LinearGradient colors={gradients.aqua} start={{x:0,y:0}} end={{x:1,y:0}} style={{height,borderRadius:height,width:`${ratio*100}%`}}/>
      <View pointerEvents="none" style={{position:'absolute',left:`${ratio*100}%`,top:'50%',marginLeft:-6.5,marginTop:-6.5,width:13,height:13,borderRadius:7,backgroundColor:'#fff',
        opacity:active?1:(Platform.OS==='web'?0:1),borderWidth:2,borderColor:c.aqua}}/>
    </View>
  </View>;
}
