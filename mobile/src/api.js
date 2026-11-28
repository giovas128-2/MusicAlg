import {Platform} from 'react-native';
// Android emulators use 10.0.2.2; desktop web uses localhost.
// On physical Android, configure EXPO_PUBLIC_API_URL with your computer's LAN IPv4.
const fallback=Platform.OS==='web'?'http://localhost:4000/api':'http://10.0.2.2:4000/api';
export const API_URL=process.env.EXPO_PUBLIC_API_URL || fallback;
export async function request(path,{token,method='GET',body}={}){
  const headers={'Content-Type':'application/json'};
  if(token)headers.Authorization=`Bearer ${token}`;
  let response;
  try{
    response=await fetch(`${API_URL}${path}`,{method,headers,body:body?JSON.stringify(body):undefined});
  }catch(e){
    throw new Error(`No fue posible conectar con MusicAlg (${API_URL}). Comprueba que el backend esté activo y que CORS permita el puerto de esta página.`);
  }
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||`Error HTTP ${response.status}`);
  return result;
}
