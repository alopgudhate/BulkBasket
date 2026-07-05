import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from './src/AuthContext';
import type { AuthStackParamList, MainTabParamList } from './src/navigation';
import WelcomeScreen from './src/screens/WelcomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import PincodeScreen from './src/screens/PincodeScreen';
import SocietyPickerScreen from './src/screens/SocietyPickerScreen';
import RequestOnboardingScreen from './src/screens/RequestOnboardingScreen';
import SignupScreen from './src/screens/SignupScreen';
import HomeScreen from './src/screens/HomeScreen';
import CartScreen from './src/screens/CartScreen';
import OrderHistoryScreen from './src/screens/OrderHistoryScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainTabs = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator>
      <AuthStack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
      <AuthStack.Screen name="Login" component={LoginScreen} options={{ title: 'Log in' }} />
      <AuthStack.Screen name="Pincode" component={PincodeScreen} options={{ title: 'Sign up' }} />
      <AuthStack.Screen
        name="SocietyPicker"
        component={SocietyPickerScreen}
        options={{ title: 'Choose your society' }}
      />
      <AuthStack.Screen
        name="RequestOnboarding"
        component={RequestOnboardingScreen}
        options={{ title: 'Request onboarding' }}
      />
      <AuthStack.Screen name="Signup" component={SignupScreen} options={{ title: 'Your details' }} />
    </AuthStack.Navigator>
  );
}

function MainNavigator() {
  return (
    <MainTabs.Navigator>
      <MainTabs.Screen name="Home" component={HomeScreen} />
      <MainTabs.Screen name="Cart" component={CartScreen} />
      <MainTabs.Screen name="Orders" component={OrderHistoryScreen} options={{ title: 'Order History' }} />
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
