import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {useAudioPlayer,useAudioPlayerStatus} from 'expo-audio';
import {request} from './api';
import {useSession} from './session';
import {useSettings} from './settings';

const PlayerContext=createContext(null);
const sameId=(a,b)=>String(a?._id)===String(b?._id);

export function PlayerProvider({children}){
  const audio=useAudioPlayer(null);
  const status=useAudioPlayerStatus(audio);
  const [song,setSong]=useState(null);
  const [queue,setQueue]=useState([]);
  const [shuffle,setShuffle]=useState(false);
  const [repeat,setRepeat]=useState('off');      // off | all | one
  const [volume,setVolumeState]=useState(1);
  const {token}=useSession();
  const {settings}=useSettings();
  // Valores vigentes para los eventos asíncronos (fin de canción) sin cierres obsoletos.
  const live=useRef({});
  live.current={song,queue,shuffle,repeat,settings,token};

  async function playSong(next,list){
    const {settings:prefs,token:session}=live.current;
    if(!next?._id)throw new Error('No se pudo seleccionar la canción.');
    if(prefs.hideExplicit&&next.clasificacion==='explicita')
      throw new Error('Esta canción es explícita y la ocultaste en Configuración.');
    const playback=await request(`/songs/${next._id}/playback`,{token:session});
    audio.replace(playback.url);
    audio.volume=volume;
    audio.play();
    setSong(next);
    const base=Array.isArray(list)&&list.length?list:[next];
    setQueue(prefs.hideExplicit?base.filter(s=>s.clasificacion!=='explicita'||sameId(s,next)):base);
    // En «sesión privada» lo que escuchas no se guarda en tu historial.
    if(!prefs.privateSession)request(`/songs/${next._id}/played`,{token:session,method:'POST'}).catch(()=>{});
  }
  function toggle(){if(!song)return;if(status?.playing)audio.pause();else audio.play();}
  async function next(){
    const {song:current,queue:list,shuffle:mix}=live.current;
    if(!current||list.length<2)return;
    if(mix){
      const options=list.filter(s=>!sameId(s,current));
      return playSong(options[Math.floor(Math.random()*options.length)],list);
    }
    const index=list.findIndex(s=>sameId(s,current));
    await playSong(list[(index+1)%list.length],list);
  }
  async function previous(){
    const {song:current,queue:list}=live.current;
    if(!current)return;
    if((status?.currentTime||0)>3||list.length<2){await audio.seekTo(0);return;}
    const index=list.findIndex(s=>sameId(s,current));
    await playSong(list[(index<=0?list.length:index)-1],list);
  }
  const seek=time=>audio.seekTo(Math.max(0,time));
  const setVolume=value=>{const v=Math.max(0,Math.min(1,value));setVolumeState(v);audio.volume=v;};
  const toggleShuffle=()=>setShuffle(v=>!v);
  const cycleRepeat=()=>setRepeat(v=>v==='off'?'all':v==='all'?'one':'off');

  // Al terminar una canción: repetir, avanzar por la cola o (autoplay) continuar con el catálogo.
  useEffect(()=>{
    if(!status?.didJustFinish)return;
    (async()=>{
      const {song:current,queue:list,shuffle:mix,repeat:mode,settings:prefs,token:session}=live.current;
      if(!current)return;
      try{
        if(mode==='one'){await audio.seekTo(0);audio.play();return;}
        const index=list.findIndex(s=>sameId(s,current));
        const atEnd=index===list.length-1;
        if(list.length>1&&(mix||!atEnd||mode==='all'))return await next();
        if(prefs.autoplay){
          const data=await request('/songs?limit=50',{token:session});
          const pool=(data.songs||[]).filter(s=>!sameId(s,current)&&!(prefs.hideExplicit&&s.clasificacion==='explicita'));
          if(pool.length){
            const pick=pool[Math.floor(Math.random()*pool.length)];
            await playSong(pick,[pick,...pool.filter(s=>!sameId(s,pick)).slice(0,24)]);
          }
        }
      }catch{/* si no hay red simplemente se detiene */}
    })();
  },[status?.didJustFinish]);

  return <PlayerContext.Provider value={{song,status,queue,shuffle,repeat,volume,playSong,toggle,next,previous,seek,setVolume,toggleShuffle,cycleRepeat}}>{children}</PlayerContext.Provider>;
}
export const useMusicPlayer=()=>useContext(PlayerContext);
