import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {request} from './api';
import {useSession} from './session';
import {matchedTrack} from './local-audio-match.mjs';

const Context=createContext(null);
const byArtist=(a,b)=>(a.artistaId?.nombreArtistico||a.artistaNombre||'').localeCompare(
  b.artistaId?.nombreArtistico||b.artistaNombre||'','es')||
  a.nombre.localeCompare(b.nombre,'es');
const audioFile=/\.(mp3|m4a|wav|ogg|flac)$/i;

export function LocalAudioProvider({children}){
  const {token,ready,user}=useSession();
  const [catalog,setCatalog]=useState([]);
  const [files,setFiles]=useState({});
  const [unmatched,setUnmatched]=useState([]);
  const [active,setActive]=useState(null);
  const [queue,setQueue]=useState([]);
  const [status,setStatus]=useState({playing:false,currentTime:0,duration:0});
  const [loop,setLoop]=useState(false),[shuffle,setShuffle]=useState(false);
  const [error,setError]=useState(''),[notice,setNotice]=useState('');
  const audioRef=useRef(null),urlRef=useRef(null);
  const activeRef=useRef(null),queueRef=useRef([]),filesRef=useRef({});
  const catalogRef=useRef([]);
  const loopRef=useRef(false),shuffleRef=useRef(false);
  filesRef.current=files;
  catalogRef.current=catalog;
  loopRef.current=loop;
  shuffleRef.current=shuffle;
  const available=useMemo(()=>Object.keys(files).length,[files]);

  const releaseUrl=useCallback(()=>{
    const audio=audioRef.current;
    if(audio){audio.pause();audio.removeAttribute('src');audio.load();}
    if(urlRef.current){URL.revokeObjectURL(urlRef.current);urlRef.current=null;}
  },[]);
  useEffect(()=>{
    if(!ready)return;
    if(!token||user?.rol!=='usuario'){
      releaseUrl();
      activeRef.current=null;
      queueRef.current=[];
      filesRef.current={};
      setCatalog([]);setFiles({});setUnmatched([]);setActive(null);
      setQueue([]);setError('');setNotice('');
      setStatus({playing:false,currentTime:0,duration:0});
      return;
    }
    let alive=true;
    request('/referencias/electronica',{token}).then(data=>{
      if(alive)setCatalog((Array.isArray(data)?data:[]).sort(byArtist));
    }).catch(e=>{if(alive)setError('No se pudo consultar el catálogo: '+e.message)});
    return()=>{alive=false;};
  },[ready,token,user?.rol,releaseUrl]);
  useEffect(()=>()=>{releaseUrl()},[releaseUrl]);

  const selectFiles=useCallback(list=>{
    const chosen=Array.from(list||[]);
    if(!chosen.length)return;
    releaseUrl();
    activeRef.current=null;queueRef.current=[];
    setActive(null);setQueue([]);
    setStatus({playing:false,currentTime:0,duration:0});
    const map={},unrecognized=[];
    chosen.forEach((file,index)=>{
      if(!audioFile.test(file.name))return;
      const key=matchedTrack(file.name,catalogRef.current);
      if(key&&!map[key])map[key]=file;
      else unrecognized.push({id:'f-'+index,file,reason:key?'Hay otro archivo asociado a esa canción':'No se reconoció el nombre'});
    });
    filesRef.current=map;
    setFiles(map);setUnmatched(unrecognized);
    setNotice(`${Object.keys(map).length} de ${catalogRef.current.length} MP3 vinculados. ${unrecognized.length} por revisar.`);
    setError('');
  },[releaseUrl]);

  const attachFile=useCallback((id,key)=>{
    const item=unmatched.find(entry=>entry.id===id);
    if(!item||!key)return;
    filesRef.current={...filesRef.current,[key]:item.file};
    setFiles({...filesRef.current});
    setUnmatched(prev=>prev.filter(entry=>entry.id!==id));
    setNotice('Archivo vinculado solo para esta sesión en tu laptop.');
  },[unmatched]);

  const playKey=useCallback((key,list)=>{
    const file=filesRef.current[key];
    if(!file){setError('Primero selecciona la carpeta demo-audio en Explorar para reproducir esta canción.');return false;}
    const track=catalogRef.current.find(entry=>entry.clave===key);
    if(!track){setError('No encontramos esa ficha en el catálogo.');return false;}
    const proposed=Array.isArray(list)&&list.length?list.map(item=>typeof item==='string'?item:item.clave):catalogRef.current.map(item=>item.clave);
    const playable=[...new Set(proposed.filter(clave=>filesRef.current[clave]))];
    if(!playable.includes(key))playable.unshift(key);
    releaseUrl();
    const url=URL.createObjectURL(file);
    urlRef.current=url;
    activeRef.current=key;queueRef.current=playable;
    setActive(track);setQueue(playable);
    setStatus({playing:false,currentTime:0,duration:0});
    setError('');setNotice('');
    const audio=audioRef.current;
    if(audio){
      audio.src=url;
      audio.load();
      const result=audio.play();
      if(result?.catch)result.catch(()=>setNotice('Pulsa ▶ para comenzar; el navegador requiere una interacción.'));
    }
    return true;
  },[releaseUrl]);

  const playTrack=useCallback((track,list)=>playKey(track?.clave,list),[playKey]);
  const advance=useCallback(direction=>{
    const current=activeRef.current;
    if(!current)return;
    const audio=audioRef.current;
    if(direction<0&&audio&&audio.currentTime>3){audio.currentTime=0;return;}
    const items=queueRef.current.filter(k=>filesRef.current[k]);
    if(!items.length)return;
    const i=items.indexOf(current);
    if(shuffleRef.current&&items.length>1){
      const options=items.filter(k=>k!==current);
      playKey(options[Math.floor(Math.random()*options.length)],items);
      return;
    }
    const nextIndex=(i+direction+items.length)%items.length;
    if(direction>0&&nextIndex===0&&!loopRef.current){
      if(audio){audio.pause();audio.currentTime=0;}
      setStatus(prev=>({...prev,playing:false,currentTime:0}));
      return;
    }
    playKey(items[nextIndex],items);
  },[playKey]);

  const toggle=useCallback(()=>{
    const audio=audioRef.current;
    if(!audio||!activeRef.current)return;
    if(audio.paused){
      const result=audio.play();
      if(result?.catch)result.catch(()=>setNotice('Haz clic otra vez en ▶ para reproducir.'));
    }else audio.pause();
  },[]);
  const seek=useCallback(seconds=>{
    if(audioRef.current&&Number.isFinite(seconds)){
      audioRef.current.currentTime=Math.max(0,Math.min(seconds,audioRef.current.duration||seconds));
      const currentTime=Number(audioRef.current.currentTime)||0;
      setStatus(prev=>({...prev,currentTime}));
    }
  },[]);
  const stop=useCallback(()=>{
    releaseUrl();
    activeRef.current=null;queueRef.current=[];
    setActive(null);setQueue([]);
    setStatus({playing:false,currentTime:0,duration:0});
  },[releaseUrl]);

  const value=useMemo(()=>({
    catalog,files,unmatched,count:available,active,queue,status,loop,shuffle,error,notice,
    hasFile:key=>!!files[key],selectFiles,attachFile,playTrack,
    next:()=>advance(1),previous:()=>advance(-1),
    toggle,seek,stop,setLoop,setShuffle,setError,
  }),[catalog,files,unmatched,available,active,queue,status,loop,shuffle,error,notice,
    selectFiles,attachFile,playTrack,advance,toggle,seek,stop]);
  return <Context.Provider value={value}>
    {children}
    <audio ref={audioRef} preload="metadata" style={{display:'none'}}
      onTimeUpdate={e=>{
        // React clears currentTarget after dispatch. Read it BEFORE scheduling a state update.
        const currentTime=Number(e.currentTarget?.currentTime)||0;
        setStatus(prev=>({...prev,currentTime}));
      }}
      onDurationChange={e=>{
        const rawDuration=Number(e.currentTarget?.duration);
        const duration=Number.isFinite(rawDuration)?rawDuration:0;
        setStatus(prev=>({...prev,duration}));
      }}
      onPlay={()=>setStatus(prev=>({...prev,playing:true}))}
      onPause={()=>setStatus(prev=>({...prev,playing:false}))}
      onEnded={()=>advance(1)}
      onError={()=>{if(activeRef.current)setError('No se pudo reproducir este archivo. Comprueba su formato.');}}
    />
  </Context.Provider>;
}
export function useLocalAudio(){
  const value=useContext(Context);
  if(!value)throw new Error('LocalAudioProvider no está montado');
  return value;
}
