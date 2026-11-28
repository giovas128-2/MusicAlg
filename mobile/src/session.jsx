import React,{createContext,useContext,useEffect,useState} from 'react';
import * as SecureStore from 'expo-secure-store';
import {request} from './api';
const SessionContext=createContext(null);
export function SessionProvider({children}){
  const [token,setToken]=useState(null);const [user,setUser]=useState(null);const [ready,setReady]=useState(false);
  useEffect(()=>{(async()=>{
    try{const saved=await SecureStore.getItemAsync('musicalg_token');if(saved){const me=await request('/auth/me',{token:saved});setToken(saved);setUser(me.user);}}
    catch{await SecureStore.deleteItemAsync('musicalg_token').catch(()=>{});}
    finally{setReady(true);}
  })();},[]);
  async function signIn(correo,password){const data=await request('/auth/login',{method:'POST',body:{correo,password}});await SecureStore.setItemAsync('musicalg_token',data.token);setToken(data.token);setUser(data.user);}
  async function register(nombre,correo,password){const data=await request('/auth/register',{method:'POST',body:{nombre,correo,password}});await SecureStore.setItemAsync('musicalg_token',data.token);setToken(data.token);setUser(data.user);}
  async function signOut(){await SecureStore.deleteItemAsync('musicalg_token');setToken(null);setUser(null);}
  return <SessionContext.Provider value={{token,user,ready,signIn,register,signOut}}>{children}</SessionContext.Provider>;
}
export const useSession=()=>useContext(SessionContext);
