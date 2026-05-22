import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  StatusBar,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

// ─── Data ─────────────────────────────────────────────────────────────────────

const TOKENS = [
  { id:'1', name:'Bitcoin',  symbol:'BTC',  icon:'₿', amount:'0.4821',  usd:32540.18, change: 1.18, accent:'#f7a034', bg:'rgba(247,160,52,0.14)',  pct:67 },
  { id:'2', name:'Ethereum', symbol:'ETH',  icon:'Ξ', amount:'3.2100',  usd:11182.41, change: 2.18, accent:'#8c78ff', bg:'rgba(140,120,255,0.14)', pct:23 },
  { id:'3', name:'Solana',   symbol:'SOL',  icon:'◎', amount:'24.500',  usd: 3640.70, change: 4.25, accent:'#9945ff', bg:'rgba(153,69,255,0.14)',  pct: 8 },
  { id:'4', name:'Tether',   symbol:'USDT', icon:'₮', amount:'1200.00', usd: 1200.00, change: 0.01, accent:'#26a17b', bg:'rgba(38,161,123,0.14)',  pct: 2 },
];

const TRANSACTIONS = [
  { id:'tx1', type:'receive', name:'Received BTC',  sub:'From 0x4f2...a91', crypto:'+0.0210 BTC',  usd:'+$1,416',  time:'2h ago',     icon:'₿', accent:'#f7a034' },
  { id:'tx2', type:'send',    name:'Sent ETH',       sub:'To 0x8c1...f33',   crypto:'-0.5000 ETH',  usd:'-$1,741',  time:'5h ago',     icon:'Ξ', accent:'#8c78ff' },
  { id:'tx3', type:'swap',    name:'Swapped SOL',    sub:'SOL → USDT',       crypto:'5.000 SOL',    usd:'$743',     time:'Yesterday',  icon:'◎', accent:'#9945ff' },
  { id:'tx4', type:'send',    name:'Sent USDT',      sub:'To 0x2d9...b12',   crypto:'-300.00 USDT', usd:'-$300',    time:'Yesterday',  icon:'₮', accent:'#26a17b' },
  { id:'tx5', type:'receive', name:'Received BTC',   sub:'From 0x7a3...c55', crypto:'+0.1000 BTC',  usd:'+$6,742',  time:'2 days ago', icon:'₿', accent:'#f7a034' },
  { id:'tx6', type:'send',    name:'Sent ETH',       sub:'To 0x1b8...e90',   crypto:'-1.2000 ETH',  usd:'-$4,178',  time:'3 days ago', icon:'Ξ', accent:'#8c78ff' },
];

const TOTAL_USD = TOKENS.reduce((s, t) => s + t.usd, 0);
const TABS      = ['Assets', 'Transactions'];

// ─── Filter config for Transactions ──────────────────────────────────────────
// null = show all
const TX_FILTERS = [
  { key: null,      label: 'All'     },
  { key: 'receive', label: 'Receive' },
  { key: 'send',    label: 'Send'    },
  { key: 'swap',    label: 'Swap'    },
];

// ─── Donut Chart ──────────────────────────────────────────────────────────────

function DonutChart({ size = 130 }) {
  const cx = size / 2, cy = size / 2;
  const R  = size * 0.37, sw = size * 0.14;
  const circ = 2 * Math.PI * R;
  let offset = 0;
  const GAP  = 3;
  return (
    <Svg width={size} height={size}>
      <Circle cx={cx} cy={cy} r={R} stroke="#1a2338" strokeWidth={sw} fill="none" />
      {TOKENS.map(t => {
        const dash   = Math.max(0, (t.pct / 100) * circ - GAP);
        const gap    = circ - dash;
        const rotate = (offset / 100) * 360 - 90;
        offset += t.pct;
        return (
          <Circle
            key={t.id} cx={cx} cy={cy} r={R}
            stroke={t.accent} strokeWidth={sw} fill="none"
            strokeDasharray={`${dash} ${gap}`}
            strokeLinecap="butt"
            transform={`rotate(${rotate} ${cx} ${cy})`}
          />
        );
      })}
    </Svg>
  );
}

// ─── Tx Icon ──────────────────────────────────────────────────────────────────

function TxIcon({ type }) {
  const bg    = type === 'receive' ? 'rgba(32,198,120,0.13)'
              : type === 'send'    ? 'rgba(255,80,80,0.12)'
              :                      'rgba(20,100,255,0.13)';
  const color = type === 'receive' ? '#20c678'
              : type === 'send'    ? '#ff5050'
              :                      '#1464ff';
  const arrow = type === 'receive' ? '↓' : type === 'send' ? '↑' : '⇄';
  return (
    <View style={[styles.txIconWrap, { backgroundColor: bg }]}>
      <Text style={[styles.txArrow, { color }]}>{arrow}</Text>
    </View>
  );
}

