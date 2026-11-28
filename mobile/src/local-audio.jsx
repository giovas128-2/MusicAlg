import React,{createContext,useContext} from 'react';

// Native/Expo Go: los MP3 comerciales NO están disponibles en un servidor.
// La demostración de audio local funciona solo en el navegador de la laptop.
const Context=createContext(null);
const empty={
  catalog:[],files:{},unmatched:[],count:0,active:null,queue:[],
  status:{playing:false,currentTime:0,duration:0},loop:false,shuffle:false,error:'',notice:'',
  hasFile:()=>false,selectFiles:()=>{},attachFile:()=>{},playTrack:()=>false,
  next:()=>{},previous:()=>{},toggle:()=>{},seek:()=>{},stop:()=>{},
  setLoop:()=>{},setShuffle:()=>{},setError:()=>{}
};
export function LocalAudioProvider({children}){
  return <Context.Provider value={empty}>{children}</Context.Provider>;
}
export const useLocalAudio=()=>useContext(Context)||empty;
