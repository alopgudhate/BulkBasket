import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from './src/AuthContext';
import type {
  AuthStackParamList,
  LiveBidsStackParamList,
  MainTabParamList,
  PackingStackParamList,
} from './src/navigation';
import RequestOtpScreen from './src/screens/RequestOtpScreen';
import VerifyOtpScreen from './src/screens/VerifyOtpScreen';
import LiveBidsScreen from './src/screens/LiveBidsScreen';
import BidDetailsScreen from './src/screens/BidDetailsScreen';
import PackingListScreen from './src/screens/PackingListScreen';
import PackingDetailScreen from './src/screens/PackingDetailScreen';
import ProfileScreen from './src/screens/ProfileScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const LiveBidsStack = createNativeStackNavigator<LiveBidsStackParamList>();
const PackingStack = createNativeStackNavigator<PackingStackParamList>();
const MainTabs = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator>
      <AuthStack.Screen name="RequestOtp" component={RequestOtpScreen} options={{ title: 'Vendor login' }} />
      <AuthStack.Screen name="VerifyOtp" component={VerifyOtpScreen} options={{ title: 'Verify OTP' }} />
    </AuthStack.Navigator>
  );
}

function LiveBidsNavigator() {
  return (
    <LiveBidsStack.Navigator>
      <LiveBidsStack.Screen name="LiveBids" component={LiveBidsScreen} options={{ title: 'Live Bids' }} />
      <LiveBidsStack.Screen name="BidDetails" component={BidDetailsScreen} options={{ title: 'Bid Details' }} />
    </LiveBidsStack.Navigator>
  );
}

function PackingNavigator() {
  return (
    <PackingStack.Navigator>
      <PackingStack.Screen name="PackingList" component={PackingListScreen} options={{ title: 'Packing' }} />
      <PackingStack.Screen name="PackingDetail" component={PackingDetailScreen} options={{ title: 'Packing' }} />
    </PackingStack.Navigator>
  );
}

function MainNavigator() {
  return (
    <MainTabs.Navigator screenOptions={{ headerShown: false }}>
      <MainTabs.Screen name="LiveBidsTab" component={LiveBidsNavigator} options={{ title: 'Live Bids' }} />
      <MainTabs.Screen name="PackingTab" component={PackingNavigator} options={{ title: 'Packing' }} />
      <MainTabs.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
    </MainTabs.Navigator>
  );
}

function RootNavigator() {
  const { isLoading, token } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return <NavigationContainer>{token ? <MainNavigator /> : <AuthNavigator />}</NavigationContainer>;
}

export default function App() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