// ─── Fade Row ─────────────────────────────────────────────────────────────────

function FadeRow({ index, children }) {
  const fade  = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(12)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade,  { toValue:1, duration:380, delay:index*65, useNativeDriver:true }),
      Animated.timing(slide, { toValue:0, duration:380, delay:index*65, useNativeDriver:true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View style={{ opacity:fade, transform:[{ translateY:slide }] }}>
      {children}
    </Animated.View>
  );
}

// ─── Action Bottom Sheet ──────────────────────────────────────────────────────
// Handles Send / Receive / Swap / Buy in a unified animated sheet

function ActionSheet({ visible, onClose, mode }) {
  const slideAnim    = useRef(new Animated.Value(height)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const [selectedToken, setSelectedToken] = useState(null);
  const [amount, setAmount]               = useState('');
  const [address, setAddress]             = useState('');
  const [step, setStep]                   = useState(1); // 1 = select token, 2 = enter details, 3 = confirm

  useEffect(() => {
    if (visible) {
      setStep(1); setSelectedToken(null); setAmount(''); setAddress('');
      Animated.parallel([
        Animated.spring(slideAnim,    { toValue:0, tension:65, friction:11, useNativeDriver:true }),
        Animated.timing(backdropAnim, { toValue:1, duration:250, useNativeDriver:true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim,    { toValue:height, duration:280, useNativeDriver:true }),
        Animated.timing(backdropAnim, { toValue:0, duration:250, useNativeDriver:true }),
      ]).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const fmt = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 });

  const modeConfig = {
    Send:    { color:'#ff5050', icon:'↑', bg:'rgba(255,80,80,0.12)',    border:'rgba(255,80,80,0.3)'    },
    Receive: { color:'#20c678', icon:'↓', bg:'rgba(32,198,120,0.12)',   border:'rgba(32,198,120,0.3)'   },
    Swap:    { color:'#1464ff', icon:'⇄', bg:'rgba(20,100,255,0.12)',   border:'rgba(20,100,255,0.3)'   },
    Buy:     { color:'#f7a034', icon:'+', bg:'rgba(247,160,52,0.12)',   border:'rgba(247,160,52,0.3)'   },
  };
  const cfg = modeConfig[mode] || modeConfig.Send;

  const sheetTitle = () => {
    if (step === 1) return `${mode} — Select Asset`;
    if (step === 2) return `${mode} ${selectedToken?.symbol}`;
    return 'Confirm Transaction';
  };

  const handleConfirm = () => { setStep(3); };

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
      </Animated.View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetOuter}
        pointerEvents="box-none"
      >
        <Animated.View style={[styles.sheet, { transform:[{ translateY: slideAnim }] }]}>
          {/* Handle */}
          <View style={styles.sheetHandle} />

          {/* Header */}
          <View style={styles.sheetHeader}>
            {step > 1 && (
              <TouchableOpacity onPress={() => setStep(s => s - 1)} style={styles.sheetBackBtn} activeOpacity={0.7}>
                <Text style={styles.sheetBackText}>←</Text>
              </TouchableOpacity>
            )}
            <Text style={styles.sheetTitle}>{sheetTitle()}</Text>
            <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose} activeOpacity={0.7}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                <Path d="M18 6L6 18M6 6l12 12" stroke="#6b7fa0" strokeWidth="2" strokeLinecap="round"/>
              </Svg>
            </TouchableOpacity>
          </View>

          {/* ── Step 1: Select Token ── */}
          {step === 1 && (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetScroll}>
              <Text style={styles.sheetSectionLabel}>Choose an asset</Text>
              {TOKENS.map(t => (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.sheetTokenRow, selectedToken?.id === t.id && styles.sheetTokenRowSelected]}
                  onPress={() => { setSelectedToken(t); setStep(2); }}
                  activeOpacity={0.75}
                >
                  <View style={[styles.sheetTokenIcon, { backgroundColor: t.bg }]}>
                    <Text style={[styles.sheetTokenIconText, { color: t.accent }]}>{t.icon}</Text>
                  </View>
                  <View style={styles.sheetTokenMid}>
                    <Text style={styles.sheetTokenName}>{t.name}</Text>
                    <Text style={styles.sheetTokenBal}>{t.amount} {t.symbol}</Text>
                  </View>
                  <View style={styles.sheetTokenRight}>
                    <Text style={styles.sheetTokenUsd}>{fmt(t.usd)}</Text>
                    <Text style={[styles.sheetTokenChange, { color: t.change >= 0 ? '#20c678' : '#ff5050' }]}>
                      {t.change >= 0 ? '▲' : '▼'} {Math.abs(t.change).toFixed(2)}%
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* ── Step 2: Enter Details ── */}
          {step === 2 && selectedToken && (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetScroll} keyboardShouldPersistTaps="handled">
              {/* Token pill */}
              <View style={styles.selectedTokenPill}>
                <View style={[styles.pillIcon, { backgroundColor: selectedToken.bg }]}>
                  <Text style={[styles.pillIconText, { color: selectedToken.accent }]}>{selectedToken.icon}</Text>
                </View>
                <Text style={styles.pillName}>{selectedToken.name}</Text>
                <Text style={styles.pillBal}>Balance: {selectedToken.amount} {selectedToken.symbol}</Text>
              </View>

              {/* Amount input */}
              <Text style={styles.inputLabel}>Amount ({selectedToken.symbol})</Text>
              <View style={styles.inputBox}>
                <TextInput
                  style={styles.input}
                  placeholder={`0.00 ${selectedToken.symbol}`}
                  placeholderTextColor="#2a3a5e"
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                />
                <TouchableOpacity
                  style={[styles.maxBtn, { backgroundColor: cfg.bg, borderColor: cfg.border }]}
                  onPress={() => setAmount(selectedToken.amount)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.maxBtnText, { color: cfg.color }]}>MAX</Text>
                </TouchableOpacity>
              </View>

              {/* Address input — for Send only */}
              {mode === 'Send' && (
                <>
                  <Text style={styles.inputLabel}>Recipient Address</Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      style={styles.input}
                      placeholder="0x..."
                      placeholderTextColor="#2a3a5e"
                      value={address}
                      onChangeText={setAddress}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                </>
              )}

              {/* Swap to — for Swap only */}
              {mode === 'Swap' && (
                <>
                  <Text style={styles.inputLabel}>Swap To</Text>
                  <View style={styles.swapToRow}>
                    {TOKENS.filter(t => t.id !== selectedToken.id).map(t => (
                      <TouchableOpacity
                        key={t.id}
                        style={[styles.swapChip, { borderColor: t.accent + '55', backgroundColor: t.bg }]}
                        activeOpacity={0.75}
                      >
                        <Text style={[styles.swapChipText, { color: t.accent }]}>{t.symbol}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              {/* Receive address — for Receive only */}
              {mode === 'Receive' && (
                <View style={styles.receiveBox}>
                  <Text style={styles.receiveTitle}>Your {selectedToken.symbol} Address</Text>
                  <View style={styles.receiveAddressBox}>
                    <Text style={styles.receiveAddress} numberOfLines={1}>0x4f2b...e931a4d8f2b</Text>
                  </View>
                  <TouchableOpacity style={[styles.copyBtn, { backgroundColor: cfg.bg, borderColor: cfg.border }]} activeOpacity={0.8}>
                    <Text style={[styles.copyBtnText, { color: cfg.color }]}>Copy Address</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Confirm CTA */}
              {mode !== 'Receive' && (
                <TouchableOpacity
                  style={[styles.sheetCta, { backgroundColor: cfg.color }]}
                  onPress={handleConfirm}
                  activeOpacity={0.85}
                  disabled={!amount}
                >
                  <Text style={styles.sheetCtaText}>
                    {cfg.icon} Preview {mode}
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          )}

          {/* ── Step 3: Confirm ── */}
          {step === 3 && selectedToken && (
            <View style={styles.sheetScroll}>
              <View style={styles.confirmCenter}>
                <View style={[styles.confirmBigIcon, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                  <Text style={[styles.confirmBigIconText, { color: cfg.color }]}>{cfg.icon}</Text>
                </View>
                <Text style={styles.confirmHeading}>{mode} {selectedToken.symbol}</Text>
                <Text style={styles.confirmAmount}>{amount} {selectedToken.symbol}</Text>
                {mode === 'Send' && address ? (
                  <Text style={styles.confirmSub}>To: {address}</Text>
                ) : null}
              </View>

              {/* Details card */}
              <View style={styles.confirmCard}>
                {[
                  { label:'Asset',   value:`${selectedToken.name} (${selectedToken.symbol})` },
                  { label:'Amount',  value:`${amount} ${selectedToken.symbol}`               },
                  { label:'Network', value:'Ethereum Mainnet'                                },
                  { label:'Fee',     value:'~$2.40'                                          },
                ].map((r, i, arr) => (
                  <View key={r.label} style={[styles.confirmRow, i < arr.length - 1 && styles.confirmRowBorder]}>
                    <Text style={styles.confirmRowLabel}>{r.label}</Text>
                    <Text style={styles.confirmRowValue}>{r.value}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.confirmBtns}>
                <TouchableOpacity style={styles.confirmBack} onPress={() => setStep(2)} activeOpacity={0.7}>
                  <Text style={styles.confirmBackText}>← Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.confirmGo, { backgroundColor: cfg.color }]}
                  onPress={onClose}
                  activeOpacity={0.85}
                >
                  <Text style={styles.confirmGoText}>Confirm {mode} →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Action Button ────────────────────────────────────────────────────────────

function ActionBtn({ icon, label, primary, onPress }) {
  const scale = useRef(new Animated.Value(1)).current;
  const pi = () => Animated.spring(scale, { toValue:0.93, useNativeDriver:true }).start();
  const po = () => Animated.spring(scale, { toValue:1,    useNativeDriver:true }).start();
  return (
    <TouchableOpacity onPress={onPress} onPressIn={pi} onPressOut={po} activeOpacity={1} style={styles.actionBtnOuter}>
      <Animated.View style={[styles.actionBtn, primary && styles.actionBtnPrimary, { transform:[{ scale }] }]}>
        <Text style={[styles.actionIcon, primary && styles.actionIconPrimary]}>{icon}</Text>
      </Animated.View>
      <Text style={[styles.actionLabel, primary && styles.actionLabelPrimary]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function WalletScreen() {
  const [tab,        setTab]        = useState('Assets');
  const [txFilter,   setTxFilter]   = useState(null);   // null = All
  const [sheetMode,  setSheetMode]  = useState(null);   // 'Send' | 'Receive' | 'Swap' | 'Buy'
  const [sheetOpen,  setSheetOpen]  = useState(false);

  const hFade  = useRef(new Animated.Value(0)).current;
  const hSlide = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(hFade,  { toValue:1, duration:500, useNativeDriver:true }),
      Animated.timing(hSlide, { toValue:0, duration:500, useNativeDriver:true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openSheet = (mode) => { setSheetMode(mode); setSheetOpen(true); };
  const closeSheet = ()    => setSheetOpen(false);

  const fmt = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 });

  // Filtered transactions
  const visibleTx = txFilter
    ? TRANSACTIONS.filter(tx => tx.type === txFilter)
    : TRANSACTIONS;

  // Group filtered transactions
  const today     = visibleTx.filter(tx => tx.time.includes('ago') && !tx.time.includes('day'));
  const yesterday = visibleTx.filter(tx => tx.time === 'Yesterday');
  const earlier   = visibleTx.filter(tx => tx.time.includes('days ago'));
  const groups    = [
    { label:'Today',     items: today     },
    { label:'Yesterday', items: yesterday },
    { label:'Earlier',   items: earlier   },
  ].filter(g => g.items.length > 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b0f1a" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Header ── */}
        <Animated.View style={[styles.pageHeader, { opacity:hFade, transform:[{ translateY:hSlide }] }]}>
          <Text style={styles.pageTitle}>Wallet</Text>
          <TouchableOpacity style={styles.scanBtn} activeOpacity={0.75}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path d="M3 9V6a1 1 0 011-1h3M3 15v3a1 1 0 001 1h3M15 5h3a1 1 0 011 1v3M15 19h3a1 1 0 001-1v-3" stroke="#6b7fa0" strokeWidth="1.8" strokeLinecap="round"/>
              <Path d="M7 12h10" stroke="#6b7fa0" strokeWidth="1.8" strokeLinecap="round"/>
            </Svg>
          </TouchableOpacity>
        </Animated.View>

        {/* ── Balance Card ── */}
        <Animated.View style={[styles.balanceCard, { opacity:hFade, transform:[{ translateY:hSlide }] }]}>
          <View style={styles.glowLine} />
          <View style={styles.cardInner}>
            <View style={styles.donutWrap}>
              <DonutChart size={120} />
              <View style={styles.donutLabel}>
                <Text style={styles.donutSub}>Total</Text>
                <Text style={styles.donutAmt}>${(TOTAL_USD / 1000).toFixed(1)}K</Text>
              </View>
            </View>
            <View style={styles.cardValues}>
              <Text style={styles.cardValueSub}>Total Balance</Text>
              <Text style={styles.cardValueMain}>{fmt(TOTAL_USD)}</Text>
              <View style={styles.pnlRow}>
                <View style={styles.pnlBadge}>
                  <Text style={styles.pnlText}>▲  +$1,842  (3.94%)</Text>
                </View>
              </View>
              <View style={styles.legendRow}>
                {TOKENS.map(t => (
                  <View key={t.id} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor:t.accent }]} />
                    <Text style={styles.legendSymbol}>{t.symbol}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Action buttons — each opens its own sheet */}
          <View style={styles.actionsRow}>
            <ActionBtn icon="↑" label="Send"    primary onPress={() => openSheet('Send')}    />
            <ActionBtn icon="↓" label="Receive"         onPress={() => openSheet('Receive')} />
            <ActionBtn icon="⇄" label="Swap"            onPress={() => openSheet('Swap')}    />
            <ActionBtn icon="+" label="Buy"             onPress={() => openSheet('Buy')}     />
          </View>
        </Animated.View>

        {/* ── Tabs ── */}
        <View style={styles.tabPill}>
          {TABS.map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
              onPress={() => setTab(t)}
              activeOpacity={0.75}
            >
              <Text style={[styles.tabBtnText, tab === t && styles.tabBtnTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Assets Tab ── */}
        {tab === 'Assets' && (
          <View style={styles.list}>
            {TOKENS.map((token, i) => (
              <FadeRow key={token.id} index={i}>
                <TouchableOpacity style={styles.tokenCard} activeOpacity={0.75}>
                  <View style={[styles.tokenAccentBar, { backgroundColor:token.accent }]} />
                  <View style={[styles.tokenIconWrap, { backgroundColor:token.bg }]}>
                    <Text style={[styles.tokenIconText, { color:token.accent }]}>{token.icon}</Text>
                  </View>
                  <View style={styles.tokenMid}>
                    <Text style={styles.tokenName}>{token.name}</Text>
                    <Text style={styles.tokenAmount}>{token.amount} {token.symbol}</Text>
                    <View style={styles.tokenBarTrack}>
                      <View style={[styles.tokenBarFill, { width:`${token.pct}%`, backgroundColor:token.accent }]} />
                    </View>
                  </View>
                  <View style={styles.tokenRight}>
                    <Text style={styles.tokenUsd}>{fmt(token.usd)}</Text>
                    <View style={[styles.changeBadge, token.change >= 0 ? styles.changeBadgeUp : styles.changeBadgeDown]}>
                      <Text style={[styles.changeText, { color: token.change >= 0 ? '#20c678' : '#ff5050' }]}>
                        {token.change >= 0 ? '▲' : '▼'} {Math.abs(token.change).toFixed(2)}%
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </FadeRow>
            ))}
          </View>
        )}

        {/* ── Transactions Tab ── */}
        {tab === 'Transactions' && (
          <View style={styles.list}>

            {/* Filter chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {TX_FILTERS.map(f => (
                <TouchableOpacity
                  key={String(f.key)}
                  style={[styles.filterChip, txFilter === f.key && styles.filterChipActive]}
                  onPress={() => setTxFilter(f.key)}
                  activeOpacity={0.75}
                >
                  {f.key && (
                    <Text style={styles.filterChipDot}>
                      {f.key === 'receive' ? '↓' : f.key === 'send' ? '↑' : '⇄'}
                    </Text>
                  )}
                  <Text style={[styles.filterChipText, txFilter === f.key && styles.filterChipTextActive]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Count badge */}
            <Text style={styles.txCount}>
              {visibleTx.length} transaction{visibleTx.length !== 1 ? 's' : ''}
              {txFilter ? ` · ${txFilter}` : ''}
            </Text>

            {/* Grouped list */}
            {groups.length > 0 ? groups.map(group => (
              <View key={group.label}>
                <Text style={styles.groupLabel}>{group.label}</Text>
                {group.items.map((tx, i) => (
                  <FadeRow key={tx.id} index={i}>
                    <TouchableOpacity style={styles.txCard} activeOpacity={0.75}>
                      <TxIcon type={tx.type} />
                      <View style={styles.txMid}>
                        <Text style={styles.txName}>{tx.name}</Text>
                        <Text style={styles.txSub}>{tx.sub}</Text>
                      </View>
                      <View style={styles.txRight}>
                        <Text style={[styles.txUsd, {
                          color: tx.type === 'receive' ? '#20c678'
                               : tx.type === 'send'    ? '#ff5050'
                               :                         '#5a9fff',
                        }]}>{tx.usd}</Text>
                        <Text style={styles.txCrypto}>{tx.crypto}</Text>
                        <Text style={styles.txTime}>{tx.time}</Text>
                      </View>
                    </TouchableOpacity>
                  </FadeRow>
                ))}
              </View>
            )) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>
                  {txFilter === 'receive' ? '↓' : txFilter === 'send' ? '↑' : '⇄'}
                </Text>
                <Text style={styles.emptyText}>No {txFilter} transactions</Text>
              </View>
            )}
          </View>
        )}

      </ScrollView>

      {/* ── Action Sheet ── */}
      <ActionSheet
        visible={sheetOpen}
        onClose={closeSheet}
        mode={sheetMode || 'Send'}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:   { flex:1, backgroundColor:'#0b0f1a' },
  scroll: { paddingBottom:110 },

  // Header
  pageHeader: {
    flexDirection:'row', justifyContent:'space-between', alignItems:'center',
    paddingHorizontal:20, paddingTop:14, paddingBottom:4,
  },
  pageTitle: { fontSize:28, fontWeight:'800', color:'#ffffff', letterSpacing:-0.6 },
  scanBtn: {
    width:42, height:42, backgroundColor:'#151c2f',
    borderWidth:1, borderColor:'#1e2a45', borderRadius:13,
    justifyContent:'center', alignItems:'center',
  },

  // Balance Card
  balanceCard: {
    marginHorizontal:16, marginTop:16,
    backgroundColor:'#111827', borderWidth:1, borderColor:'#1a2338',
    borderRadius:24, paddingHorizontal:20, paddingTop:20, paddingBottom:18, overflow:'hidden',
  },
  glowLine: {
    position:'absolute', top:0, left:50, right:50, height:1,
    backgroundColor:'rgba(20,100,255,0.5)',
  },
  cardInner: { flexDirection:'row', alignItems:'center', marginBottom:22 },
  donutWrap: { width:120, height:120, justifyContent:'center', alignItems:'center', marginRight:18 },
  donutLabel:{ position:'absolute', alignItems:'center' },
  donutSub:  { fontSize:10, color:'#4a5a7a', fontWeight:'600', letterSpacing:0.4 },
  donutAmt:  { fontSize:16, fontWeight:'800', color:'#e8edf5', letterSpacing:-0.4 },
  cardValues:    { flex:1 },
  cardValueSub:  { fontSize:12, color:'#6b7fa0', fontWeight:'500', marginBottom:4 },
  cardValueMain: { fontSize:28, fontWeight:'800', color:'#ffffff', letterSpacing:-1, marginBottom:8 },
  pnlRow: { marginBottom:12 },
  pnlBadge: {
    alignSelf:'flex-start',
    backgroundColor:'rgba(32,198,120,0.12)',
    borderWidth:1, borderColor:'rgba(32,198,120,0.25)',
    borderRadius:8, paddingHorizontal:9, paddingVertical:4,
  },
  pnlText:    { fontSize:11, fontWeight:'700', color:'#20c678' },
  legendRow:  { flexDirection:'row', gap:10, flexWrap:'wrap' },
  legendItem: { flexDirection:'row', alignItems:'center', gap:4 },
  legendDot:  { width:7, height:7, borderRadius:4 },
  legendSymbol:{ fontSize:11, color:'#6b7fa0', fontWeight:'600' },

  // Action buttons
  actionsRow:      { flexDirection:'row', gap:10 },
  actionBtnOuter:  { flex:1, alignItems:'center', gap:6 },
  actionBtn: {
    width:52, height:52, backgroundColor:'#151c2f',
    borderWidth:1, borderColor:'#1e2a45', borderRadius:16,
    justifyContent:'center', alignItems:'center',
  },
  actionBtnPrimary: {
    backgroundColor:'#1464ff', borderColor:'#1464ff',
    shadowColor:'#1464ff', shadowOffset:{ width:0, height:5 },
    shadowOpacity:0.4, shadowRadius:12, elevation:8,
  },
  actionIcon:        { fontSize:20, color:'#6b7fa0', fontWeight:'700' },
  actionIconPrimary: { color:'#ffffff' },
  actionLabel:       { fontSize:11, color:'#4a5a7a', fontWeight:'600' },
  actionLabelPrimary:{ color:'#5a9fff' },

  // Tabs
  tabPill: {
    flexDirection:'row', marginHorizontal:16, marginTop:24,
    backgroundColor:'#111827', borderWidth:1, borderColor:'#1a2338',
    borderRadius:14, padding:4,
  },
  tabBtn:           { flex:1, paddingVertical:9, borderRadius:11, alignItems:'center' },
  tabBtnActive:     { backgroundColor:'#151c2f', borderWidth:1, borderColor:'rgba(20,100,255,0.35)' },
  tabBtnText:       { fontSize:13, fontWeight:'600', color:'#4a5a7a' },
  tabBtnTextActive: { color:'#5a9fff' },

  list: { paddingHorizontal:16, marginTop:14 },

  // Token Card
  tokenCard: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:'#111827', borderWidth:1, borderColor:'#1a2338',
    borderRadius:18, paddingHorizontal:14, paddingVertical:14,
    marginBottom:10, overflow:'hidden',
  },
  tokenAccentBar: {
    position:'absolute', left:0, top:12, bottom:12,
    width:3, borderRadius:3, opacity:0.8,
  },
  tokenIconWrap: {
    width:46, height:46, borderRadius:14,
    justifyContent:'center', alignItems:'center', marginRight:12,
  },
  tokenIconText: { fontSize:20, fontWeight:'700' },
  tokenMid:      { flex:1 },
  tokenName:     { fontSize:15, fontWeight:'700', color:'#e8edf5' },
  tokenAmount:   { fontSize:12, color:'#4a5a7a', marginTop:2, marginBottom:6 },
  tokenBarTrack: { height:3, borderRadius:2, backgroundColor:'#1a2338', overflow:'hidden', width:'90%' },
  tokenBarFill:  { height:3, borderRadius:2 },
  tokenRight:    { alignItems:'flex-end', marginLeft:10 },
  tokenUsd:      { fontSize:14, fontWeight:'700', color:'#e8edf5', marginBottom:5 },
  changeBadge:   { paddingHorizontal:7, paddingVertical:3, borderRadius:6, borderWidth:1 },
  changeBadgeUp:   { backgroundColor:'rgba(32,198,120,0.12)', borderColor:'rgba(32,198,120,0.2)' },
  changeBadgeDown: { backgroundColor:'rgba(255,80,80,0.12)',  borderColor:'rgba(255,80,80,0.2)'  },
  changeText: { fontSize:11, fontWeight:'600' },

  // Filter chips
  filterRow: { paddingBottom:12, gap:8 },
  filterChip: {
    flexDirection:'row', alignItems:'center', gap:5,
    paddingHorizontal:14, paddingVertical:7,
    backgroundColor:'#151c2f', borderWidth:1, borderColor:'#1e2a45',
    borderRadius:10,
  },
  filterChipActive: {
    backgroundColor:'rgba(20,100,255,0.14)',
    borderColor:'rgba(20,100,255,0.4)',
  },
  filterChipDot:  { fontSize:12, color:'#6b7fa0' },
  filterChipText: { fontSize:12, fontWeight:'600', color:'#6b7fa0' },
  filterChipTextActive: { color:'#5a9fff' },
  txCount: { fontSize:11, color:'#4a5a7a', fontWeight:'500', marginBottom:10 },

  // Transaction group
  groupLabel: {
    fontSize:11, fontWeight:'700', color:'#4a5a7a',
    letterSpacing:0.8, textTransform:'uppercase', marginBottom:8, marginTop:6,
  },
  txCard: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:'#111827', borderWidth:1, borderColor:'#1a2338',
    borderRadius:18, paddingHorizontal:14, paddingVertical:14, marginBottom:10,
  },
  txIconWrap: {
    width:42, height:42, borderRadius:13,
    justifyContent:'center', alignItems:'center', marginRight:12,
  },
  txArrow:  { fontSize:18, fontWeight:'800' },
  txMid:    { flex:1 },
  txName:   { fontSize:14, fontWeight:'700', color:'#e8edf5' },
  txSub:    { fontSize:11, color:'#4a5a7a', marginTop:2 },
  txRight:  { alignItems:'flex-end' },
  txUsd:    { fontSize:14, fontWeight:'700', marginBottom:2 },
  txCrypto: { fontSize:11, color:'#6b7fa0' },
  txTime:   { fontSize:10, color:'#4a5a7a', marginTop:2 },

  // Empty state
  emptyState: { alignItems:'center', paddingVertical:48 },
  emptyIcon:  { fontSize:36, color:'#2a3a5e', marginBottom:12 },
  emptyText:  { fontSize:14, color:'#4a5a7a', fontWeight:'600' },

  // Sheet
  backdrop:   { ...StyleSheet.absoluteFillObject, backgroundColor:'rgba(0,0,0,0.65)' },
  sheetOuter: { flex:1, justifyContent:'flex-end' },
  sheet: {
    backgroundColor:'#0f1623',
    borderTopLeftRadius:28, borderTopRightRadius:28,
    borderWidth:1, borderColor:'#1a2338',
    maxHeight:height * 0.88, paddingBottom:30,
  },
  sheetHandle: {
    width:40, height:4, borderRadius:2, backgroundColor:'#1e2a45',
    alignSelf:'center', marginTop:12, marginBottom:4,
  },
  sheetHeader: {
    flexDirection:'row', alignItems:'center',
    paddingHorizontal:20, paddingVertical:14,
    borderBottomWidth:1, borderBottomColor:'#1a2338',
  },
  sheetBackBtn:  { marginRight:10, padding:4 },
  sheetBackText: { fontSize:18, color:'#6b7fa0', fontWeight:'700' },
  sheetTitle:    { flex:1, fontSize:17, fontWeight:'800', color:'#ffffff', letterSpacing:-0.3 },
  sheetCloseBtn: {
    width:32, height:32, borderRadius:10,
    backgroundColor:'#151c2f', borderWidth:1, borderColor:'#1e2a45',
    justifyContent:'center', alignItems:'center',
  },
  sheetScroll: { paddingHorizontal:18, paddingTop:14, paddingBottom:24 },
  sheetSectionLabel: { fontSize:12, color:'#4a5a7a', fontWeight:'600', letterSpacing:0.5, textTransform:'uppercase', marginBottom:12 },

  // Sheet token rows
  sheetTokenRow: {
    flexDirection:'row', alignItems:'center',
    paddingVertical:12, borderBottomWidth:1, borderBottomColor:'#1a2338',
  },
  sheetTokenRowSelected: { backgroundColor:'rgba(20,100,255,0.06)', borderRadius:12 },
  sheetTokenIcon: {
    width:44, height:44, borderRadius:13,
    justifyContent:'center', alignItems:'center', marginRight:12,
  },
  sheetTokenIconText: { fontSize:20, fontWeight:'700' },
  sheetTokenMid:      { flex:1 },
  sheetTokenName:     { fontSize:15, fontWeight:'700', color:'#e8edf5' },
  sheetTokenBal:      { fontSize:11, color:'#4a5a7a', marginTop:2 },
  sheetTokenRight:    { alignItems:'flex-end' },
  sheetTokenUsd:      { fontSize:14, fontWeight:'700', color:'#e8edf5' },
  sheetTokenChange:   { fontSize:11, fontWeight:'600', marginTop:2 },

  // Selected token pill
  selectedTokenPill: {
    flexDirection:'row', alignItems:'center', gap:10,
    backgroundColor:'#111827', borderWidth:1, borderColor:'#1a2338',
    borderRadius:14, padding:14, marginBottom:20,
  },
  pillIcon: { width:40, height:40, borderRadius:12, justifyContent:'center', alignItems:'center' },
  pillIconText: { fontSize:20, fontWeight:'700' },
  pillName: { flex:1, fontSize:15, fontWeight:'700', color:'#e8edf5' },
  pillBal:  { fontSize:11, color:'#4a5a7a' },

  // Input
  inputLabel: { fontSize:12, color:'#6b7fa0', fontWeight:'600', marginBottom:8, letterSpacing:0.3 },
  inputBox: {
    flexDirection:'row', alignItems:'center',
    backgroundColor:'#0d1321', borderWidth:1.5, borderColor:'#1e2a45',
    borderRadius:14, paddingHorizontal:14, height:52, marginBottom:18,
  },
  input: { flex:1, fontSize:15, color:'#e8edf5', fontWeight:'500' },
  maxBtn: {
    paddingHorizontal:10, paddingVertical:5,
    borderRadius:8, borderWidth:1,
  },
  maxBtnText: { fontSize:11, fontWeight:'800' },

  // Swap to chips
  swapToRow: { flexDirection:'row', gap:8, flexWrap:'wrap', marginBottom:20 },
  swapChip: {
    paddingHorizontal:16, paddingVertical:8,
    borderRadius:10, borderWidth:1,
  },
  swapChipText: { fontSize:13, fontWeight:'700' },

  // Receive box
  receiveBox: { alignItems:'center', paddingVertical:10 },
  receiveTitle: { fontSize:14, color:'#6b7fa0', fontWeight:'600', marginBottom:14 },
  receiveAddressBox: {
    backgroundColor:'#111827', borderWidth:1, borderColor:'#1a2338',
    borderRadius:12, paddingHorizontal:16, paddingVertical:12,
    width:'100%', marginBottom:14,
  },
  receiveAddress: { fontSize:13, color:'#e8edf5', fontWeight:'600', letterSpacing:0.5 },
  copyBtn: {
    paddingHorizontal:24, paddingVertical:12,
    borderRadius:12, borderWidth:1,
  },
  copyBtnText: { fontSize:14, fontWeight:'700' },

  // CTA
  sheetCta: {
    height:52, borderRadius:14,
    justifyContent:'center', alignItems:'center', marginTop:8,
  },
  sheetCtaText: { fontSize:16, fontWeight:'800', color:'#ffffff' },

  // Confirm step
  confirmCenter: { alignItems:'center', paddingVertical:20 },
  confirmBigIcon: {
    width:72, height:72, borderRadius:22,
    justifyContent:'center', alignItems:'center',
    borderWidth:1, marginBottom:14,
  },
  confirmBigIconText: { fontSize:30, fontWeight:'800' },
  confirmHeading: { fontSize:22, fontWeight:'800', color:'#ffffff', marginBottom:4 },
  confirmAmount:  { fontSize:16, color:'#e8edf5', fontWeight:'600', marginBottom:4 },
  confirmSub:     { fontSize:12, color:'#4a5a7a' },
  confirmCard: {
    backgroundColor:'#111827', borderWidth:1, borderColor:'#1a2338',
    borderRadius:16, overflow:'hidden', marginTop:20, marginBottom:20,
  },
  confirmRow: {
    flexDirection:'row', justifyContent:'space-between', alignItems:'center',
    paddingHorizontal:16, paddingVertical:13,
  },
  confirmRowBorder: { borderBottomWidth:1, borderBottomColor:'#1a2338' },
  confirmRowLabel:  { fontSize:13, color:'#6b7fa0', fontWeight:'500' },
  confirmRowValue:  { fontSize:13, fontWeight:'700', color:'#e8edf5' },
  confirmBtns: { flexDirection:'row', gap:10 },
  confirmBack: {
    flex:1, height:48, backgroundColor:'#151c2f',
    borderWidth:1, borderColor:'#1e2a45', borderRadius:13,
    justifyContent:'center', alignItems:'center',
  },
  confirmBackText: { fontSize:14, fontWeight:'700', color:'#b0bcd4' },
  confirmGo: {
    flex:2, height:48, borderRadius:13,
    justifyContent:'center', alignItems:'center',
  },
  confirmGoText: { fontSize:14, fontWeight:'800', color:'#ffffff' },
});