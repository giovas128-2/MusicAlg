import React from 'react';
import {View,Text,TouchableOpacity,StyleSheet,useWindowDimensions} from 'react-native';
import {router} from 'expo-router';
import {useSession} from '../../src/session';
import {MusicScreen} from '../../src/ui';
import {PageTitle,Cover,Section,ink} from '../../src/design';
import {colors as c} from '../../src/theme';

const groups=[
 {title:'TU MÚSICA',rows:[
  {icon:'♫',title:'Mis canciones',sub:'Administra tus publicaciones y su estado.',href:'/my-music'},
  {icon:'♡',title:'Favoritos',sub:'Tus canciones preferidas.',href:'/favorites'},
  {icon:'♬',title:'Mis playlists',sub:'Listas que has creado.',href:'/(tabs)/library'},
 ]},
 {title:'TU CUENTA',rows:[
  {icon:'♧',title:'Notificaciones',sub:'Avisos importantes sobre tu música.',href:'/notifications'},
  {icon:'⚙',title:'Preferencias',sub:'Información sobre la experiencia musical.',href:'/settings'},
 ]}
];
export default function Profile(){
 const {user,signOut}=useSession();
 const {width}=useWindowDimensions();
 const desktop=width>=850;
 async function logout(){await signOut();router.replace('/login');}
 const initial=user?.nombre?.trim()?.charAt(0)?.toUpperCase()||'M';
 return <MusicScreen innerMaxWidth={1040}>
   <PageTitle eyebrow="TU CUENTA" title="Mi perfil" subtitle="Tu música, tus preferencias y tu espacio."/>
   <View style={[desktop&&styles.columns]}>
     <View style={desktop?styles.profileCol:undefined}>
       <View style={styles.identity}>
         <View style={styles.avatar}><Text style={styles.avatarInitial}>{initial}</Text></View>
         <Text style={styles.name}>{user?.nombre||'Usuario de MusicAlg'}</Text>
         <Text style={styles.email}>{user?.correo||''}</Text>
         <View style={styles.role}><Text style={styles.roleText}>♫  Usuario MusicAlg</Text></View>
       </View>
       <TouchableOpacity onPress={()=>router.push('/my-music')} accessibilityRole="button" style={styles.creator}>
         <Text style={styles.creatorIcon}>＋</Text>
         <Text style={styles.creatorText}>Comparte tu música</Text>
         <Text style={styles.creatorSub}>Publica canciones originales con autorización.</Text>
       </TouchableOpacity>
     </View>
     <View style={desktop?styles.actionsCol:undefined}>
       {groups.map(group=><Section key={group.title} title={group.title}>
         <View style={styles.group}>{group.rows.map(item=><TouchableOpacity key={item.title} style={styles.item}
           onPress={()=>router.push(item.href)} accessibilityRole="button">
           <View style={styles.itemIcon}><Text style={styles.itemIconText}>{item.icon}</Text></View>
           <View style={styles.itemBody}><Text style={styles.itemTitle}>{item.title}</Text><Text style={styles.itemSub}>{item.sub}</Text></View>
           <Text style={styles.arrow}>›</Text>
         </TouchableOpacity>)}</View>
       </Section>)}
       <TouchableOpacity style={styles.signOut} onPress={logout} accessibilityRole="button">
         <Text style={styles.signOutText}>↪  Cerrar sesión</Text>
       </TouchableOpacity>
       <Text style={styles.foot}>MusicAlg · Tu música, tu espacio.</Text>
     </View>
   </View>
 </MusicScreen>;
}
const styles=StyleSheet.create({
 columns:{flexDirection:'row',alignItems:'flex-start',gap:25},profileCol:{flex:.78,minWidth:0},actionsCol:{flex:1.2,minWidth:0},
 identity:{borderRadius:21,padding:30,backgroundColor:ink.panel,borderWidth:1,borderColor:ink.border,alignItems:'center',marginBottom:17},
 avatar:{width:96,height:96,borderRadius:52,backgroundColor:'#135248',borderColor:'#38C9AA',borderWidth:2,alignItems:'center',justifyContent:'center'},
 avatarInitial:{fontSize:42,color:c.aqua,fontWeight:'900'},name:{fontSize:23,fontWeight:'900',color:c.ink,marginTop:19,textAlign:'center'},
 email:{fontSize:13,color:ink.muted,marginTop:8,textAlign:'center'},role:{paddingVertical:7,paddingHorizontal:14,backgroundColor:'#163F39',borderRadius:18,marginTop:15},
 roleText:{fontWeight:'800',fontSize:12,color:c.aqua},
 creator:{borderRadius:19,padding:22,borderWidth:1,borderColor:'#2A806E',backgroundColor:'#0C352E',marginBottom:23},
 creatorIcon:{fontSize:29,color:c.aqua,fontWeight:'900'},creatorText:{fontSize:17,color:c.ink,fontWeight:'900',marginTop:9},
 creatorSub:{color:ink.muted,fontSize:12,lineHeight:19,marginTop:6},
 group:{borderRadius:18,backgroundColor:ink.panel,borderWidth:1,borderColor:ink.border,paddingHorizontal:13},
 item:{flexDirection:'row',alignItems:'center',gap:13,borderBottomWidth:1,borderBottomColor:'#1C3337',paddingVertical:14},
 itemIcon:{width:41,height:41,backgroundColor:'#123F3A',borderRadius:12,alignItems:'center',justifyContent:'center'},itemIconText:{fontSize:22,color:c.aqua},
 itemBody:{flex:1,minWidth:0},itemTitle:{fontSize:14,color:c.ink,fontWeight:'900'},itemSub:{fontSize:12,color:ink.muted,marginTop:5,lineHeight:18},
 arrow:{fontSize:26,color:c.aqua,paddingHorizontal:8},
 signOut:{borderWidth:1,borderColor:'#815058',borderRadius:13,padding:16,alignItems:'center',backgroundColor:'#2B1A21',marginBottom:15},
 signOutText:{color:'#FFBCC7',fontWeight:'900'},foot:{fontSize:11,color:ink.muted,textAlign:'center',marginTop:8}
});
