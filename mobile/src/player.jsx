import React,{createContext,useContext,useState} from 'react';
import {useAudioPlayer,useAudioPlayerStatus} from 'expo-audio';
import {request} from './api';
import {useSession} from './session';
const PlayerContext=createContext(null);
export function PlayerProvider({children}){
  const audio=useAudioPlayer(null);
  const status=useAudioPlayerStatus(audio);
  const [song,setSong]=useState(null);
  const {token}=useSession();
  async function playSong(next){
    const playback=await request(`/songs/${next._id}/playback`,{token});
    audio.replace(playback.url);audio.play();setSong(next);
    request(`/songs/${next._id}/played`,{token,method:'POST'}).catch(()=>{});
  }
  function toggle(){if(status?.playing)audio.pause();else audio.play();}
  return <PlayerContext.Provider value={{song,status,playSong,toggle,seek:(time)=>audio.seekTo(time)}}>{children}</PlayerContext.Provider>;
}
export const useMusicPlayer=()=>useContext(PlayerContext);
