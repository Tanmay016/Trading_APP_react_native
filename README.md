# CoinUp – Redesigned Home Screen

## Files Included

| File | Description |
|------|-------------|
| `HomeScreen.jsx` | Main screen with portfolio card, tabs, and live-ticking asset list |
| `AssetCard.jsx` | Individual asset row with sparkline, price, and rate badge |
| `SparklineChart.jsx` | Reusable SVG sparkline component |
| `BottomTabNavigator.jsx` | Dark-themed bottom tab navigator |

---

## Install Dependencies

```bash
# Core navigation
npm install @react-navigation/native @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context

# SVG (for sparklines)
npm install react-native-svg

# iOS only – run after installing SVG
cd ios && pod install
```

---

## Usage

### 1. Drop files into your project

Copy all 4 files into your preferred folder, e.g. `src/screens/` and `src/components/`.

Update imports accordingly:

```jsx
// HomeScreen.jsx  – update these two lines:
import AssetCard from '../components/AssetCard';
import SparklineChart from '../components/SparklineChart';
```

### 2. Wrap your app in NavigationContainer (App.jsx)

```jsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from './src/screens/HomeScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Home" component={HomeScreen} />
        {/* Add your Chart screen here */}
        {/* <Stack.Screen name="Chart" component={ChartScreen} /> */}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

### 3. Optional: Use BottomTabNavigator

```jsx
import BottomTabNavigator from './src/navigation/BottomTabNavigator';
import HomeScreen from './src/screens/HomeScreen';

// Inside NavigationContainer:
<BottomTabNavigator HomeScreen={HomeScreen} />
```

---

## Customization

### Change user name
In `HomeScreen.jsx`, find:
```jsx
<Text style={styles.greetingName}>Hi, Kolawole 👋</Text>
```

### Add real assets / API data
Replace `INITIAL_ASSETS` array in `HomeScreen.jsx` with your API response.
The live ticker (setInterval) simulates real-time – remove it and replace with a WebSocket or polling call.

### Navigate to chart screen
The `onPress` on each `AssetCard` calls:
```jsx
navigation.navigate('Chart', { assetName: asset.name, rate: asset.rate.toFixed(2) })
```
Make sure your navigator has a `Chart` screen registered.

---

## Theme Colors

| Token | Value | Usage |
|-------|-------|-------|
| Background | `#0b0f1a` | App background |
| Card bg | `#131929` | Portfolio card |
| Surface | `#111827` | Asset cards |
| Border | `#1a2338` | Card borders |
| Blue accent | `#1464ff` | CTAs, active state |
| Green | `#20c678` | Positive rates |
| Red | `#ff5050` | Negative rates |
| Text primary | `#e8edf5` | Headlines |
| Text muted | `#6b7fa0` | Labels |
