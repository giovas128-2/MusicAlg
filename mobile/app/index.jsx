import React from 'react';
import {ActivityIndicator,View} from 'react-native';
import {Redirect} from 'expo-router';
import {useSession} from '../src/session';
import {startRouteForRole} from '../src/access';
import {colors as c} from '../src/theme';
export default function Index(){
  const {token,user,ready}=useSession();
  if(!ready)return <View style={{flex:1,backgroundColor:c.bg,justifyContent:'center'}}><ActivityIndicator size="large" color={c.aqua}/></View>;
  if(!token||!user)return <Redirect href="/login"/>;
  return <Redirect href={startRouteForRole(user.rol)}/>;
}