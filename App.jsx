// App.jsx  —  ROOT FILE
// ─────────────────────────────────────────────────────────────────────────────
// MUST be the very first import
import 'react-native-gesture-handler';

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';

import { UserProvider, useUser } from './src/context/UserContext';
import StackNavigator             from './src/navigation/StackNavigator';
import LoginScreen                from './src/screens/LoginScreen';

// ─── Inner component reads the context ───────────────────────────────────────
function Root() {
  const { user } = useUser();

  return (
    <NavigationContainer>
      {user ? (
        // User is logged in → show the full app
        <StackNavigator />
      ) : (
        // No user → show login
        // <StackNavigator />

        <LoginScreen />
      )}
    </NavigationContainer>
  );
}

// ─── Wrap everything in UserProvider ─────────────────────────────────────────
export default function App() {
  return (
    <UserProvider>
      <Root />
    </UserProvider>
  );
}