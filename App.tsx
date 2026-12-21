import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { MilkeProvider, useMilke } from './src/context/MilkeContext';
import { MainTabParamList, RootStackParamList } from './src/navigation/types';
import { HomeScreen } from './src/screens/HomeScreen';
import { CreatePotScreen } from './src/screens/CreatePotScreen';
import { ActivityScreen } from './src/screens/ActivityScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { PotDetailScreen } from './src/screens/PotDetailScreen';
import { Colors, Shadows } from './src/theme/colors';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const MilkeTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: Colors.background,
    card: Colors.surface,
    primary: Colors.purple700,
    text: Colors.textPrimary,
    border: Colors.border,
  },
};

function MainTabs() {
  const { pots } = useMilke();
  const pendingApprovalCount = pots.filter((p) => p.status === 'goal_met').length;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.purple700,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ color, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'wallet-outline';
          if (route.name === 'Pots') iconName = focused ? 'wallet' : 'wallet-outline';
          else if (route.name === 'NewPot')
            iconName = focused ? 'add-circle' : 'add-circle-outline';
          else if (route.name === 'Ledger') iconName = focused ? 'receipt' : 'receipt-outline';
          else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';

          return (
            <View style={styles.iconWrap}>
              <Ionicons
                name={iconName}
                size={route.name === 'NewPot' ? 25 : 22}
                color={route.name === 'NewPot' && focused ? Colors.orange500 : color}
              />
              {route.name === 'Pots' && pendingApprovalCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{pendingApprovalCount}</Text>
                </View>
              ) : null}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Pots" component={HomeScreen} options={{ title: 'Pots' }} />
      <Tab.Screen name="NewPot" component={CreatePotScreen} options={{ title: 'New Pot' }} />
      <Tab.Screen name="Ledger" component={ActivityScreen} options={{ title: 'Ledger' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MilkeProvider>
        <NavigationContainer theme={MilkeTheme}>
          <StatusBar style="dark" />
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen
              name="PotDetail"
              component={PotDetailScreen}
              options={{ animation: 'slide_from_right' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </MilkeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    height: Platform.OS === 'ios' ? 84 : 66,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    ...Shadows.card,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.orange500,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
});
