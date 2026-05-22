import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import SparklineChart from './SparklineChart';

const { width, height } = Dimensions.get('window');

const IMAGE_SIZE = width * 0.1;

// ─── Local image map ──────────────────────────────────────────────────────────
// Add / remove entries here as you add more assets
const ICONS = {
  AAPL: require('../image/applelogo.png'),
  BTC:  require('../image/bitcoin.png'),
  ETH:  require('../image/ethereum .png'),
  META: require('../image/meta.png'),
  SOL:  require('../image/solana.png'),
  SP:   require('../image/sp.png'),
};

// ─── Icon image component ─────────────────────────────────────────────────────
const IconPic = ({ name, bg }) => (
  <View style={[styles.iconWrap, { backgroundColor: bg }]}>
    <Image
      source={ICONS[name]}
      style={styles.iconImage}
      resizeMode="contain"
    />
  </View>
);

// ─── AssetCard ────────────────────────────────────────────────────────────────

const AssetCard = ({ asset, index = 0, formatPrice, onPress }) => {
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(width * 0.04)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const isUp = asset.rate >= 0;

  useEffect(() => {
    const delay = index * 60;
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1, duration: 400, delay, useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0, duration: 400, delay, useNativeDriver: true,
      }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePressIn  = () =>
    Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start();
  const handlePressOut = () =>
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();

  const displayPrice = formatPrice
    ? formatPrice(asset.price)
    : '$' + Number(asset.price).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

  return (
    <Animated.View
      style={[
        styles.cardWrap,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      <Pressable
        style={styles.card}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        android_ripple={{ color: 'rgba(255,255,255,0.04)', borderless: false }}
      >
        {/* Left accent bar */}
        <View style={[styles.accentBar, { backgroundColor: asset.accent }]} />

        {/* Icon */}
        <IconPic name={asset.icon} bg={asset.iconBg} />

        {/* Name + type */}
        <View style={styles.nameWrap}>
          <Text style={styles.assetName} numberOfLines={1}>{asset.name}</Text>
          <Text style={styles.assetType}>{asset.type} · {asset.symbol}</Text>
        </View>

        {/* Sparkline */}
        {asset.spark && asset.spark.length > 1 && (
          <View style={styles.chartWrap}>
            <SparklineChart
              data={asset.spark}
              color={isUp ? '#20c678' : '#ff5050'}
              width={width * 0.15}
              height={width * 0.08}
              filled
            />
          </View>
        )}

        {/* Price + rate badge */}
        <View style={styles.priceWrap}>
          <Text style={styles.assetPrice}>{displayPrice}</Text>
          <View style={[
            styles.rateBadge,
            isUp ? styles.rateBadgeUp : styles.rateBadgeDown,
          ]}>
            <Text style={[
              styles.rateText,
              isUp ? styles.rateTextUp : styles.rateTextDown,
            ]}>
              {isUp ? '▲' : '▼'} {Math.abs(asset.rate).toFixed(2)}%
            </Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  cardWrap: {
    marginBottom: width * 0.03,
  },
  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1a2338',
    borderRadius: width * 0.045,
    paddingHorizontal: width * 0.04,
    paddingVertical: width * 0.035,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },

  // Accent left bar
  accentBar: {
    position: 'absolute',
    left: 0,
    top: width * 0.03,
    bottom: width * 0.03,
    width: width * 0.008,
    borderTopRightRadius: width * 0.01,
    borderBottomRightRadius: width * 0.01,
    opacity: 0.85,
  },

  // Icon wrapper — round bg matching asset.iconBg
  iconWrap: {
    width: width * 0.12,
    height: width * 0.12,
    borderRadius: width * 0.03,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: width * 0.03,
  },
  iconImage: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
  },

  // Name
  nameWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  assetName: {
    fontSize: width * 0.042,
    fontWeight: '700',
    color: '#e8edf5',
    marginBottom: width * 0.005,
    letterSpacing: -0.2,
  },
  assetType: {
    fontSize: width * 0.032,
    color: '#4a5a7a',
    fontWeight: '500',
  },

  // Sparkline
  chartWrap: {
    marginHorizontal: width * 0.02,
  },

  // Price
  priceWrap: {
    alignItems: 'flex-end',
    marginLeft: width * 0.02,
    minWidth: width * 0.24,
  },
  assetPrice: {
    fontSize: width * 0.04,
    fontWeight: '800',
    color: '#e8edf5',
    letterSpacing: -0.3,
    marginBottom: width * 0.01,
  },

  // Rate badge
  rateBadge: {
    paddingHorizontal: width * 0.02,
    paddingVertical: width * 0.008,
    borderRadius: width * 0.015,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateBadgeUp: {
    backgroundColor: 'rgba(32,198,120,0.12)',
    borderColor: 'rgba(32,198,120,0.25)',
  },
  rateBadgeDown: {
    backgroundColor: 'rgba(255,80,80,0.12)',
    borderColor: 'rgba(255,80,80,0.25)',
  },
  rateText: {
    fontSize: width * 0.028,
    fontWeight: '700',
  },
  rateTextUp:   { color: '#20c678' },
  rateTextDown: { color: '#ff5050' },
});

export default AssetCard;