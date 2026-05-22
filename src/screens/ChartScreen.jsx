import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  Animated,
  StatusBar,
} from 'react-native';
import { processColor } from 'react-native';
import { LineChart } from 'react-native-charts-wrapper';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Polygon } from 'react-native-svg';

const { width } = Dimensions.get('window');

// ─── Data ─────────────────────────────────────────────────────────────────────

// ─── Per-asset base prices ────────────────────────────────────────────────────
// Realistic base prices per symbol — used to generate dynamic chart + order book
const ASSET_BASE = {
  Bitcoin:  67422,
  Ethereum: 3482,
  Meta:     482,
  Solana:   148,
  Apple:    221,
  'S&P 500':541,
};

const DEFAULT_BASE = 100; // fallback for unknown assets

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Seed a pseudo-random number from a string so the same asset always
// produces the same "random-looking" data within a session
function seededRand(seed, i) {
  const x = Math.sin(seed * 9301 + i * 49297 + 233) * 1000;
  return x - Math.floor(x); // 0..1
}

function hashStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) & 0xffff;
  return h;
}

// Generate 12 chart points around a base price with realistic volatility
function makeChartPoints(base, volatility, seed) {
  const points = [];
  let current = base * (0.97 + seededRand(seed, 0) * 0.06);
  for (let i = 0; i < 12; i++) {
    const change = (seededRand(seed, i + 1) - 0.48) * volatility * current;
    current = Math.max(current + change, base * 0.5);
    points.push(Math.round(current * 100) / 100);
  }
  return points;
}

// Volatility per range — higher range = bigger swings
const VOLATILITY = { '1H':0.003, '1D':0.008, '1W':0.018, '1M':0.030, '1Y':0.060 };

// Build the full CHART_DATA and PRICE_MAP for a given asset name
function buildAssetData(assetName) {
  const base    = ASSET_BASE[assetName] || DEFAULT_BASE;
  const seed    = hashStr(assetName);
  const fmt     = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  const chartData = {};
  const priceMap  = {};

  ['1H','1D','1W','1M','1Y'].forEach((range, ri) => {
    const vol    = VOLATILITY[range];
    const points = makeChartPoints(base, vol, seed + ri * 7);
    const high   = Math.max(...points);
    const low    = Math.min(...points);
    const open   = points[0];
    const close  = points[points.length - 1];

    chartData[range] = points;
    priceMap[range]  = {
      current: fmt(close),
      open:    fmt(open),
      high:    fmt(high),
      low:     fmt(low),
    };
  });

  return { chartData, priceMap };
}

// Build order book rows around a base price
function buildOrderBook(assetName) {
  const base = ASSET_BASE[assetName] || DEFAULT_BASE;
  const seed = hashStr(assetName + 'ob');
  const fmt  = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const fmtSize = (n, isLarge) =>
    isLarge ? n.toFixed(1) : n.toFixed(3);

  const isLarge = base > 1000; // BTC/ETH use small sizes, others use larger

  const asks = Array.from({ length: 4 }, (_, i) => {
    const price  = base * (1 + (0.001 + seededRand(seed, i) * 0.003) * (i + 1));
    const size   = isLarge
      ? 0.05 + seededRand(seed, i + 10) * 0.5
      : 1 + seededRand(seed, i + 10) * 20;
    const total  = price * size;
    return {
      price: fmt(price),
      size:  fmtSize(size, !isLarge),
      total: fmt(total),
    };
  });

  const bids = Array.from({ length: 4 }, (_, i) => {
    const price  = base * (1 - (0.001 + seededRand(seed, i + 20) * 0.003) * (i + 1));
    const size   = isLarge
      ? 0.05 + seededRand(seed, i + 30) * 0.5
      : 1 + seededRand(seed, i + 30) * 20;
    const total  = price * size;
    return {
      price: fmt(price),
      size:  fmtSize(size, !isLarge),
      total: fmt(total),
    };
  });

  return { asks, bids };
}

// ─── Static config ────────────────────────────────────────────────────────────

const X_LABELS = {
  '1H': ['0m','5m','10m','15m','20m','25m','30m','35m','40m','45m','50m','55m'],
  '1D': ['1AM','3AM','5AM','7AM','9AM','11AM','1PM','3PM','5PM','7PM','9PM','11PM'],
  '1W': ['Mon','Tue','Wed','Thu','Fri','Sat','Sun','—','—','—','—','—'],
  '1M': ['W1','W2','W3','W4','—','—','—','—','—','—','—','—'],
  '1Y': ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
};

