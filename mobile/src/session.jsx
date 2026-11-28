import React,{createContext,useContext,useEffect,useState} from 'react';
import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {request} from './api';

const SessionContext=createContext(null);
const TOKEN_KEY='musicalg_token';

// Session tokens live in the tab only on web; Android and iOS use encrypted SecureStore.
// Browser storage is not encrypted, so this is a development-friendly choice.
// For a production website, prefer an HttpOnly, Secure, SameSite session cookie.
async function getStoredToken(){
  if(Platform.OS==='web'){
    return typeof window!=='undefined'?window.sessionStorage.getItem(TOKEN_KEY):null;
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}
async function storeToken(token){
  if(Platform.OS==='web'){
    if(typeof window!=='undefined')window.sessionStorage.setItem(TOKEN_KEY,token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY,token);
}
async function removeToken(){
  if(Platform.OS==='web'){
    if(typeof window!=='undefined')window.sessionStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export function SessionProvider({children}){
  const [token,setToken]=useState(null);
  const [user,setUser]=useState(null);
  const [ready,setReady]=useState(false);

  useEffect(()=>{
    let active=true;
    (async()=>{
      try{
        const saved=await getStoredToken();
        if(saved){
          const me=await request('/auth/me',{token:saved});
          if(active){setToken(saved);setUser(me.user);}
        }
      }catch{
        await removeToken().catch(()=>{});
      }finally{
        if(active)setReady(true);
      }
    })();
    return ()=>{active=false;};
  },[]);

  async function signIn(correo,password){
    const data=await request('/auth/login',{method:'POST',body:{correo,password}});
    await storeToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }
  async function register(nombre,correo,password){
    const data=await request('/auth/register',{method:'POST',body:{nombre,correo,password}});
    await storeToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }
  async function signOut(){
    await removeToken();
    setToken(null);
    setUser(null);
  }
  return <SessionContext.Provider value={{token,user,ready,signIn,register,signOut}}>{children}</SessionContext.Provider>;
}
export const useSession=()=>useContext(SessionContext);
