import {createContext,useContext} from 'react';
// Informa a las pantallas si están dentro del marco de escritorio (barra lateral + reproductor inferior).
export const ShellContext=createContext({desktop:false});
export const useShell=()=>useContext(ShellContext);
