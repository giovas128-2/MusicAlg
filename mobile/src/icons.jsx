import React from 'react';
import Svg,{Path,Circle,Rect,Polygon} from 'react-native-svg';
import {colors as c} from './theme';

// Iconos vectoriales (rejilla 24x24, trazo redondeado). Sustituyen a los símbolos de texto,
// que se ven distintos en cada sistema operativo.
const S='stroke';
const icons={
  play:{fill:true,els:[['p','M8 5v14l11-7z']]},
  pause:{fill:true,els:[['p','M6 5h4v14H6zM14 5h4v14h-4z']]},
  next:{fill:true,els:[['p','M6 5v14l9-7zM17 5h2v14h-2z']]},
  prev:{fill:true,els:[['p','M18 5v14l-9-7zM5 5h2v14H5z']]},
  shuffle:{els:[['p','M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5']]},
  repeat:{els:[['p','M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3']]},
  heart:{els:[['p','M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z']]},
  plus:{els:[['p','M12 5v14M5 12h14']]},
  search:{els:[['c',11,11,8],['p','M21 21l-4.35-4.35']]},
  home:{els:[['p','M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10']]},
  library:{els:[['p','M4 4v16M9 4v16M14 6l5 14']]},
  bell:{els:[['p','M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0']]},
  user:{els:[['p','M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'],['c',12,7,4]]},
  sliders:{els:[['p','M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6']]},
  volume:{els:[['g','11 5 6 9 2 9 2 15 6 15 11 19 11 5'],['p','M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07']]},
  mute:{els:[['g','11 5 6 9 2 9 2 15 6 15 11 19 11 5'],['p','M23 9l-6 6M17 9l6 6']]},
  music:{els:[['p','M9 18V5l12-2v13'],['c',6,18,3],['c',18,16,3]]},
  compass:{els:[['c',12,12,10],['g','16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76']]},
  check:{els:[['p','M20 6L9 17l-5-5']]},
  right:{els:[['p','M9 18l6-6-6-6']]},
  left:{els:[['p','M15 18l-6-6 6-6']]},
  down:{els:[['p','M6 9l6 6 6-6']]},
  more:{fill:true,els:[['c',5,12,1.8],['c',12,12,1.8],['c',19,12,1.8]]},
  logout:{els:[['p','M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9']]},
  edit:{els:[['p','M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z']]},
  trash:{els:[['p','M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2']]},
  qr:{els:[['p','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v1M14 20h3M20 18v3']]},
  clock:{els:[['c',12,12,10],['p','M12 6v6l4 2']]},
  download:{els:[['p','M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3']]},
  upload:{els:[['p','M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12']]},
  close:{els:[['p','M18 6L6 18M6 6l12 12']]},
  queue:{els:[['p','M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01']]},
  expand:{els:[['p','M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7']]},
  lock:{els:[['r',3,11,18,11,2],['p','M7 11V7a5 5 0 0 1 10 0v4']]},
  eyeoff:{els:[['p','M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22']]},
  eye:{els:[['p','M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z'],['c',12,12,3]]},
  mail:{els:[['p','M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6']]},
  star:{els:[['p','M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z']]},
  disc:{els:[['c',12,12,10],['c',12,12,3]]},
  mic:{els:[['p','M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8']]},
  globe:{els:[['c',12,12,10],['p','M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z']]},
  info:{els:[['c',12,12,10],['p','M12 16v-4M12 8h.01']]},
  wave:{els:[['p','M2 12h3l2.5-7 3.5 14 3.5-12 2.5 5h5']]},
  shield:{els:[['p','M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z']]},
  list:{els:[['p','M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01']]},
  grid:{els:[['r',3,3,7,7,1],['r',14,3,7,7,1],['r',3,14,7,7,1],['r',14,14,7,7,1]]},
  refresh:{els:[['p','M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15']]}
};
export default function Icon({name,size=22,color=c.ink,stroke=2,fill}){
  const def=icons[name]||icons.music;
  const solid=fill??def.fill;
  const paint=solid?{fill:color,stroke:'none'}:{fill:'none',stroke:color,strokeWidth:stroke,strokeLinecap:'round',strokeLinejoin:'round'};
  return <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden={true}>
    {def.els.map((e,i)=>{
      if(e[0]==='p')return <Path key={i} d={e[1]} {...paint}/>;
      if(e[0]==='c')return <Circle key={i} cx={e[1]} cy={e[2]} r={e[3]} {...paint}/>;
      if(e[0]==='r')return <Rect key={i} x={e[1]} y={e[2]} width={e[3]} height={e[4]} rx={e[5]||0} {...paint}/>;
      return <Polygon key={i} points={e[1]} {...paint}/>;
    })}
  </Svg>;
}
