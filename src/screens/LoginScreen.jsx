// src/screens/LoginScreen.jsx

import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Polygon } from 'react-native-svg';
import { useUser } from '../context/UserContext';

const { width, height } = Dimensions.get('window');

// ─── SVG Icons ────────────────────────────────────────────────────────────────

const IconUser = ({ c = '#4a5a7a', s = 18 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={c} strokeWidth="1.8" />
    <Path d="M4 20c0-2.761 3.582-5 8-5s8 2.239 8 5" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
  </Svg>
);

const IconMail = ({ c = '#4a5a7a', s = 18 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
    <Path d="M22 6l-10 7L2 6" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
  </Svg>
);

const IconLock = ({ c = '#4a5a7a', s = 18 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Path d="M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z" stroke={c} strokeWidth="1.8" />
    <Path d="M7 11V7a5 5 0 0 1 10 0v4" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
    <Circle cx="12" cy="16" r="1.5" fill={c} />
  </Svg>
);

const IconEye = ({ c = '#4a5a7a', s = 18, off = false }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    {off ? (
      <>
        <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
        <Path d="M1 1l22 22" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
      </>
    ) : (
      <>
        <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke={c} strokeWidth="1.8" />
        <Circle cx="12" cy="12" r="3" stroke={c} strokeWidth="1.8" />
      </>
    )}
  </Svg>
);

// ─── Floating Input ───────────────────────────────────────────────────────────

function FloatingInput({ icon, placeholder, value, onChangeText, secure, rightIcon, onRightIcon, keyboardType, error }) {
  const [focused, setFocused] = useState(false);
  const borderAnim = useRef(new Animated.Value(0)).current;

  const onFocus = () => {
    setFocused(true);
    Animated.timing(borderAnim, { toValue: 1, duration: 200, useNativeDriver: false }).start();
  };
  const onBlur = () => {
    setFocused(false);
    Animated.timing(borderAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  };

  const borderColor = borderAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: [error ? '#ff505060' : '#1e2a45', error ? '#ff5050' : '#1464ff'],
  });

  return (
    <View style={styles.inputWrap}>
      <Animated.View style={[styles.inputBox, { borderColor }]}>
        <View style={styles.inputIcon}>
          {icon}
        </View>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#2a3a5e"
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secure}
          onFocus={onFocus}
          onBlur={onBlur}
          keyboardType={keyboardType || 'default'}
          autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
          autoCorrect={false}
        />
        {rightIcon && (
          <TouchableOpacity onPress={onRightIcon} style={styles.inputRight} activeOpacity={0.7}>
            {rightIcon}
          </TouchableOpacity>
        )}
      </Animated.View>
      {error ? <Text style={styles.inputError}>{error}</Text> : null}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function LoginScreen() {
  const { login } = useUser();

  const [isSignUp,      setIsSignUp]      = useState(false);
  const [name,          setName]          = useState('');
  const [email,         setEmail]         = useState('');
  const [password,      setPassword]      = useState('');
  const [showPassword,  setShowPassword]  = useState(false);
  const [errors,        setErrors]        = useState({});
  const [loading,       setLoading]       = useState(false);

  // entrance animations
  const logoAnim  = useRef(new Animated.Value(0)).current;
  const cardAnim  = useRef(new Animated.Value(40)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(logoAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(cardAnim, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validate = () => {
    const e = {};
    if (isSignUp && !name.trim())              e.name     = 'Please enter your name';
    if (!email.trim())                          e.email    = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email))       e.email    = 'Enter a valid email';
    if (!password)                              e.password = 'Password is required';
    else if (password.length < 6)               e.password = 'Minimum 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    setLoading(true);

    // Simulate async login (replace with real API call)
    setTimeout(() => {
      setLoading(false);
      // Pass name + email into global context
      login({
        name:  isSignUp ? name.trim() : email.split('@')[0], // fallback to email prefix for login
        email: email.trim(),
      });
      // Navigation happens automatically — App.jsx watches user state
    }, 800);
  };

  const toggleMode = () => {
    setIsSignUp(v => !v);
    setErrors({});
    setName('');
    setEmail('');
    setPassword('');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b0f1a" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* ── Logo ── */}
          <Animated.View style={[styles.logoSection, {
            opacity: fadeAnim,
            transform: [{ scale: logoAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }],
          }]}>
            <View style={styles.logoCircle}>
              {/* Coin icon */}
              <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
                <Circle cx="12" cy="12" r="10" stroke="#1464ff" strokeWidth="2" />
                <Path d="M12 6v12M9 8.5C9 7.12 10.34 6 12 6s3 1.12 3 2.5S13.66 11 12 11s-3 1.12-3 2.5S10.34 16 12 16s3-1.12 3-2.5" stroke="#1464ff" strokeWidth="1.8" strokeLinecap="round" />
              </Svg>
            </View>
            <Text style={styles.logoText}>CoinUp</Text>
            <Text style={styles.logoSub}>Your crypto portfolio, elevated</Text>
          </Animated.View>

          {/* ── Card ── */}
          <Animated.View style={[styles.card, {
            opacity: fadeAnim,
            transform: [{ translateY: cardAnim }],
          }]}>

            {/* Card top glow */}
            <View style={styles.cardGlow} />

            {/* Mode toggle */}
            <View style={styles.modeRow}>
              <TouchableOpacity
                style={[styles.modeBtn, !isSignUp && styles.modeBtnActive]}
                onPress={() => !isSignUp || toggleMode()}
                activeOpacity={0.7}
              >
                <Text style={[styles.modeBtnText, !isSignUp && styles.modeBtnTextActive]}>Log In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeBtn, isSignUp && styles.modeBtnActive]}
                onPress={() => isSignUp || toggleMode()}
                activeOpacity={0.7}
              >
                <Text style={[styles.modeBtnText, isSignUp && styles.modeBtnTextActive]}>Sign Up</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.cardTitle}>
              {isSignUp ? 'Create account' : 'Welcome back'}
            </Text>
            <Text style={styles.cardSub}>
              {isSignUp ? 'Enter your details to get started' : 'Log in to your CoinUp account'}
            </Text>

            {/* Name (sign up only) */}
            {isSignUp && (
              <FloatingInput
                icon={<IconUser c={errors.name ? '#ff5050' : '#4a5a7a'} s={18} />}
                placeholder="Full name"
                value={name}
                onChangeText={t => { setName(t); setErrors(e => ({ ...e, name: '' })); }}
                error={errors.name}
              />
            )}

            {/* Email */}
            <FloatingInput
              icon={<IconMail c={errors.email ? '#ff5050' : '#4a5a7a'} s={18} />}
              placeholder="Email address"
              value={email}
              onChangeText={t => { setEmail(t); setErrors(e => ({ ...e, email: '' })); }}
              keyboardType="email-address"
              error={errors.email}
            />

            {/* Password */}
            <FloatingInput
              icon={<IconLock c={errors.password ? '#ff5050' : '#4a5a7a'} s={18} />}
              placeholder="Password"
              value={password}
              onChangeText={t => { setPassword(t); setErrors(e => ({ ...e, password: '' })); }}
              secure={!showPassword}
              error={errors.password}
              rightIcon={<IconEye c="#4a5a7a" s={18} off={!showPassword} />}
              onRightIcon={() => setShowPassword(v => !v)}
            />

            {/* Forgot password */}
            {!isSignUp && (
              <TouchableOpacity style={styles.forgotBtn} activeOpacity={0.7}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.submitBtnLoading]}
              onPress={handleSubmit}
              activeOpacity={0.85}
              disabled={loading}
            >
              <Text style={styles.submitText}>
                {loading ? 'Please wait…' : isSignUp ? 'Create Account' : 'Log In'}
              </Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or continue with</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Social buttons */}
            <View style={styles.socialRow}>
              {['G', 'A'].map(s => (
                <TouchableOpacity key={s} style={styles.socialBtn} activeOpacity={0.75}>
                  <Text style={styles.socialBtnText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>

          </Animated.View>

          {/* ── Bottom switch ── */}
          <Animated.View style={[styles.switchRow, { opacity: fadeAnim }]}>
            <Text style={styles.switchText}>
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}
            </Text>
            <TouchableOpacity onPress={toggleMode} activeOpacity={0.7}>
              <Text style={styles.switchLink}> {isSignUp ? 'Log In' : 'Sign Up'}</Text>
            </TouchableOpacity>
          </Animated.View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:  { flex: 1, backgroundColor: '#0b0f1a' },
  flex:  { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 30,
  },

  // Logo
  logoSection: { alignItems: 'center', marginBottom: 32 },
  logoCircle: {
    width: 72, height: 72,
    backgroundColor: 'rgba(20,100,255,0.1)',
    borderWidth: 1, borderColor: 'rgba(20,100,255,0.3)',
    borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 14,
  },
  logoText: { fontSize: 28, fontWeight: '800', color: '#ffffff', letterSpacing: -0.8 },
  logoSub:  { fontSize: 13, color: '#4a5a7a', marginTop: 4, fontWeight: '500' },

  // Card
  card: {
    backgroundColor: '#111827',
    borderWidth: 1, borderColor: '#1a2338',
    borderRadius: 24,
    padding: 22,
    overflow: 'hidden',
  },
  cardGlow: {
    position: 'absolute', top: 0, left: 60, right: 60,
    height: 1, backgroundColor: 'rgba(20,100,255,0.5)',
  },

  // Mode toggle
  modeRow: {
    flexDirection: 'row',
    backgroundColor: '#0b0f1a',
    borderRadius: 12, padding: 4,
    marginBottom: 20,
  },
  modeBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  modeBtnActive: {
    backgroundColor: '#151c2f',
    borderWidth: 1, borderColor: 'rgba(20,100,255,0.35)',
  },
  modeBtnText:       { fontSize: 14, fontWeight: '600', color: '#4a5a7a' },
  modeBtnTextActive: { color: '#5a9fff' },

  cardTitle: { fontSize: 22, fontWeight: '800', color: '#ffffff', letterSpacing: -0.4, marginBottom: 4 },
  cardSub:   { fontSize: 13, color: '#4a5a7a', marginBottom: 22 },

  // Input
  inputWrap: { marginBottom: 14 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#0d1321',
    borderWidth: 1.5,
    borderRadius: 14, paddingHorizontal: 14, height: 52,
  },
  inputIcon:  { marginRight: 10 },
  inputRight: { marginLeft: 10 },
  input: {
    flex: 1, fontSize: 15, color: '#e8edf5',
    fontWeight: '500',
  },
  inputError: { fontSize: 11, color: '#ff5050', marginTop: 5, marginLeft: 4, fontWeight: '500' },

  // Forgot
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 18, marginTop: -4 },
  forgotText: { fontSize: 12, color: '#1464ff', fontWeight: '600' },

  // Submit
  submitBtn: {
    height: 52, backgroundColor: '#1464ff',
    borderRadius: 15, justifyContent: 'center', alignItems: 'center',
    marginTop: 6,
    shadowColor: '#1464ff', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 14, elevation: 8,
  },
  submitBtnLoading: { backgroundColor: '#0e4ab5', shadowOpacity: 0.2 },
  submitText: { fontSize: 16, fontWeight: '800', color: '#ffffff' },

  // Divider
  divider: {
    flexDirection: 'row', alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#1a2338' },
  dividerText: { fontSize: 12, color: '#4a5a7a', marginHorizontal: 12, fontWeight: '500' },

  // Social
  socialRow: { flexDirection: 'row', gap: 12 },
  socialBtn: {
    flex: 1, height: 46,
    backgroundColor: '#151c2f', borderWidth: 1, borderColor: '#1e2a45',
    borderRadius: 13, justifyContent: 'center', alignItems: 'center',
  },
  socialBtnText: { fontSize: 16, fontWeight: '800', color: '#e8edf5' },

  // Switch
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  switchText: { fontSize: 13, color: '#4a5a7a' },
  switchLink: { fontSize: 13, color: '#1464ff', fontWeight: '700' },
});