const RANGES   = ['1H','1D','1W','1M','1Y'];
const BOT_TABS = ['Chart','Order Book','Info'];

// ─── SVG Icons (matching HomeScreen / StackNavigator style) ───────────────────

const IconStar = ({ filled, s = 22 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill={filled ? '#f7a034' : 'none'}>
    <Polygon
      points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
      stroke={filled ? '#f7a034' : '#4a5a7a'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const IconTrendUp = ({ s = 14 }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
    <Path d="M23 6L13.5 15.5 8.5 10.5 1 18" stroke="#20c678" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <Path d="M17 6h6v6" stroke="#20c678" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

// ─── Press Button (spring scale — same as HomeScreen trade button) ─────────────

function PressBtn({ style, onPress, children }) {
  const scale = useRef(new Animated.Value(1)).current;
  const pi = () => Animated.spring(scale, { toValue: 0.96, useNativeDriver: true }).start();
  const po = () => Animated.spring(scale, { toValue: 1,    useNativeDriver: true }).start();
  return (
    <TouchableOpacity onPress={onPress} onPressIn={pi} onPressOut={po} activeOpacity={1}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </TouchableOpacity>
  );
}

// ─── Order Book ───────────────────────────────────────────────────────────────

function OrderBook({ asks, bids }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const maxTotal = Math.max(...[...asks,...bids].map(r => parseFloat(r.total.replace(/[$,]/g,''))));

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      {/* Header row */}
      <View style={styles.obHeaderRow}>
        {['Price (USD)','Size (BTC)','Total'].map(h => (
          <Text key={h} style={styles.obHeaderText}>{h}</Text>
        ))}
      </View>

      {/* Asks */}
      {asks.map((row, i) => {
        const pct = (parseFloat(row.total.replace(/[$,]/g,'')) / maxTotal) * 100;
        return (
          <View key={i} style={styles.obRow}>
            <View style={[styles.obBar, { width:`${pct}%`, backgroundColor:'rgba(255,80,80,0.08)' }]}/>
            <Text style={[styles.obPrice, { color:'#ff5050' }]}>{row.price}</Text>
            <Text style={styles.obSize}>{row.size}</Text>
            <Text style={styles.obTotal}>{row.total}</Text>
          </View>
        );
      })}

      {/* Spread */}
      <View style={styles.obSpread}>
        <Text style={styles.obSpreadText}>Spread  $50.00  (0.07%)</Text>
      </View>

      {/* Bids */}
      {bids.map((row, i) => {
        const pct = (parseFloat(row.total.replace(/[$,]/g,'')) / maxTotal) * 100;
        return (
          <View key={i} style={styles.obRow}>
            <View style={[styles.obBar, { width:`${pct}%`, backgroundColor:'rgba(32,198,120,0.08)' }]}/>
            <Text style={[styles.obPrice, { color:'#20c678' }]}>{row.price}</Text>
            <Text style={styles.obSize}>{row.size}</Text>
            <Text style={styles.obTotal}>{row.total}</Text>
          </View>
        );
      })}
    </Animated.View>
  );
}

// ─── Info Tab ─────────────────────────────────────────────────────────────────

function InfoTab({ assetName }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const INFO_DB = {
    Bitcoin:  { cap:'$1.32T',  supply:'19.65M BTC',  maxSupply:'21M BTC',   volume:'$38.4B', ath:'$73,737', atl:'$67.81',  rank:'#1'  },
    Ethereum: { cap:'$419B',   supply:'120.2M ETH',  maxSupply:'Unlimited', volume:'$18.2B', ath:'$4,878',  atl:'$0.43',   rank:'#2'  },
    Meta:     { cap:'$1.22T',  supply:'2.54B shares',maxSupply:'—',         volume:'$22.1B', ath:'$568.28', atl:'$88.09',  rank:'#5'  },
    Solana:   { cap:'$68.4B',  supply:'462M SOL',    maxSupply:'Unlimited', volume:'$3.8B',  ath:'$259.96', atl:'$0.50',   rank:'#5'  },
    Apple:    { cap:'$3.36T',  supply:'15.2B shares',maxSupply:'—',         volume:'$72.5B', ath:'$237.23', atl:'$0.51',   rank:'#1'  },
    'S&P 500':{ cap:'$43.6T',  supply:'—',           maxSupply:'—',         volume:'$380B',  ath:'$6,099',  atl:'$107.53', rank:'ETF' },
  };
  const info = INFO_DB[assetName] || INFO_DB['Bitcoin'];
  const rows = [
    { label:'Market Cap',    value: info.cap       },
    { label:'Circulating',   value: info.supply    },
    { label:'Max Supply',    value: info.maxSupply },
    { label:'24h Volume',    value: info.volume    },
    { label:'All-Time High', value: info.ath       },
    { label:'All-Time Low',  value: info.atl       },
    { label:'Rank',          value: info.rank      },
  ];

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <Text style={styles.infoDesc}>
        {assetName} is the world's first and largest cryptocurrency by market capitalisation.
        It operates on a decentralised peer-to-peer network secured by proof-of-work consensus.
      </Text>
      <View style={styles.infoCard}>
        {rows.map((r, i) => (
          <View key={r.label} style={[styles.infoRow, i < rows.length - 1 && styles.infoRowBorder]}>
            <Text style={styles.infoLabel}>{r.label}</Text>
            <Text style={styles.infoValue}>{r.value}</Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

// ─── Chart Details (Technical Indicators) ────────────────────────────────────

function ChartDetails() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const indicators = [
    { label:'RSI (14)',  value:'62.4',    signal:'Neutral', color:'#f7a034' },
    { label:'MACD',      value:'+124.2',  signal:'Bullish', color:'#20c678' },
    { label:'MA (50)',   value:'$64,100', signal:'Above',   color:'#20c678' },
    { label:'MA (200)',  value:'$52,800', signal:'Above',   color:'#20c678' },
  ];

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <Text style={styles.subSectionTitle}>Technical Indicators</Text>
      <View style={styles.indicatorCard}>
        {indicators.map((ind, i) => (
          <View key={ind.label} style={[styles.indicatorRow, i < indicators.length - 1 && styles.indicatorBorder]}>
            <Text style={styles.indicatorLabel}>{ind.label}</Text>
            <Text style={styles.indicatorValue}>{ind.value}</Text>
            <View style={[styles.signalBadge, {
              backgroundColor: ind.color + '20',
              borderColor:     ind.color + '50',
            }]}>
              <Text style={[styles.signalText, { color: ind.color }]}>{ind.signal}</Text>
            </View>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function ChartScreen({ route }) {
  const assetName = route?.params?.assetName || 'Bitcoin';
  const rateRaw   = route?.params?.rate;
  const rate      = rateRaw !== undefined ? Number(rateRaw) : null;

  const [activeRange, setActiveRange] = useState('1D');
  const [activeTab,   setActiveTab]   = useState('Chart');
  const [watchlisted, setWatchlisted] = useState(false);

  // Build dynamic data for this specific asset — recalculated once per asset
  const { chartData: CHART_DATA, priceMap: PRICE_MAP } = React.useMemo(
    () => buildAssetData(assetName),
    [assetName]
  );
  const { asks: ASKS, bids: BIDS } = React.useMemo(
    () => buildOrderBook(assetName),
    [assetName]
  );

  const priceInfo = PRICE_MAP[activeRange];

  // isUp driven entirely by the rate passed from HomeScreen
  // so graph colour + pill colour always match the asset card the user tapped
  const isUp      = rate !== null ? rate >= 0 : true;
  const lineColor = isUp ? '#20c678' : '#ff5050';

  // Format the change string from the real rate value
  const changeStr = rate !== null
    ? (isUp ? '+' : '') + Number(rate).toFixed(2) + '%'
    : '—';

  // Flip chart data for red (down) assets so the line visually goes downward
  const rawData     = CHART_DATA[activeRange];
  const flippedData = isUp
    ? rawData
    : rawData.map(v => {
        const max = Math.max(...rawData);
        const min = Math.min(...rawData);
        return max + min - v; // mirror vertically
      });
  // const chartValues = flippedData.map((y, x) => ({ x, y }));
const chartValues = flippedData.map((y, x) => ({ 
  x, 
  y,
  // This forces standard US currency formatting on the native tooltip
  marker: new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD' 
  }).format(y)
}));
  // fade price on range change
  const priceFade = useRef(new Animated.Value(1)).current;
  const prevRange = useRef(activeRange);
  useEffect(() => {
    if (prevRange.current !== activeRange) {
      Animated.sequence([
        Animated.timing(priceFade, { toValue: 0, duration: 120, useNativeDriver: true }),
        Animated.timing(priceFade, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
      prevRange.current = activeRange;
    }
  }, [activeRange, priceFade]);

  const chartData = {
    dataSets: [{
      values: chartValues,
      label:  assetName,
      config: {
        color:                   processColor(lineColor),
        lineWidth:               2,
        drawValues:              false,
        fillColor:               processColor(lineColor),
        fillAlpha:               35,
        drawFilled:              true,
        mode:                    'CUBIC_BEZIER',
        highlightColor:          processColor(lineColor),
        highlightLineWidth:      1,
        drawHighlightIndicators: true,
        drawCircles:             true,
      },
    }],
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b0f1a" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        bounces={false}
      >

        {/* ── Price Hero ── */}
        <Animated.View style={[styles.priceHero, { opacity: priceFade }]}>
          <View>
            <Text style={styles.heroPrice}>{priceInfo.current}</Text>
            <View style={styles.heroMeta}>
              {/* matches HomeScreen trendPill style */}
              <View style={[styles.trendPill, isUp ? styles.trendPillUp : styles.trendPillDown]}>
                {isUp && <IconTrendUp s={12} />}
                <Text style={[styles.trendPillText, { color: lineColor }]}>
                  {isUp ? '' : '▼ '}{changeStr}
                </Text>
              </View>
              <Text style={styles.heroRange}>· {activeRange}</Text>
            </View>
          </View>

          {/* Watchlist — matches HomeScreen notifBtn style */}
          <TouchableOpacity
            style={[styles.iconBtn, watchlisted && styles.iconBtnActive]}
            onPress={() => setWatchlisted(v => !v)}
            activeOpacity={0.75}
          >
            <IconStar filled={watchlisted} s={20} />
          </TouchableOpacity>
        </Animated.View>

        {/* ── Chart Card ── matches HomeScreen portfolioCard ── */}
        <View style={styles.chartCard}>
          <View style={styles.chartCardTopLine} />
          <LineChart
            style={styles.chart}
            data={chartData}
            xAxis={{
              enabled:            true,
              valueFormatter:     X_LABELS[activeRange],
              granularityEnabled: true,
              granularity:        1,
              position:           'BOTTOM',
              drawGridLines:      false,
              drawAxisLine:       false,
              textColor:          processColor('#4a5a7a'),
              textSize:           10,
            }}
            yAxis={{
              left: { enabled: false },
              right: {
                enabled:        true,
                drawGridLines:  true,
                gridColor:      processColor('#1a2338'),
                gridLineWidth:  1,
                textColor:      processColor('#4a5a7a'),
                textSize:       10,
                drawAxisLine:   false,
                valueFormatter: 'largeValue',
              },
            }}
            legend={{ enabled: false }}
            marker={{
              enabled:     true,
              markerColor: processColor(lineColor),
              textColor:   processColor('#ffffff'),
              textSize:    12,
              digits:      1
              // valueFormatter: '#.00',
            }}
            animation={{ durationX: 0, durationY: 500, easingY: 'EaseInOutQuart' }}
            drawGridBackground={false}
            drawBorders={false}
            touchEnabled={true}
            dragEnabled={true}
            scaleEnabled={true}
            pinchZoom={false}
            doubleTapToZoomEnabled={false}
            highlightPerTapEnabled={true}
            highlightPerDragEnabled={true}
            chartDescription={{ text: '' }}
          />
        </View>

        {/* ── Range Buttons — matches HomeScreen tab style ── */}
        <View style={styles.rangeRow}>
          {RANGES.map(r => (
            <PressBtn
              key={r}
              style={[styles.rangeBtn, activeRange === r && styles.rangeBtnActive]}
              onPress={() => setActiveRange(r)}
            >
              <Text style={[styles.rangeText, activeRange === r && styles.rangeTextActive]}>{r}</Text>
            </PressBtn>
          ))}
        </View>

        {/* ── Stats — matches HomeScreen pnlBadge style ── */}
        <Animated.View style={[styles.statsRow, { opacity: priceFade }]}>
          {[
            { label:'Open',   value: priceInfo.open  },
            { label:'High',   value: priceInfo.high  },
            { label:'Low',    value: priceInfo.low   },
            { label:'Volume', value: '$2.1B'         },
          ].map(s => (
            <View key={s.label} style={styles.statCard}>
              <Text style={styles.statLabel}>{s.label}</Text>
              <Text style={[
                styles.statValue,
                s.label === 'High' && { color: '#20c678' },
                s.label === 'Low'  && { color: '#ff5050' },
              ]}>{s.value}</Text>
            </View>
          ))}
        </Animated.View>

        {/* ── Bottom Tabs ── */}
        <View style={styles.bottomTabRow}>
          {BOT_TABS.map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.bottomTab, activeTab === t && styles.bottomTabActive]}
              onPress={() => setActiveTab(t)}
              activeOpacity={0.75}
            >
              <Text style={[styles.bottomTabText, activeTab === t && styles.bottomTabTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Tab Content ── */}
        <View style={styles.tabContent}>
          {activeTab === 'Chart'      && <ChartDetails />}
          {activeTab === 'Order Book' && <OrderBook asks={ASKS} bids={BIDS} />}
          {activeTab === 'Info'       && <InfoTab assetName={assetName} />}
        </View>

        {/* ── Buy / Sell CTA — matches HomeScreen btnDeposit / btnTrade ── */}
        {/* <View style={styles.ctaRow}>
          <PressBtn style={styles.sellCta}>
            <Text style={styles.sellCtaText}>Sell</Text>
          </PressBtn>
          <PressBtn style={styles.buyCta}>
            <Text style={styles.buyCtaText}>Buy</Text>
          </PressBtn>
        </View> */}

      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: '#0b0f1a' },
  scroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 36 },

  // ── Price hero
  priceHero: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  heroPrice: {
    fontSize: 34, fontWeight: '800',
    color: '#ffffff', letterSpacing: -1,
  },
  heroMeta: {
    flexDirection: 'row', alignItems: 'center',
    gap: 8, marginTop: 8,
  },
  // trendPill matches HomeScreen portfolioCard trendPill exactly
  trendPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderWidth: 1, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  trendPillUp: {
    backgroundColor: 'rgba(20,100,255,0.15)',
    borderColor:     'rgba(20,100,255,0.3)',
  },
  trendPillDown: {
    backgroundColor: 'rgba(255,80,80,0.12)',
    borderColor:     'rgba(255,80,80,0.3)',
  },
  trendPillText: { fontSize: 12, fontWeight: '700' },
  heroRange:     { fontSize: 12, color: '#4a5a7a', fontWeight: '600' },

  // iconBtn matches HomeScreen notifBtn
  iconBtn: {
    width: 42, height: 42,
    backgroundColor: '#151c2f',
    borderWidth: 1, borderColor: '#1e2a45',
    borderRadius: 13,
    justifyContent: 'center', alignItems: 'center',
  },
  iconBtnActive: {
    backgroundColor: 'rgba(247,160,52,0.15)',
    borderColor: 'rgba(247,160,52,0.4)',
  },

  // ── Chart card matches HomeScreen portfolioCard
  chartCard: {
    marginBottom: 14,
    backgroundColor: '#131929',
    borderWidth: 1, borderColor: '#1e2a45',
    borderRadius: 22,
    paddingTop: 4, paddingBottom: 12,
    paddingHorizontal: 4,
    overflow: 'hidden',
  },
  chartCardTopLine: {
    marginHorizontal: 40, height: 1,
    backgroundColor: 'rgba(20,100,255,0.5)',
    marginBottom: 8,
  },
  chart: { width: width - 40, height: 230 },

  // ── Range buttons match HomeScreen tab pills
  rangeRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  rangeBtn: {
    flex: 1, paddingVertical: 9, alignItems: 'center',
    backgroundColor: '#151c2f',
    borderWidth: 1, borderColor: '#1e2a45',
    borderRadius: 10,
    width:65
  },
  rangeBtnActive: {
    backgroundColor: 'rgba(20,100,255,0.15)',
    borderColor:     'rgba(20,100,255,0.4)',
  },
  rangeText:       { fontSize: 12, fontWeight: '600', color: '#6b7fa0' },
  rangeTextActive: { color: '#5a9fff' },

  // ── Stats
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  statCard: {
    flex: 1,
    backgroundColor: '#111827',
    borderWidth: 1, borderColor: '#1a2338',
    borderRadius: 12, padding: 10, alignItems: 'center',
  },
  statLabel: { fontSize: 10, color: '#4a5a7a', fontWeight: '500', marginBottom: 3 },
  statValue: { fontSize: 12, fontWeight: '700', color: '#e8edf5' },

  // ── Bottom tabs match WalletScreen / ProfileScreen tab style
  bottomTabRow: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    borderWidth: 1, borderColor: '#1a2338',
    borderRadius: 14, padding: 4, marginBottom: 14,
  },
  bottomTab: {
    flex: 1, paddingVertical: 9,
    borderRadius: 11, alignItems: 'center',
  },
  bottomTabActive: {
    backgroundColor: '#151c2f',
    borderWidth: 1, borderColor: 'rgba(20,100,255,0.35)',
  },
  bottomTabText:       { fontSize: 13, fontWeight: '600', color: '#4a5a7a' },
  bottomTabTextActive: { color: '#5a9fff' },

  tabContent: { marginBottom: 20 },

  // ── Indicators
  subSectionTitle: {
    fontSize: 12, fontWeight: '700', color: '#4a5a7a',
    letterSpacing: 0.8, textTransform: 'uppercase',
    marginBottom: 10,
  },
  indicatorCard: {
    backgroundColor: '#111827',
    borderWidth: 1, borderColor: '#1a2338',
    borderRadius: 16, overflow: 'hidden',
  },
  indicatorRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 13,
  },
  indicatorBorder:  { borderBottomWidth: 1, borderBottomColor: '#1a2338' },
  indicatorLabel:   { flex: 1, fontSize: 13, fontWeight: '600', color: '#e8edf5' },
  indicatorValue:   { fontSize: 13, fontWeight: '700', color: '#b0bcd4', marginRight: 10 },
  signalBadge: {
    paddingHorizontal: 9, paddingVertical: 3,
    borderRadius: 7, borderWidth: 1,
  },
  signalText: { fontSize: 11, fontWeight: '700' },

  // ── Order book
  obHeaderRow: {
    flexDirection: 'row',
    paddingHorizontal: 10, paddingBottom: 8,
  },
  obHeaderText: {
    flex: 1, fontSize: 11, fontWeight: '700',
    color: '#4a5a7a', textTransform: 'uppercase',
    letterSpacing: 0.5, textAlign: 'right',
  },
  obRow: {
    flexDirection: 'row',
    paddingHorizontal: 10, paddingVertical: 9,
    backgroundColor: '#111827',
    borderBottomWidth: 1, borderBottomColor: '#1a2338',
    position: 'relative', overflow: 'hidden',
  },
  obBar:    { position: 'absolute', top: 0, right: 0, bottom: 0 },
  obPrice:  { flex: 1, fontSize: 13, fontWeight: '700', textAlign: 'right' },
  obSize:   { flex: 1, fontSize: 12, color: '#b0bcd4', textAlign: 'right' },
  obTotal:  { flex: 1, fontSize: 12, color: '#6b7fa0', textAlign: 'right' },
  obSpread: {
    backgroundColor: '#151c2f', paddingVertical: 8,
    alignItems: 'center',
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#1a2338',
    marginVertical: 4,
  },
  obSpreadText: { fontSize: 12, fontWeight: '600', color: '#4a5a7a' },

  // ── Info
  infoDesc: {
    fontSize: 13, color: '#6b7fa0',
    lineHeight: 20, marginBottom: 14,
  },
  infoCard: {
    backgroundColor: '#111827',
    borderWidth: 1, borderColor: '#1a2338',
    borderRadius: 16, overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 13,
  },
  infoRowBorder: { borderBottomWidth: 1, borderBottomColor: '#1a2338' },
  infoLabel:     { fontSize: 13, color: '#6b7fa0', fontWeight: '500' },
  infoValue:     { fontSize: 13, fontWeight: '700', color: '#e8edf5' },

  // ── CTA buttons match HomeScreen btnDeposit / btnTrade exactly
  ctaRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  sellCta: {
    flex: 1, height: 46,
    backgroundColor: '#151c2f',
    borderWidth: 1, borderColor: '#1e2a45',
    borderRadius: 13,
    justifyContent: 'center', alignItems: 'center',
    width:80},
  sellCtaText: { fontSize: 15, fontWeight: '700', color: '#ff5050' },
  buyCta: {
    flex: 1, height: 46,
    backgroundColor: '#1464ff',
    borderRadius: 13,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#1464ff',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,width:80
  },
  buyCtaText: { fontSize: 15, fontWeight: '700', color: '#ffffff' },
});