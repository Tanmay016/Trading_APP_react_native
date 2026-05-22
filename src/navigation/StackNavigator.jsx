import React, { useRef } from 'react';
import { View, Animated, StyleSheet, Pressable } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Svg, { Path, Circle } from 'react-native-svg';

// ─── Screen Imports (matching your actual screens/ folder) ───────────────────
import HomeScreen from '../screens/HomeScreen';
import ChartScreen from '../screens/ChartScreen';
import WalletScreen from "../screens/WalletScreen";
import ProfileScreen from "../screens/ProfileScreen";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// ─── SVG Icons ────────────────────────────────────────────────────────────────

const HomeIcon = ({ color, size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 12L5 10M5 10L12 3L19 10M5 10V20C5 20.5523 5.44772 21 6 21H9M19 10L21 12M19 10V20C19 20.5523 18.5523 21 18 21H15M9 21C9 21 9 15 12 15C15 15 15 21 15 21M9 21H15"
      stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    />
  </Svg>
);

const WalletIcon = ({ color, size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 7H3C2.44772 7 2 7.44772 2 8V19C2 19.5523 2.44772 20 3 20H21C21.5523 20 22 19.5523 22 19V8C22 7.44772 21.5523 7 21 7Z"
      stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    />
    <Path
      d="M16 7V5C16 4.46957 15.7893 3.96086 15.4142 3.58579C15.0391 3.21071 14.5304 3 14 3H10C9.46957 3 8.96086 3.21071 8.58579 3.58579C8.21071 3.96086 8 4.46957 8 5V7"
      stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    />
    <Circle cx="16.5" cy="13.5" r="1.5" fill={color} />
  </Svg>
);

const ProfileIcon = ({ color, size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth="1.8" />
    <Path
      d="M4 20C4 17.2386 7.58172 15 12 15C16.4183 15 20 17.2386 20 20"
      stroke={color} strokeWidth="1.8" strokeLinecap="round"
    />
  </Svg>
);

const ICONS = { Home: HomeIcon, Wallet: WalletIcon, Profile: ProfileIcon };

// ─── Animated Tab Button ──────────────────────────────────────────────────────

function TabButton({ children, onPress, accessibilityState }) {
  const focused = accessibilityState?.selected;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: focused ? 1.1 : 1,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [focused, scaleAnim]);

  return (
    <Pressable
      onPress={onPress}
      style={styles.tabButton}
      android_ripple={{ color: 'transparent' }}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }], alignItems: 'center' }}>
        {children}
        {focused && <View style={styles.tabActiveDot} />}
      </Animated.View>
    </Pressable>
  );
}

// ─── Tab Navigator ────────────────────────────────────────────────────────────

const TabNavigator = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarShowLabel: true,
      tabBarActiveTintColor: '#1464ff',
      tabBarInactiveTintColor: '#4a5a7a',
      tabBarLabelStyle: styles.tabLabel,
      tabBarStyle: styles.tabBar,
      tabBarButton: (props) => <TabButton {...props} />,
      tabBarIcon: ({ focused }) => {
        const IconComponent = ICONS[route.name];
        const color = focused ? '#1464ff' : '#4a5a7a';
        return IconComponent ? <IconComponent color={color} size={22} /> : null;
      },
    })}
  >
    <Tab.Screen name="Home"    component={HomeScreen}    options={{ title: 'Home' }} />
    <Tab.Screen name="Wallet"  component={WalletScreen}  options={{ title: 'Wallet' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
  </Tab.Navigator>
);

// ─── Stack Navigator ──────────────────────────────────────────────────────────

const StackNavigator = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="Tabs"
      component={TabNavigator}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="Chart"
      component={ChartScreen}
      options={({ route }) => ({
        title: route.params?.assetName || 'Chart',
        headerBackTitleVisible: false,
        headerTintColor: '#ecf5e8',
        headerStyle: styles.stackHeader,
        headerTitleStyle: styles.stackHeaderTitle,
        headerBackImage: () => (
          <View style={styles.backBtn}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M19 12H5M5 12L12 19M5 12L12 5"
                stroke="#e8edf5" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round"
              />
            </Svg>
          </View>
        ),
      })}
    />
  </Stack.Navigator>
);

export default StackNavigator;

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#0d1221',
    borderTopColor: '#1a2338',
    borderTopWidth: 1,
    height: 68,
    paddingBottom: 10,
    paddingTop: 8,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 4,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
    letterSpacing: 0.2,
  },
  tabActiveDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#1464ff',
    marginTop: 4,
  },
  stackHeader: {
    backgroundColor: '#0b0f1a',
    elevation: 0,
    shadowOpacity: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#1a2338',
  },
  stackHeaderTitle: {
    color: '#e8edf5',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  backBtn: {
    marginLeft: 8,
    width: 36,
    height: 36,
    backgroundColor: '#151c2f',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e2a45',
    justifyContent: 'center',
    alignItems: 'center',
  },
});