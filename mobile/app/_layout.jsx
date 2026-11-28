import React from 'react';
import {Stack} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {SessionProvider} from '../src/session';
import {PlayerProvider} from '../src/player';
import {colors as c} from '../src/theme';
export default function Layout(){return <SafeAreaProvider><SessionProvider><PlayerProvider><StatusBar style="light"/><Stack screenOptions={{headerStyle:{backgroundColor:c.bg},headerTintColor:c.aqua,headerShadowVisible:false,contentStyle:{backgroundColor:c.bg}}}><Stack.Screen name="index" options={{headerShown:false}}/><Stack.Screen name="login" options={{headerShown:false}}/><Stack.Screen name="(tabs)" options={{headerShown:false}}/><Stack.Screen name="admin" options={{headerShown:false}}/><Stack.Screen name="my-music" options={{title:'Mis canciones'}}/><Stack.Screen name="player" options={{title:'Reproduciendo'}}/></Stack></PlayerProvider></SessionProvider></SafeAreaProvider>}
