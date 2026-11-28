export const API_URL=process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:4000/api';
export async function request(path,{token,method='GET',body}={}){
  const headers={'Content-Type':'application/json'};
  if(token)headers.Authorization=`Bearer ${token}`;
  const response=await fetch(`${API_URL}${path}`,{method,headers,body:body?JSON.stringify(body):undefined});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||`Error HTTP ${response.status}`);
  return result;
}
