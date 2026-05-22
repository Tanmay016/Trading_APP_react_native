// src/screens/ProfileScreen.jsx
// Shows how to use useUser() — logout + display name + email
// The SAME pattern works on HomeScreen, WalletScreen, or any screen.

import React, { useRef, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Dimensions, Animated, StatusBar, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Polygon } from 'react-native-svg';

// ── 1. Import the hook ───────────────────────────────────────────────────────
import { useUser } from '../context/UserContext';

const { width } = Dimensions.get('window');

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const IconShield  = ({ c='#6b7fa0', s=20 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2L3 7v5c0 5.25 3.75 10.15 9 11.25C17.25 22.15 21 17.25 21 12V7L12 2z" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M9 12l2 2 4-4" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);
const IconBell    = ({ c='#6b7fa0', s=20 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M13.73 21a2 2 0 0 1-3.46 0" stroke={c} strokeWidth="1.8" strokeLinecap="round"/>
  </Svg>
);
const IconKey     = ({ c='#6b7fa0', s=20 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Circle cx="8" cy="15" r="5" stroke={c} strokeWidth="1.8"/>
    <Path d="M13 10l8 8M17 10l2 2" stroke={c} strokeWidth="1.8" strokeLinecap="round"/>
  </Svg>
);
const IconGlobe   = ({ c='#6b7fa0', s=20 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={c} strokeWidth="1.8"/>
    <Path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke={c} strokeWidth="1.8"/>
  </Svg>
);
const IconHelp    = ({ c='#6b7fa0', s=20 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={c} strokeWidth="1.8"/>
    <Path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" stroke={c} strokeWidth="1.8" strokeLinecap="round"/>
    <Circle cx="12" cy="17" r="0.5" fill={c} stroke={c} strokeWidth="1"/>
  </Svg>
);
const IconLogout  = ({ c='#ff5050', s=20 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <Polygon points="16 17 21 12 16 7" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <Path d="M21 12H9" stroke={c} strokeWidth="1.8" strokeLinecap="round"/>
  </Svg>
);
const IconChevron = ({ c='#2a3a5e', s=16 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);
const IconStar    = ({ c='#f7a034', s=14 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill={c}>
    <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </Svg>
);

const STATS = [
  { label:'Trades',   value:'248',  sub:'All time'  },
  { label:'Win Rate', value:'74%',  sub:'Last 30d'  },
  { label:'Since',    value:'2021', sub:'Member'    },
];

const SETTINGS = [
  { title:'Security', items:[
    { id:'s1', label:'Two-Factor Auth',  sub:'Enabled',          icon:IconShield, toggle:true,  toggleOn:true  },
    { id:'s2', label:'Change Password',  sub:'Last changed 30d', icon:IconKey,    arrow:true                   },
    { id:'s3', label:'Biometric Login',  sub:'Face ID / Touch',  icon:IconShield, toggle:true,  toggleOn:false },
  ]},
  { title:'Preferences', items:[
    { id:'p1', label:'Notifications',    sub:'Price alerts on',  icon:IconBell,   toggle:true,  toggleOn:true  },
    { id:'p2', label:'Language',         sub:'English',          icon:IconGlobe,  arrow:true                   },
    { id:'p3', label:'Currency Display', sub:'USD ($)',          icon:IconGlobe,  arrow:true                   },
  ]},
  { title:'Support', items:[
    { id:'h1', label:'Help Centre',      sub:'FAQs & guides',    icon:IconHelp,   arrow:true                   },
    { id:'h2', label:'Contact Support',  sub:'chat@coinup.io',   icon:IconHelp,   arrow:true                   },
  ]},
];

function FadeSection({ delay=0, children }) {
  const fade  = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(14)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade,  { toValue:1, duration:420, delay, useNativeDriver:true }),
      Animated.timing(slide, { toValue:0, duration:420, delay, useNativeDriver:true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View style={{ opacity:fade, transform:[{ translateY:slide }] }}>
      {children}
    </Animated.View>
  );
}

function SettingRow({ item, isLast }) {
  const [on, setOn] = useState(item.toggleOn || false);
  const scale = useRef(new Animated.Value(1)).current;
  const pi = () => Animated.spring(scale, { toValue:0.97, useNativeDriver:true }).start();
  const po = () => Animated.spring(scale, { toValue:1,    useNativeDriver:true }).start();
  const IconComp = item.icon;
  return (
    <Animated.View style={{ transform:[{ scale }] }}>
      <TouchableOpacity
        style={[styles.settingRow, !isLast && styles.settingRowBorder]}
        onPressIn={pi} onPressOut={po}
        activeOpacity={item.toggle ? 1 : 0.7}
        onPress={item.toggle ? () => setOn(v => !v) : undefined}
      >
        <View style={styles.settingIconWrap}><IconComp c="#6b7fa0" s={18}/></View>
        <View style={styles.settingMid}>
          <Text style={styles.settingLabel}>{item.label}</Text>
          <Text style={styles.settingSub}>{item.sub}</Text>
        </View>
        {item.toggle && (
          <Switch
            value={on} onValueChange={setOn}
            trackColor={{ false:'#1a2338', true:'rgba(20,100,255,0.5)' }}
            thumbColor={on ? '#1464ff' : '#4a5a7a'}
            ios_backgroundColor="#1a2338"
          />
        )}
        {item.arrow && <IconChevron c="#2a3a5e" s={16}/>}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function ProfileScreen() {
  // ── 2. Pull user data + logout function from context ─────────────────────
  const { user, logout } = useUser();

  const hFade  = useRef(new Animated.Value(0)).current;
  const hSlide = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(hFade,  { toValue:1, duration:500, useNativeDriver:true }),
      Animated.timing(hSlide, { toValue:0, duration:500, useNativeDriver:true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Build initials from user.name
  const initials = user?.name
    ? user.name.trim().split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b0f1a"/>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        <Animated.View style={[styles.pageHeader, { opacity:hFade, transform:[{ translateY:hSlide }] }]}>
          <Text style={styles.pageTitle}>Profile</Text>
        </Animated.View>

        {/* ── Avatar + Identity ── */}
        <FadeSection delay={60}>
          <View style={styles.avatarSection}>
            <View style={styles.avatarRing}>
              <View style={styles.avatarInner}>
                {/* ── 3. Show user initials dynamically ── */}
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
              <View style={styles.verifiedBadge}>
                <IconShield c="#ffffff" s={11}/>
              </View>
            </View>

            {/* ── 4. Show user.name and user.email ── */}
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
            <Text style={styles.userHandle}>@{user?.name?.split(' ')[0]?.toLowerCase() || 'user'} · {user?.email || ''}</Text>

            <View style={styles.kycBadge}>
              <View style={styles.kycDot}/>
              <Text style={styles.kycText}>KYC Verified</Text>
              <View style={styles.kycStars}>
                {[1,2,3,4,5].map(i => <IconStar key={i} c="#f7a034" s={10}/>)}
              </View>
            </View>
          </View>
        </FadeSection>

        <FadeSection delay={120}>
          <View style={styles.statsRow}>
            {STATS.map((s, i) => (
              <View key={s.label} style={[styles.statCard, i < STATS.length-1 && styles.statCardBorder]}>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
                <Text style={styles.statSub}>{s.sub}</Text>
              </View>
            ))}
          </View>
        </FadeSection>

        {SETTINGS.map((section, si) => (
          <FadeSection key={section.title} delay={200 + si*70}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionCard}>
              {section.items.map((item, ii) => (
                <SettingRow key={item.id} item={item} isLast={ii === section.items.length-1}/>
              ))}
            </View>
          </FadeSection>
        ))}

        {/* ── 5. Logout button calls logout() from context ── */}
        <FadeSection delay={460}>
          <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.75}>
            <IconLogout c="#ff5050" s={19}/>
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
        </FadeSection>

        <Text style={styles.version}>CoinUp v1.0.0  ·  Build 42</Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex:1, backgroundColor:'#0b0f1a' },
  scroll: { paddingBottom:110 },
  pageHeader: {
    flexDirection:'row', justifyContent:'space-between', alignItems:'center',
    paddingHorizontal:20, paddingTop:14, paddingBottom:6,
  },
  pageTitle: { fontSize:28, fontWeight:'800', color:'#ffffff', letterSpacing:-0.6 },
  avatarSection: { alignItems:'center', paddingVertical:24, paddingHorizontal:20 },
  avatarRing: {
    width:96, height:96, borderRadius:48,
    borderWidth:2, borderColor:'#1464ff',
    justifyContent:'center', alignItems:'center',
    marginBottom:14, position:'relative',
  },
  avatarInner: {
    width:84, height:84, borderRadius:42,
    backgroundColor:'#151c2f',
    justifyContent:'center', alignItems:'center',
  },
  avatarInitials: { fontSize:30, fontWeight:'800', color:'#1464ff', letterSpacing:-1 },
  verifiedBadge: {
    position:'absolute', bottom:2, right:2,
    width:24, height:24, borderRadius:12,
    backgroundColor:'#1464ff', borderWidth:2, borderColor:'#0b0f1a',
    justifyContent:'center', alignItems:'center',
  },
  userName:    { fontSize:22, fontWeight:'800', color:'#ffffff', letterSpacing:-0.5, marginBottom:4 },
  userHandle:  { fontSize:13, color:'#4a5a7a', fontWeight:'500', marginBottom:12 },
  kycBadge: {
    flexDirection:'row', alignItems:'center', gap:6,
    backgroundColor:'rgba(32,198,120,0.1)',
    borderWidth:1, borderColor:'rgba(32,198,120,0.25)',
    borderRadius:10, paddingHorizontal:12, paddingVertical:5,
  },
  kycDot:  { width:6, height:6, borderRadius:3, backgroundColor:'#20c678' },
  kycText: { fontSize:12, fontWeight:'700', color:'#20c678' },
  kycStars:{ flexDirection:'row', gap:1 },
  statsRow: {
    flexDirection:'row', marginHorizontal:16,
    backgroundColor:'#111827', borderWidth:1, borderColor:'#1a2338',
    borderRadius:20, marginBottom:14, overflow:'hidden',
  },
  statCard:       { flex:1, alignItems:'center', paddingVertical:16, paddingHorizontal:8 },
  statCardBorder: { borderRightWidth:1, borderRightColor:'#1a2338' },
  statValue: { fontSize:22, fontWeight:'800', color:'#ffffff', letterSpacing:-0.5 },
  statLabel: { fontSize:12, fontWeight:'600', color:'#e8edf5', marginTop:2 },
  statSub:   { fontSize:10, color:'#4a5a7a', marginTop:2 },
  sectionTitle: {
    fontSize:12, fontWeight:'700', color:'#4a5a7a',
    letterSpacing:0.8, textTransform:'uppercase',
    marginHorizontal:20, marginBottom:8, marginTop:4,
  },
  sectionCard: {
    marginHorizontal:16, marginBottom:16,
    backgroundColor:'#111827', borderWidth:1, borderColor:'#1a2338',
    borderRadius:20, overflow:'hidden',
  },
  settingRow: {
    flexDirection:'row', alignItems:'center',
    paddingHorizontal:16, paddingVertical:14,
  },
  settingRowBorder: { borderBottomWidth:1, borderBottomColor:'#1a2338' },
  settingIconWrap: {
    width:36, height:36, backgroundColor:'#151c2f',
    borderRadius:10, justifyContent:'center', alignItems:'center', marginRight:12,
  },
  settingMid:   { flex:1 },
  settingLabel: { fontSize:14, fontWeight:'600', color:'#e8edf5' },
  settingSub:   { fontSize:11, color:'#4a5a7a', marginTop:1 },
  logoutBtn: {
    flexDirection:'row', alignItems:'center', justifyContent:'center', gap:10,
    marginHorizontal:16, marginTop:8, marginBottom:16,
    height:52,
    backgroundColor:'rgba(255,80,80,0.08)',
    borderWidth:1, borderColor:'rgba(255,80,80,0.2)',
    borderRadius:16,
  },
  logoutText: { fontSize:15, fontWeight:'700', color:'#ff5050' },
  version: {
    textAlign:'center', fontSize:11, color:'#2a3a5e',
    fontWeight:'500', letterSpacing:0.3, marginBottom:6,
  },
});