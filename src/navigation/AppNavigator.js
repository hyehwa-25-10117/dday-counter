import React from 'react';
import { View, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from '../screens/HomeScreen';
import DdayScreen from '../screens/DdayScreen';
import GoalsScreen from '../screens/GoalsScreen';
import GoalDetailScreen from '../screens/GoalDetailScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function GoalStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="GoalsList" component={GoalsScreen} />
      <Stack.Screen name="GoalDetail" component={GoalDetailScreen} />
    </Stack.Navigator>
  );
}

const TAB_ICONS = {
  Home: '🏠',
  DDay: '📅',
  Goals: '🎯',
  Settings: '⚙️',
};

const TAB_LABELS = {
  Home: '홈',
  DDay: 'D-Day',
  Goals: '목표',
  Settings: '설정',
};

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: {
            backgroundColor: '#1A1A2E',
            borderTopColor: '#2A2A3E',
            borderTopWidth: 1,
            height: 80,
            paddingBottom: 16,
          },
          tabBarActiveTintColor: '#A29BFE',
          tabBarInactiveTintColor: '#555',
          tabBarLabel: ({ color }) => (
            <Text style={{ color, fontSize: 11, fontWeight: '600', marginTop: -4 }}>
              {TAB_LABELS[route.name]}
            </Text>
          ),
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 22 }}>{TAB_ICONS[route.name]}</Text>
          ),
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="DDay" component={DdayScreen} />
        <Tab.Screen name="Goals" component={GoalStack} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
