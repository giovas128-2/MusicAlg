import React from 'react';
import {View,Text,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {router} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {useSession} from '../../src/session';
import {useLibrary} from '../../src/library';
import {MusicScreen} from '../../src/ui';
import {Section,Hoverable,GradientButton,OutlineButton,Badge,ink} from '../../src/design';
import Icon from '../../src/icons';
import {colors as c,gradients} from '../../src/theme';

const web=Platform.OS==='web';
const groups=[
 {title:'Tu música',rows:[
  {icon:'upload',title:'Mis canciones',sub:'Administra tus publicaciones, su estado y su código QR.',href:'/my-music'},
  {icon:'heart',title:'Favoritos',sub:'Tus canciones preferidas.',href:'/favorites'},
  {icon:'library',title:'Mis playlists',sub:'Listas que has creado.',href:'/(tabs)/library'},
 ]},
 {title:'Tu cuenta',rows:[
  {icon:'bell',title:'Notificaciones',sub:'Avisos importantes sobre tu música.',href:'/notifications'},
  {icon:'sliders',title:'Configuración',sub:'Reproducción, contenido, privacidad y más.',href:'/settings'},
 ]}
];
export default function Profile(){
 const {user,signOut}=useSession();
 const {favorites,playlists}=useLibrary();
 const {width}=useWindowDimensions();
 const desktop=width>=850;
 async function logout(){await signOut();router.replace('/login');}
 const initial=user?.nombre?.trim()?.charAt(0)?.toUpperCase()||'M';
 return <MusicScreen innerMaxWidth={1040}>
   <View style={styles.hero}>
     <LinearGradient colors={['#0F5A55','#08262A','#050C0F']} locations={[0,.65,1]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
     <LinearGradient colors={['rgba(42,242,208,.24)','rgba(42,242,208,0)']} start={{x:0,y:0}} end={{x:.8,y:.8}} style={StyleSheet.absoluteFill}/>
     <View style={[styles.heroRow,desktop&&{flexDirection:'row',alignItems:'center'}]}>
       <LinearGradient colors={gradients.aquaDeep} style={styles.avatar}><Text style={styles.avatarInitial}>{initial}</Text></LinearGradient>
       <View style={{flex:1,minWidth:0}}>
         <Text style={styles.eyebrow}>PERFIL</Text>
         <Text style={styles.name} numberOfLines={2}>{user?.nombre||'Usuario de MusicAlg'}</Text>
         <Text style={styles.email}>{user?.correo||''}</Text>
         <View style={styles.stats}>
           <View style={styles.stat}><Text style={styles.statN}>{playlists.length}</Text><Text style={styles.statL}>playlists</Text></View>
           <View style={styles.dot}/>
           <View style={styles.stat}><Text style={styles.statN}>{favorites.size}</Text><Text style={styles.statL}>favoritas</Text></View>
           <View style={styles.dot}/>
           <Badge>Oyente MusicAlg</Badge>
         </View>
       </View>
       <GradientButton icon="upload" onPress={()=>router.push('/my-music')}>Publicar música</GradientButton>
     </View>
   </View>
   <View style={[desktop&&styles.columns]}>
     {groups.map(group=><View key={group.title} style={desktop?{flex:1,minWidth:0}:undefined}>
       <Section title={group.title}>
         <View style={styles.group}>{group.rows.map((item,i)=><Hoverable key={item.title} onPress={()=>router.push(item.href)}
           hoverStyle={{backgroundColor:'rgba(42,242,208,.07)'}} style={[styles.item,i===group.rows.length-1&&{borderBottomWidth:0}]}>
           <View style={styles.itemIcon}><Icon name={item.icon} size={20} color={c.aqua}/></View>
           <View style={styles.itemBody}><Text style={styles.itemTitle}>{item.title}</Text><Text style={styles.itemSub}>{item.sub}</Text></View>
           <Icon name="right" size={20} color="#6FB0A5"/>
         </Hoverable>)}</View>
       </Section>
     </View>)}
   </View>
   <Hoverable onPress={logout} hoverStyle={{backgroundColor:'rgba(255,129,148,.16)'}} style={styles.signOut} accessibilityLabel="Cerrar sesión">
     <Icon name="logout" size={18} color="#FFBCC7"/><Text style={styles.signOutText}>Cerrar sesión</Text>
   </Hoverable>
   <Text style={styles.foot}>MusicAlg · Tu música, tu espacio.</Text>
 </MusicScreen>;
}
const styles=StyleSheet.create({
 hero:{borderRadius:28,overflow:'hidden',borderWidth:1,borderColor:'rgba(42,242,208,.2)',padding:30,marginBottom:32},
 heroRow:{gap:24},
 avatar:{width:128,height:128,borderRadius:64,alignItems:'center',justifyContent:'center',...(web?{boxShadow:'0 18px 48px rgba(0,0,0,.55)'}:{elevation:10})},
 avatarInitial:{fontSize:58,color:'#00302A',fontWeight:'900'},
 eyebrow:{color:c.aqua,fontSize:11,letterSpacing:2.4,fontWeight:'900'},
 name:{fontSize:42,lineHeight:46,fontWeight:'900',color:c.ink,letterSpacing:-1.4,marginTop:6},
 email:{fontSize:14,color:'#A9CBC5',marginTop:8},
 stats:{flexDirection:'row',alignItems:'center',gap:12,marginTop:16,flexWrap:'wrap'},
 stat:{flexDirection:'row',alignItems:'baseline',gap:5},statN:{color:c.ink,fontWeight:'900',fontSize:16},statL:{color:'#A9CBC5',fontSize:12.5},
 dot:{width:4,height:4,borderRadius:2,backgroundColor:'#4E8279'},
 columns:{flexDirection:'row',alignItems:'flex-start',gap:26},
 group:{borderRadius:20,backgroundColor:'rgba(14,28,33,.72)',borderWidth:1,borderColor:'rgba(42,242,208,.14)',overflow:'hidden'},
 item:{flexDirection:'row',alignItems:'center',gap:14,borderBottomWidth:1,borderBottomColor:'rgba(42,242,208,.09)',paddingVertical:15,paddingHorizontal:16},
 itemIcon:{width:42,height:42,backgroundColor:'rgba(42,242,208,.1)',borderRadius:13,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(42,242,208,.2)'},
 itemBody:{flex:1,minWidth:0},itemTitle:{fontSize:14.5,color:c.ink,fontWeight:'900'},itemSub:{fontSize:12,color:ink.muted,marginTop:5,lineHeight:18},
 signOut:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,borderWidth:1,borderColor:'rgba(255,129,148,.4)',borderRadius:18,padding:16,backgroundColor:'rgba(255,129,148,.07)',marginTop:6,marginBottom:16},
 signOutText:{color:'#FFBCC7',fontWeight:'900'},foot:{fontSize:11.5,color:'#6F9A94',textAlign:'center',marginTop:8}
});
