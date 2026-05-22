import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import AssetCard from '../components/AssetCard';
import SparklineChart from '../components/SparklineChart';
import { useUser } from '../context/UserContext';

const { width, height } = Dimensions.get('window');

// ─── Local images (same map as AssetCard) ─────────────────────────────────────
const ICONS = {
  AAPL: require('../image/applelogo.png'),
  BTC:  require('../image/bitcoin.png'),
  ETH:  require('../image/ethereum .png'),
  META: require('../image/meta.png'),
  SOL:  require('../image/solana.png'),
  SP:   require('../image/sp.png'),
};

// ─── SVG Tab Icons ────────────────────────────────────────────────────────────
const IconAll = ({ active }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    {[5,12,19].map(cx => [5,12,19].map(cy => (
      <Circle key={`${cx}${cy}`} cx={cx} cy={cy} r="2" fill={active ? '#5a9fff' : '#4a5a7a'} />
    )))}
  </Svg>
);
const IconCrypto = ({ active }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2L2 7l10 5 10-5-10-5z" stroke={active ? '#5a9fff' : '#4a5a7a'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke={active ? '#5a9fff' : '#4a5a7a'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);
const IconStock = ({ active }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    <Path d="M3 3v18h18" stroke={active ? '#5a9fff' : '#4a5a7a'} strokeWidth="1.8" strokeLinecap="round"/>
    <Path d="M7 16l4-4 4 4 4-6" stroke={active ? '#5a9fff' : '#4a5a7a'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);
const IconETF = ({ active }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke={active ? '#5a9fff' : '#4a5a7a'} strokeWidth="1.8"/>
    <Path d="M12 8v4l3 3" stroke={active ? '#5a9fff' : '#4a5a7a'} strokeWidth="1.8" strokeLinecap="round"/>
  </Svg>
);
const TAB_ICONS = { All: IconAll, Crypto: IconCrypto, Stock: IconStock, ETF: IconETF };

// ─── SVG Notification Bell ────────────────────────────────────────────────────
const IconBell = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke="#8899bb" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M13.73 21a2 2 0 0 1-3.46 0" stroke="#8899bb" strokeWidth="1.8" strokeLinecap="round"/>
  </Svg>
);

// ─── Data ─────────────────────────────────────────────────────────────────────
const INITIAL_ASSETS = [
  { id:'1', type:'Crypto', name:'Bitcoin',  symbol:'BTC',  price:67422.50, rate: 1.18,  icon:'BTC',  iconBg:'rgba(247,160,52,0.15)',  accent:'#f7a034', spark:[60,58,65,62,70,68,75,72,80,78,82,85] },
  { id:'2', type:'Crypto', name:'Ethereum', symbol:'ETH',  price:3482.10,  rate:-2.18,  icon:'ETH',  iconBg:'rgba(140,120,255,0.15)', accent:'#8c78ff', spark:[50,55,52,60,58,65,62,70,68,72,75,78] },
  { id:'3', type:'Stock',  name:'Meta',     symbol:'META', price:482.30,   rate:-1.10,  icon:'META', iconBg:'rgba(66,103,178,0.15)',  accent:'#4267b2', spark:[85,83,80,82,78,75,77,74,72,70,68,71] },
  { id:'4', type:'Crypto', name:'Solana',   symbol:'SOL',  price:148.60,   rate: 4.25,  icon:'SOL',  iconBg:'rgba(153,69,255,0.15)',  accent:'#9945ff', spark:[40,45,48,55,52,60,65,62,70,75,80,85] },
  { id:'5', type:'Stock',  name:'Apple',    symbol:'AAPL', price:221.80,   rate: 0.87,  icon:'AAPL', iconBg:'rgba(100,180,100,0.15)', accent:'#64b464', spark:[70,72,70,74,73,75,74,76,75,77,78,80] },
  { id:'6', type:'ETF',    name:'S&P 500',  symbol:'SPY',  price:541.20,   rate: 0.34,  icon:'SP',   iconBg:'rgba(20,100,255,0.15)',  accent:'#1464ff', spark:[60,61,62,61,63,62,64,63,65,64,66,67] },
];

const TABS = ['All', 'Crypto', 'Stock', 'ETF'];
const PORTFOLIO_SPARK = [40,42,38,45,50,48,55,52,60,58,65,62,70,68,75,73,78,76,82,80,85,83,88,90];

// ─── Trade Modal ──────────────────────────────────────────────────────────────
function TradeModal({ visible, onClose, assets, formatPrice, navigation }) {
  const slideAnim    = useRef(new Animated.Value(height)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const [activeTrade, setActiveTrade] = useState(null);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim,    { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }),
        Animated.timing(backdropAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim,    { toValue: height, duration: 280, useNativeDriver: true }),
        Animated.timing(backdropAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();
      setActiveTrade(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const confirmTrade = () => {
    onClose();
    navigation.navigate('Chart', {
      assetName: activeTrade.asset.name,
      rate:      activeTrade.asset.rate.toFixed(2),
    });
  };

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      {/* Backdrop */}
      <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
      </Animated.View>

      {/* Sheet */}
      <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.sheetHandle} />

        {/* Header */}
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>
            {activeTrade
              ? `${activeTrade.side === 'buy' ? 'Buy' : 'Sell'} ${activeTrade.asset.name}`
              : 'Trade Markets'}
          </Text>
          <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose} activeOpacity={0.7}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
              <Path d="M18 6L6 18M6 6l12 12" stroke="#6b7fa0" strokeWidth="2" strokeLinecap="round"/>
            </Svg>
          </TouchableOpacity>
        </View>

        {!activeTrade ? (
          // ── Asset list ──
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetScroll}>
            {assets.map((asset) => {
              const isUp = asset.rate >= 0;
              return (
                <View key={asset.id} style={styles.tradeRow}>
                  {/* Real image icon */}
                  <View style={[styles.tradeIconWrap, { backgroundColor: asset.iconBg }]}>
                    {ICONS[asset.icon] ? (
                      <Image
                        source={ICONS[asset.icon]}
                        style={styles.tradeIconImg}
                        resizeMode="contain"
                      />
                    ) : (
                      <Text style={[styles.tradeIconText, { color: asset.accent }]}>{asset.icon}</Text>
                    )}
                  </View>

                  <View style={styles.tradeMid}>
                    <Text style={styles.tradeName}>{asset.name}</Text>
                    <Text style={styles.tradePrice}>{formatPrice(asset.price)}</Text>
                  </View>

                  {/* Rate badge */}
                  <View style={[styles.tradeRate, isUp ? styles.tradeRateUp : styles.tradeRateDown]}>
                    <Text style={[styles.tradeRateText, { color: isUp ? '#20c678' : '#ff5050' }]}>
                      {isUp ? '▲' : '▼'} {Math.abs(asset.rate).toFixed(2)}%
                    </Text>
                  </View>

                  {/* Buy / Sell */}
                  <View style={styles.tradeBtns}>
                    <TouchableOpacity style={styles.buyBtn} onPress={() => setActiveTrade({ asset, side:'buy' })} activeOpacity={0.75}>
                      <Text style={styles.buyBtnText}>Buy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.sellBtn} onPress={() => setActiveTrade({ asset, side:'sell' })} activeOpacity={0.75}>
                      <Text style={styles.sellBtnText}>Sell</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        ) : (
          // ── Confirm panel ──
          <View style={styles.confirmPanel}>
            {/* Real image in confirm */}
            <View style={[styles.confirmIconWrap, { backgroundColor: activeTrade.asset.iconBg }]}>
              {ICONS[activeTrade.asset.icon] ? (
                <Image
                  source={ICONS[activeTrade.asset.icon]}
                  style={styles.confirmIconImg}
                  resizeMode="contain"
                />
              ) : (
                <Text style={[styles.confirmIconText, { color: activeTrade.asset.accent }]}>
                  {activeTrade.asset.icon}
                </Text>
              )}
            </View>

            <Text style={styles.confirmAsset}>{activeTrade.asset.name}</Text>
            <Text style={styles.confirmPrice}>{formatPrice(activeTrade.asset.price)}</Text>

            {/* Side indicator pill */}
            <View style={[
              styles.confirmSidePill,
              activeTrade.side === 'buy' ? styles.confirmSidePillBuy : styles.confirmSidePillSell,
            ]}>
              <Text style={[
                styles.confirmSideText,
                { color: activeTrade.side === 'buy' ? '#20c678' : '#ff5050' },
              ]}>
                {activeTrade.side === 'buy' ? '↓ Buy Order' : '↑ Sell Order'}
              </Text>
            </View>

            <View style={styles.confirmDetails}>
              {[
                { label:'Symbol', value: activeTrade.asset.symbol },
                { label:'Type',   value: activeTrade.asset.type   },
                { label:'Rate',   value: `${activeTrade.asset.rate >= 0 ? '+' : ''}${activeTrade.asset.rate.toFixed(2)}%` },
                { label:'Price',  value: formatPrice(activeTrade.asset.price) },
              ].map((r, i, arr) => (
                <View key={r.label} style={[
                  styles.confirmRow,
                  i < arr.length - 1 && styles.confirmRowBorder,
                ]}>
                  <Text style={styles.confirmRowLabel}>{r.label}</Text>
                  <Text style={styles.confirmRowValue}>{r.value}</Text>
                </View>
              ))}
            </View>

            <View style={styles.confirmActions}>
              <TouchableOpacity style={styles.confirmBack} onPress={() => setActiveTrade(null)} activeOpacity={0.7}>
                <Text style={styles.confirmBackText}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmGo, { backgroundColor: activeTrade.side === 'buy' ? '#20c678' : '#ff5050' }]}
                onPress={confirmTrade}
                activeOpacity={0.8}
              >
                <Text style={styles.confirmGoText}>
                  {activeTrade.side === 'buy' ? 'Confirm Buy →' : 'Confirm Sell →'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Animated.View>
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function HomeScreen({ navigation }) {
  const { user }   = useUser();
  const [activeTab,     setActiveTab]     = useState('All');
  const [assets,        setAssets]        = useState(INITIAL_ASSETS);
  const [tradeVisible,  setTradeVisible]  = useState(false);

  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Compute portfolio totals from live asset prices
  const totalPortfolio = assets.reduce((sum, a) => sum + a.price, 0);
  const formatPortfolio = (n) => {
    const parts = n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split('.');
    return { whole: '$' + parts[0], dec: '.' + parts[1] };
  };
  const portfolio = formatPortfolio(totalPortfolio);

  // Overall portfolio change — average of all asset rates
  const avgRate    = assets.reduce((s, a) => s + a.rate, 0) / assets.length;
  const isPortUp   = avgRate >= 0;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,   duration: 800, useNativeDriver: true }),
      ])
    ).start();

    const ticker = setInterval(() => {
      setAssets(prev => prev.map(a => {
        const change   = (Math.random() - 0.49) * 0.05;
        const newPrice = a.price * (1 + change);
        const newRate  = a.rate + (Math.random() - 0.49) * 0.1;
        const newSpark = [...a.spark.slice(1), a.spark[a.spark.length - 1] + (Math.random() - 0.45) * 5];
        return { ...a, price: newPrice, rate: newRate, spark: newSpark };
      }));
    }, 3500);

    return () => clearInterval(ticker);
  }, [fadeAnim, slideAnim, pulseAnim]);

  const filteredAssets = activeTab === 'All' ? assets : assets.filter(a => a.type === activeTab);

  const formatPrice = (price) => {
    if (price >= 1000) return '$' + price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return '$' + price.toFixed(2);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b0f1a" />

      <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingName}>Hi, {user?.name} 👋</Text>
            <Text style={styles.greetingSub}>Welcome back to CoinUp</Text>
          </View>
          <View style={styles.headerRight}>
            {/* Live badge */}
            <View style={styles.liveBadge}>
              <Animated.View style={[styles.liveDot, { opacity: pulseAnim }]} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
            {/* Bell icon (SVG instead of emoji) */}
            <TouchableOpacity style={styles.notifBtn} activeOpacity={0.7}>
              <IconBell />
              <View style={styles.notifDot} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

          {/* ── Portfolio Card — live values ── */}
          <View style={styles.portfolioCard}>
            <View style={styles.portfolioTopLine} />

            <View style={styles.portLabelRow}>
              <Text style={styles.portLabel}>Portfolio Value</Text>
              {/* Trend pill colour matches portfolio direction */}
              <View style={[styles.trendPill, isPortUp ? styles.trendPillUp : styles.trendPillDown]}>
                <Text style={[styles.trendPillText, { color: isPortUp ? '#5a9fff' : '#ff7070' }]}>
                  {isPortUp ? '↗' : '↘'}  {isPortUp ? '+' : ''}{avgRate.toFixed(2)}%
                </Text>
              </View>
            </View>

            {/* Live portfolio total */}
            <View style={styles.balanceRow}>
              <Text style={styles.balanceMain}>{portfolio.whole}</Text>
              <Text style={styles.balanceDec}>{portfolio.dec}</Text>
            </View>

            {/* Live P&L badge */}
            <View style={styles.pnlRow}>
              <View style={[styles.pnlBadge, isPortUp ? styles.pnlBadgeUp : styles.pnlBadgeDown]}>
                <Text style={[styles.pnlText, { color: isPortUp ? '#20c678' : '#ff5050' }]}>
                  {isPortUp ? '▲' : '▼'}  {isPortUp ? '+' : ''}{avgRate.toFixed(2)}% today
                </Text>
              </View>
            </View>

            <View style={styles.sparkWrap}>
              <SparklineChart
                data={PORTFOLIO_SPARK}
                color={isPortUp ? '#20c678' : '#ff5050'}
                width={width - 64}
                height={48}
                filled
              />
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.btnDeposit} activeOpacity={0.7}>
                <Text style={styles.btnDepositText}>Deposit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnTrade}
                activeOpacity={0.85}
                onPress={() => setTradeVisible(true)}
              >
                <Text style={styles.btnTradeText}>Trade  ↗</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Tabs ── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll} contentContainerStyle={styles.tabContent}>
            {TABS.map(tab => {
              const active   = activeTab === tab;
              const IconComp = TAB_ICONS[tab];
              return (
                <TouchableOpacity
                  key={tab}
                  style={[styles.tab, active && styles.tabActive]}
                  onPress={() => setActiveTab(tab)}
                  activeOpacity={0.7}
                >
                  <IconComp active={active} />
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab}</Text>
                  {active && <View style={styles.tabActiveDot} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* ── Section Header ── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Explore Markets</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{filteredAssets.length} assets</Text>
            </View>
          </View>

          {/* ── Asset List ── */}
          <View style={styles.assetList}>
            {filteredAssets.map((asset, index) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                index={index}
                formatPrice={formatPrice}
                onPress={() => navigation.navigate('Chart', {
                  assetName: asset.name,
                  rate:      asset.rate.toFixed(2),
                })}
              />
            ))}
          </View>

        </ScrollView>
      </Animated.View>

      {/* ── Trade Modal ── */}
      <TradeModal
        visible={tradeVisible}
        onClose={() => setTradeVisible(false)}
        assets={assets}
        formatPrice={formatPrice}
        navigation={navigation}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea:      { flex: 1, backgroundColor: '#0b0f1a' },
  container:     { flex: 1, backgroundColor: '#0b0f1a' },
  scrollContent: { paddingBottom: 100 },

  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 10, paddingBottom: 4,
  },
  greetingName: { fontSize: 20, fontWeight: '700', color: '#ffffff', letterSpacing: -0.3 },
  greetingSub:  { fontSize: 13, color: '#6b7fa0', marginTop: 2 },
  headerRight:  { flexDirection: 'row', alignItems: 'center', gap: 10 },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(32,198,120,0.1)',
    borderWidth: 1, borderColor: 'rgba(32,198,120,0.2)',
    borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4,
  },
  liveDot:  { width: 5, height: 5, borderRadius: 3, backgroundColor: '#20c678' },
  liveText: { fontSize: 10, fontWeight: '700', color: '#20c678', letterSpacing: 0.5 },
  notifBtn: {
    width: 42, height: 42, backgroundColor: '#151c2f',
    borderWidth: 1, borderColor: '#1e2a45', borderRadius: 13,
    justifyContent: 'center', alignItems: 'center', position: 'relative',
  },
  notifDot: {
    width: 8, height: 8, backgroundColor: '#1464ff', borderRadius: 4,
    position: 'absolute', top: 8, right: 8,
    borderWidth: 1.5, borderColor: '#0b0f1a',
  },

  // Portfolio card
  portfolioCard: {
    marginHorizontal: 16, marginTop: 18,
    backgroundColor: '#131929', borderWidth: 1, borderColor: '#1e2a45',
    borderRadius: 22, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 18,
    overflow: 'hidden',
  },
  portfolioTopLine: {
    position: 'absolute', top: 0, left: 40, right: 40,
    height: 1, backgroundColor: 'rgba(20,100,255,0.5)',
  },
  portLabelRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  portLabel: { fontSize: 13, color: '#6b7fa0', fontWeight: '600', letterSpacing: 0.5 },
  trendPill: {
    borderWidth: 1, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  trendPillUp:   { backgroundColor: 'rgba(20,100,255,0.15)', borderColor: 'rgba(20,100,255,0.3)' },
  trendPillDown: { backgroundColor: 'rgba(255,80,80,0.12)',  borderColor: 'rgba(255,80,80,0.3)'  },
  trendPillText: { fontSize: 11, fontWeight: '600' },
  balanceRow:    { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 6 },
  balanceMain:   { fontSize: 34, fontWeight: '800', color: '#ffffff', letterSpacing: -1 },
  balanceDec:    { fontSize: 22, fontWeight: '600', color: '#4a5a7a', marginBottom: 3 },
  pnlRow:        { marginBottom: 16 },
  pnlBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1, borderRadius: 7,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  pnlBadgeUp:   { backgroundColor: 'rgba(32,198,120,0.12)', borderColor: 'rgba(32,198,120,0.25)' },
  pnlBadgeDown: { backgroundColor: 'rgba(255,80,80,0.12)',  borderColor: 'rgba(255,80,80,0.25)'  },
  pnlText:   { fontSize: 12, fontWeight: '600' },
  sparkWrap: { marginBottom: 18 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  btnDeposit: {
    flex: 1, height: 46, backgroundColor: '#151c2f',
    borderWidth: 1, borderColor: '#1e2a45', borderRadius: 13,
    justifyContent: 'center', alignItems: 'center',
  },
  btnDepositText: { fontSize: 15, fontWeight: '700', color: '#b0bcd4' },
  btnTrade: {
    flex: 1, height: 46, backgroundColor: '#1464ff', borderRadius: 13,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#1464ff', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  btnTradeText: { fontSize: 15, fontWeight: '700', color: '#ffffff' },

  // Tabs
  tabScroll:  { marginTop: 22 },
  tabContent: { paddingHorizontal: 16, gap: 8 },
  tab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 12, backgroundColor: '#151c2f',
    borderWidth: 1, borderColor: '#1e2a45',
    marginRight: 8, position: 'relative',
  },
  tabActive:     { backgroundColor: 'rgba(20,100,255,0.12)', borderColor: 'rgba(20,100,255,0.4)' },
  tabText:       { fontSize: 13, fontWeight: '600', color: '#6b7fa0' },
  tabTextActive: { color: '#5a9fff' },
  tabActiveDot: {
    position: 'absolute', bottom: -1, left: '50%',
    width: 4, height: 4, borderRadius: 2, backgroundColor: '#1464ff',
    transform: [{ translateX: -2 }],
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 22, paddingBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
  countBadge: {
    backgroundColor: '#151c2f', borderWidth: 1, borderColor: '#1e2a45',
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4,
  },
  countText:  { fontSize: 11, fontWeight: '600', color: '#4a5a7a' },
  assetList:  { paddingHorizontal: 16 },

  // Trade Modal
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.65)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#0f1623',
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    borderWidth: 1, borderColor: '#1a2338',
    maxHeight: height * 0.82, paddingBottom: 30,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: '#1e2a45', alignSelf: 'center',
    marginTop: 12, marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: '#1a2338',
  },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: '#ffffff', letterSpacing: -0.3 },
  sheetCloseBtn: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: '#151c2f', borderWidth: 1, borderColor: '#1e2a45',
    justifyContent: 'center', alignItems: 'center',
  },
  sheetScroll: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 20 },

  // Trade rows
  tradeRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 2,
    borderBottomWidth: 1, borderBottomColor: '#1a2338',
  },
  tradeIconWrap: {
    width: 42, height: 42, borderRadius: 13,
    justifyContent: 'center', alignItems: 'center', marginRight: 10,
  },
  tradeIconImg:  { width: 26, height: 26 },
  tradeIconText: { fontSize: 11, fontWeight: '800' },
  tradeMid:      { flex: 1 },
  tradeName:     { fontSize: 14, fontWeight: '700', color: '#e8edf5' },
  tradePrice:    { fontSize: 12, color: '#4a5a7a', marginTop: 1 },
  tradeRate: {
    paddingHorizontal: 7, paddingVertical: 3,
    borderRadius: 6, borderWidth: 1, marginRight: 10,
  },
  tradeRateUp:   { backgroundColor: 'rgba(32,198,120,0.1)', borderColor: 'rgba(32,198,120,0.2)' },
  tradeRateDown: { backgroundColor: 'rgba(255,80,80,0.1)',  borderColor: 'rgba(255,80,80,0.2)'  },
  tradeRateText: { fontSize: 11, fontWeight: '600' },
  tradeBtns:     { flexDirection: 'row', gap: 6 },
  buyBtn: {
    paddingHorizontal: 14, paddingVertical: 7,
    backgroundColor: 'rgba(32,198,120,0.15)',
    borderWidth: 1, borderColor: 'rgba(32,198,120,0.3)', borderRadius: 9,
  },
  buyBtnText:  { fontSize: 12, fontWeight: '700', color: '#20c678' },
  sellBtn: {
    paddingHorizontal: 14, paddingVertical: 7,
    backgroundColor: 'rgba(255,80,80,0.12)',
    borderWidth: 1, borderColor: 'rgba(255,80,80,0.25)', borderRadius: 9,
  },
  sellBtnText: { fontSize: 12, fontWeight: '700', color: '#ff5050' },

  // Confirm panel
  confirmPanel: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 28, paddingBottom: 10 },
  confirmIconWrap: {
    width: 72, height: 72, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center', marginBottom: 14,
  },
  confirmIconImg:  { width: 44, height: 44 },
  confirmIconText: { fontSize: 22, fontWeight: '800' },
  confirmAsset:    { fontSize: 22, fontWeight: '800', color: '#ffffff', marginBottom: 4 },
  confirmPrice:    { fontSize: 16, color: '#6b7fa0', fontWeight: '600', marginBottom: 12 },
  confirmSidePill: {
    paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 10, borderWidth: 1, marginBottom: 20,
  },
  confirmSidePillBuy:  { backgroundColor: 'rgba(32,198,120,0.12)', borderColor: 'rgba(32,198,120,0.3)' },
  confirmSidePillSell: { backgroundColor: 'rgba(255,80,80,0.12)',  borderColor: 'rgba(255,80,80,0.3)'  },
  confirmSideText: { fontSize: 13, fontWeight: '700' },
  confirmDetails: {
    width: '100%', backgroundColor: '#111827',
    borderWidth: 1, borderColor: '#1a2338',
    borderRadius: 16, overflow: 'hidden', marginBottom: 24,
  },
  confirmRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 13,
  },
  confirmRowBorder:  { borderBottomWidth: 1, borderBottomColor: '#1a2338' },
  confirmRowLabel:   { fontSize: 13, color: '#6b7fa0', fontWeight: '500' },
  confirmRowValue:   { fontSize: 14, fontWeight: '700', color: '#e8edf5' },
  confirmActions:    { flexDirection: 'row', gap: 10, width: '100%' },
  confirmBack: {
    flex: 1, height: 48, backgroundColor: '#151c2f',
    borderWidth: 1, borderColor: '#1e2a45',
    borderRadius: 13, justifyContent: 'center', alignItems: 'center',
  },
  confirmBackText: { fontSize: 14, fontWeight: '700', color: '#b0bcd4' },
  confirmGo: {
    flex: 2, height: 48, borderRadius: 13,
    justifyContent: 'center', alignItems: 'center',
  },
  confirmGoText: { fontSize: 14, fontWeight: '800', color: '#ffffff' },
});