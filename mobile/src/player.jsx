import React,{createContext,useContext,useState} from 'react';
import {useAudioPlayer,useAudioPlayerStatus} from 'expo-audio';
import {request} from './api';
import {useSession} from './session';

const PlayerContext=createContext(null);
export function PlayerProvider({children}){
  const audio=useAudioPlayer(null);
  const status=useAudioPlayerStatus(audio);
  const [song,setSong]=useState(null);
  const [queue,setQueue]=useState([]);
  const {token}=useSession();

  async function playSong(next,list){
    if(!next?._id)throw new Error('No se pudo seleccionar la canción.');
    const playback=await request(`/songs/${next._id}/playback`,{token});
    audio.replace(playback.url);
    audio.play();
    setSong(next);
    if(Array.isArray(list)&&list.length)setQueue(list);
    else setQueue([next]);
    request(`/songs/${next._id}/played`,{token,method:'POST'}).catch(()=>{});
  }
  function toggle(){if(!song)return;if(status?.playing)audio.pause();else audio.play();}
  async function next(){
    if(!song||queue.length<2)return;
    const index=queue.findIndex(s=>String(s._id)===String(song._id));
    const nextIndex=(index+1)%queue.length;
    await playSong(queue[nextIndex],queue);
  }
  async function previous(){
    if(!song)return;
    if((status?.currentTime||0)>3){await audio.seekTo(0);return;}
    if(queue.length<2){await audio.seekTo(0);return;}
    const index=queue.findIndex(s=>String(s._id)===String(song._id));
    await playSong(queue[(index<=0?queue.length:index)-1],queue);
  }
  const seek=time=>audio.seekTo(Math.max(0,time));
  return <PlayerContext.Provider value={{song,status,queue,playSong,toggle,next,previous,seek}}>{children}</PlayerContext.Provider>;
}
export const useMusicPlayer=()=>useContext(PlayerContext);
