import React from 'react';
import {Redirect} from 'expo-router';
import {useSession} from '../src/session';
import LocalDemo from '../src/local-demo';
import {isStaffRole} from '../src/access';

export default function LocalDemoPage(){
  const {ready,token,user}=useSession();
  if(!ready)return null;
  if(!token||!user)return <Redirect href="/login"/>;
  if(isStaffRole(user.rol))return <Redirect href="/admin"/>;
  return <LocalDemo/>;
}
