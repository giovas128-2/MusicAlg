import React from 'react';
import {View,Text,StyleSheet} from 'react-native';
import {useLocalAudio} from './local-audio';
import {colors as c} from './theme';
import Icon from './icons';

export default function LocalAudioSetup({compact=false}){
  const player=useLocalAudio();
  return <View style={[styles.panel,compact&&styles.small]}>
    <View style={styles.header}>
      <View style={styles.noteBox}><Icon name="wave" size={22} color={c.aqua}/></View>
      <View style={{flex:1,minWidth:0}}>
        <Text style={styles.title}>{player.count?'Tu biblioteca local está conectada':'Escucha tus archivos MP3'}</Text>
        <Text style={styles.subtitle}>{player.count
          ? `${player.count}/${player.catalog.length} MP3 listos · Reprodúcelos desde Electrónica, artistas y álbumes`
          : 'Conecta tu carpeta de música para reproducir las canciones del catálogo desde este dispositivo.'}</Text>
      </View>
      {!!player.count&&<View style={styles.counter}><Text style={styles.counterText}>{player.count}/{player.catalog.length}</Text></View>}
    </View>
    <Text style={styles.label}>Tus archivos permanecen en tu dispositivo</Text>
    <label style={{display:'inline-flex',alignItems:'center',gap:10,padding:'11px 22px',borderRadius:24,
      background:'linear-gradient(135deg,#6BFFE9,#1DE0C3)',color:'#00322B',fontWeight:800,fontSize:14,
      cursor:player.catalog.length?'pointer':'not-allowed',opacity:player.catalog.length?1:.5,alignSelf:'flex-start'}}>
      {player.count?'Cambiar carpeta':'Seleccionar carpeta'}
      <input type="file" webkitdirectory="" directory="" multiple style={{display:'none'}}
        aria-label="Seleccionar la carpeta demo-audio de la laptop" disabled={!player.catalog.length}
        onChange={e=>{player.selectFiles(e.target.files);e.target.value='';}}/>
    </label>
    {player.error?<Text style={styles.error}>{player.error}</Text>:null}
    {player.notice?<Text style={styles.notice}>{player.notice}</Text>:null}
    {!compact&&<Text style={styles.tip}>Si el navegador pide autorización, acepta leer la carpeta local. No subimos archivos a GitHub, MongoDB ni Backblaze. Al recargar la página será necesario volver a elegirla.</Text>}
    {!!player.unmatched.length&&<View style={styles.unmatched}>
      <Text style={styles.heading}>Archivos sin reconocer: {player.unmatched.length}</Text>
      {player.unmatched.map(item=><View key={item.id} style={styles.fileRow}>
        <Text numberOfLines={2} style={styles.fileName}>{item.file.name}</Text>
        <select aria-label={'Asignar archivo '+item.file.name} defaultValue=""
          onChange={e=>player.attachFile(item.id,e.target.value)}
          style={{maxWidth:'100%',width:215,padding:8,borderRadius:8,background:'#173D34',color:'#fff',border:'1px solid #317E68'}}>
          <option value="">Asignar canción…</option>
          {player.catalog.map(track=><option key={track.clave} value={track.clave}>
            {track.artistaId?.nombreArtistico||track.artistaNombre} — {track.nombre}
          </option>)}
        </select>
      </View>)}
    </View>}
  </View>;
}
const styles=StyleSheet.create({
  panel:{backgroundColor:'rgba(29,33,38,.8)',borderWidth:1,borderColor:'rgba(42,242,208,.25)',borderRadius:20,padding:18,marginBottom:22},
  small:{padding:12,marginBottom:16},
  header:{flexDirection:'row',alignItems:'center',gap:13,marginBottom:13},
  noteBox:{width:44,height:44,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(42,242,208,.1)',borderWidth:1,borderColor:'rgba(42,242,208,.25)'},
  title:{color:c.ink,fontSize:15,fontWeight:'900'},
  subtitle:{color:'#ACD4CC',fontSize:14,marginTop:4,lineHeight:18},
  counter:{paddingHorizontal:10,paddingVertical:7,borderRadius:12,backgroundColor:'rgba(42,242,208,.15)'},
  counterText:{fontSize:14,color:'#A6FFE4',fontWeight:'900'},
  label:{fontSize:12,fontWeight:'800',color:'#8FEAD6',marginBottom:7},
  error:{marginTop:10,color:'#FFC2C2',fontSize:14},
  notice:{marginTop:10,color:'#91F8D6',fontSize:14,fontWeight:'800'},
  tip:{marginTop:11,color:'#9ABDB6',fontSize:12,lineHeight:17},
  unmatched:{marginTop:13,borderTopWidth:1,borderColor:'#2B6057',paddingTop:12},
  heading:{color:c.ink,fontSize:14,fontWeight:'900'},
  fileRow:{flexDirection:'row',gap:11,alignItems:'center',flexWrap:'wrap',marginTop:10},
  fileName:{flex:1,minWidth:120,fontSize:12,color:'#BCDCD5'}
});

