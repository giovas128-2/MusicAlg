import React from 'react';
import {Stack} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {SessionProvider} from '../src/session';
import {SettingsProvider} from '../src/settings';
import {PlayerProvider} from '../src/player';
import {LibraryProvider} from '../src/library';
import {LocalAudioProvider} from '../src/local-audio';
import AppShell from '../src/shell';
import {colors as c} from '../src/theme';

const hidden={headerShown:false};
const screens=['index','login','(tabs)','admin','my-music','favorites','electronica','demo-local','player-local','referencia/[clave]',
  'notifications','settings','song/[id]','artist/[id]','album/[id]','playlist/[id]','player'];
// Marco global: barra lateral, buscador y reproductor persistentes en escritorio; minirreproductor en móvil.
export default function Layout(){
  return <SafeAreaProvider><SessionProvider><SettingsProvider><PlayerProvider><LibraryProvider><LocalAudioProvider>
    <StatusBar style="light"/>
    <AppShell>
      <Stack screenOptions={{headerStyle:{backgroundColor:c.bg},headerTintColor:c.aqua,headerShadowVisible:false,contentStyle:{backgroundColor:c.bg},animation:'fade'}}>
        {screens.map(name=><Stack.Screen key={name} name={name} options={hidden}/>)}
      </Stack>
    </AppShell>
  </LocalAudioProvider></LibraryProvider></PlayerProvider></SettingsProvider></SessionProvider></SafeAreaProvider>;
}
