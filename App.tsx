import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initStorage } from './src/utils/storage';
import { AuthProvider } from './src/auth/AuthContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { COLORS } from './src/theme';
import {
  getNotificationPreference,
  registerForPushNotifications,
  addNotificationListener,
  addNotificationResponseListener,
  removeNotificationListener,
  removeNotificationResponseListener,
} from './src/services/notifications';

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    initStorage().then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;

    if (getNotificationPreference()) {
      registerForPushNotifications();
    }

    addNotificationListener((notification) => {
      console.log('Notification received:', notification.request.content);
    });

    addNotificationResponseListener((response) => {
      console.log('Notification tapped:', response.notification.request.content);
    });

    return () => {
      removeNotificationListener();
      removeNotificationResponseListener();
    };
  }, [ready]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.navy,
  },
});
