import React,{createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';
import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Preferencias del oyente (estilo «Configuración» de Spotify). Se guardan solo en este dispositivo:
// en el navegador usan localStorage y en Android/iOS el almacén seguro de Expo.
const KEY='musicalg_settings_v1';
export const defaultSettings={
  autoplay:true,          // al terminar la cola, continúa con otra canción del catálogo
  hideExplicit:false,     // oculta canciones marcadas como explícitas
  privateSession:false,   // no registra lo que escuchas en tu historial
  compactRows:false       // listas de canciones más compactas
};
const Context=createContext(null);
async function load(){
  try{
    const raw=Platform.OS==='web'?(typeof window!=='undefined'?window.localStorage.getItem(KEY):null):await SecureStore.getItemAsync(KEY);
    return raw?{...defaultSettings,...JSON.parse(raw)}:defaultSettings;
  }catch{return defaultSettings;}
}
async function save(value){
  try{
    const raw=JSON.stringify(value);
    if(Platform.OS==='web'){if(typeof window!=='undefined')window.localStorage.setItem(KEY,raw);}
    else await SecureStore.setItemAsync(KEY,raw);
  }catch{/* las preferencias son opcionales */}
}
export function SettingsProvider({children}){
  const [settings,setSettings]=useState(defaultSettings);
  const [ready,setReady]=useState(false);
  useEffect(()=>{let alive=true;load().then(v=>{if(alive){setSettings(v);setReady(true);}});return()=>{alive=false;};},[]);
  const setSetting=useCallback((key,value)=>{
    setSettings(prev=>{const next={...prev,[key]:value};save(next);return next;});
  },[]);
  const reset=useCallback(()=>{setSettings(defaultSettings);save(defaultSettings);},[]);
  const value=useMemo(()=>({settings,setSetting,reset,ready}),[settings,setSetting,reset,ready]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useSettings=()=>useContext(Context)||{settings:defaultSettings,setSetting:()=>{},reset:()=>{},ready:true};
