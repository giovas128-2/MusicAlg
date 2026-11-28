import React from 'react';
import {Stack} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {SessionProvider} from '../src/session';
import {PlayerProvider} from '../src/player';
import {LocalAudioProvider} from '../src/local-audio';
import LocalAudioDock from '../src/local-audio-dock';
import {colors as c} from '../src/theme';
export default function Layout(){return <SafeAreaProvider><SessionProvider><PlayerProvider><LocalAudioProvider><StatusBar style="light"/><Stack screenOptions={{headerStyle:{backgroundColor:c.bg},headerTintColor:c.aqua,headerShadowVisible:false,contentStyle:{backgroundColor:c.bg}}}><Stack.Screen name="index" options={{headerShown:false}}/><Stack.Screen name="login" options={{headerShown:false}}/><Stack.Screen name="(tabs)" options={{headerShown:false}}/><Stack.Screen name="admin" options={{headerShown:false}}/><Stack.Screen name="my-music" options={{headerShown:false}}/><Stack.Screen name="favorites" options={{headerShown:false}}/><Stack.Screen name="electronica" options={{headerShown:false}}/><Stack.Screen name="demo-local" options={{headerShown:false}}/><Stack.Screen name="player-local" options={{headerShown:false}}/><Stack.Screen name="referencia/[clave]" options={{headerShown:false}}/><Stack.Screen name="notifications" options={{headerShown:false}}/><Stack.Screen name="settings" options={{headerShown:false}}/><Stack.Screen name="song/[id]" options={{headerShown:false}}/><Stack.Screen name="artist/[id]" options={{headerShown:false}}/><Stack.Screen name="album/[id]" options={{headerShown:false}}/><Stack.Screen name="playlist/[id]" options={{headerShown:false}}/><Stack.Screen name="player" options={{headerShown:false}}/></Stack><LocalAudioDock/></LocalAudioProvider></PlayerProvider></SessionProvider></SafeAreaProvider>}
