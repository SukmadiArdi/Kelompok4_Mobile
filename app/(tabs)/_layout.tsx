import { showCoursework } from '@/src/constants/coursework';
import React from 'react';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { CustomTabBar } from '@/src/components/navigation/CustomTabBar';

const renderTabBar = (props: BottomTabBarProps) => <CustomTabBar {...props} />;

export default function TabLayout() {
  return (
    <Tabs
      tabBar={renderTabBar}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        lazy: true,
        freezeOnBlur: true,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
        }}
      />

      <Tabs.Screen
        name="experiences"
        options={{
          title: 'Wisata',
        }}
      />

      <Tabs.Screen
        name="map"
        options={{
          title: 'Jelajah',
        }}
      />

      <Tabs.Screen
        name="store"
        options={{
          title: 'Toko',
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
        }}
      />

      <Tabs.Protected guard={showCoursework}>
        <Tabs.Screen
          name="todos"
          options={{
            href: null,
            title: 'Todos',
          }}
        />

        <Tabs.Screen
          name="demo"
          options={{
            href: null,
          }}
        />

        <Tabs.Screen
          name="pagebaru"
          options={{
            href: null,
          }}
        />

        <Tabs.Screen
          name="HLM"
          options={{
            href: null,
          }}
        />
      </Tabs.Protected>
    </Tabs>
  );
}
