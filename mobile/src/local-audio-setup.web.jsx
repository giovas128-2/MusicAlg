import React from 'react';
import {View,Text,StyleSheet} from 'react-native';
import {useLocalAudio} from './local-audio';
import {colors as c} from './theme';

export default function LocalAudioSetup({compact=false}){
  const player=useLocalAudio();
  return <View style={[styles.panel,compact&&styles.small]}>
    <View style={styles.header}>
      <Text style={styles.note}>♫</Text>
      <View style={{flex:1,minWidth:0}}>
        <Text style={styles.title}>{player.count?'Tu biblioteca local está conectada':'Activa tus canciones en esta laptop'}</Text>
        <Text style={styles.subtitle}>{player.count
          ? `${player.count}/${player.catalog.length} MP3 listos · Reprodúcelos desde Electrónica, artistas y álbumes`
          : 'Elige una vez la carpeta demo-audio y usa los botones ▶ en el catálogo de MusicAlg.'}</Text>
      </View>
      {!!player.count&&<View style={styles.counter}><Text style={styles.counterText}>{player.count}/{player.catalog.length}</Text></View>}
    </View>
    <Text style={styles.label}>Seleccionar carpeta backend/local-assets/demo-audio</Text>
    <input type="file" webkitdirectory="" directory="" multiple
      aria-label="Seleccionar la carpeta demo-audio de la laptop" disabled={!player.catalog.length}
      onChange={e=>{player.selectFiles(e.target.files);e.target.value='';}}
      style={{width:'100%',boxSizing:'border-box',padding:9,borderRadius:10,
        background:'#122F2D',border:'1px solid #387566',color:'#E7FFF8',fontSize:12}}/>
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
  panel:{backgroundColor:'#102A29',borderWidth:1,borderColor:'#327D6B',borderRadius:17,padding:16,marginBottom:22},
  small:{padding:12,marginBottom:16},
  header:{flexDirection:'row',alignItems:'center',gap:13,marginBottom:13},
  note:{color:c.aqua,fontSize:29},
  title:{color:c.ink,fontSize:15,fontWeight:'900'},
  subtitle:{color:'#ACD4CC',fontSize:12,marginTop:4,lineHeight:18},
  counter:{paddingHorizontal:10,paddingVertical:7,borderRadius:10,backgroundColor:'#16644F'},
  counterText:{fontSize:13,color:'#A6FFE4',fontWeight:'900'},
  label:{fontSize:11,fontWeight:'800',color:'#8FEAD6',marginBottom:7},
  error:{marginTop:10,color:'#FFC2C2',fontSize:12},
  notice:{marginTop:10,color:'#91F8D6',fontSize:12,fontWeight:'800'},
  tip:{marginTop:11,color:'#9ABDB6',fontSize:11,lineHeight:17},
  unmatched:{marginTop:13,borderTopWidth:1,borderColor:'#2B6057',paddingTop:12},
  heading:{color:c.ink,fontSize:13,fontWeight:'900'},
  fileRow:{flexDirection:'row',gap:11,alignItems:'center',flexWrap:'wrap',marginTop:10},
  fileName:{flex:1,minWidth:120,fontSize:11,color:'#BCDCD5'}
});
