import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, View } from 'react-native';

// Import screens
import HomeScreen from '../screens/HomeScreen';
import TeamsScreen from '../screens/TeamsScreen';
import PlayersScreen from '../screens/PlayersScreen';
import EventsScreen from '../screens/EventsScreen';
import AnnouncementsScreen from '../screens/AnnouncementScreen';
import TeamRegistrationScreen from '../screens/TeamRegistrationScreen';
import PlayerRegistrationScreen from '../screens/PlayerRegistrationScreen';
import EventRegistrationScreen from '../screens/EventRegistrationScreen';
import TeamDetailsScreen from '../screens/TeamDetailsScreen';
import PlayerDetailsScreen from '../screens/PlayerDetailsScreen';
import EventDetailsScreen from '../screens/EventDetailsScreen';

// Import Auth
import AuthNavigator from './AuthNavigator';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../config/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TeamStack = () => {
  const { isCoach, user } = useAuth();
  
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.background,
      }}
    >
      <Stack.Screen name="Teams" component={TeamsScreen} />
      <Stack.Screen name="TeamRegistration" component={TeamRegistrationScreen} options={{ title: 'Register Team' }} />
      <Stack.Screen name="TeamDetails" component={TeamDetailsScreen} options={{ title: 'Team Details' }} />
    </Stack.Navigator>
  );
};

const PlayerStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: COLORS.primary },
      headerTintColor: COLORS.background,
    }}
  >
    <Stack.Screen name="Players" component={PlayersScreen} />
    <Stack.Screen name="PlayerRegistration" component={PlayerRegistrationScreen} options={{ title: 'Register Player' }} />
    <Stack.Screen name="PlayerDetails" component={PlayerDetailsScreen} options={{ title: 'Player Details' }} />
  </Stack.Navigator>
);

const EventStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: COLORS.primary },
      headerTintColor: COLORS.background,
    }}
  >
    <Stack.Screen name="Events" component={EventsScreen} />
    <Stack.Screen name="EventRegistration" component={EventRegistrationScreen} options={{ title: 'Register Event' }} />
    <Stack.Screen name="EventDetails" component={EventDetailsScreen} options={{ title: 'Event Details' }} />
  </Stack.Navigator>
);

const AppTabs = () => {
  const { user, isAdmin } = useAuth();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'HomeTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'TeamsTab') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'PlayersTab') {
            iconName = focused ? 'person' : 'person-outline';
          } else if (route.name === 'EventsTab') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'AnnouncementsTab') {
            iconName = focused ? 'megaphone' : 'megaphone-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textLight,
        tabBarStyle: { backgroundColor: COLORS.background },
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.background,
      })}
    >
      <Tab.Screen 
        name="HomeTab" 
        component={HomeScreen} 
        options={{ 
          title: 'Home', 
          headerTitle: `Welcome, ${user?.name || user?.username || 'User'}`,
          headerTitleStyle: { fontSize: 16 }
        }} 
      />
      <Tab.Screen name="TeamsTab" component={TeamStack} options={{ headerShown: false, title: 'Teams' }} />
      <Tab.Screen name="PlayersTab" component={PlayerStack} options={{ headerShown: false, title: 'Players' }} />
      <Tab.Screen name="EventsTab" component={EventStack} options={{ headerShown: false, title: 'Events' }} />
      <Tab.Screen name="AnnouncementsTab" component={AnnouncementsScreen} options={{ title: 'Announcements' }} />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {isAuthenticated() ? <AppTabs /> : <AuthNavigator />}
    </NavigationContainer>
  );
};

export default AppNavigator;
