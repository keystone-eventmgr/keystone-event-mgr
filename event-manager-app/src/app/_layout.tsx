import React from 'react';
import { Stack } from 'expo-router';
import DeviceModeSwitcher from '@/components/DeviceModeSwitcher';

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <DeviceModeSwitcher />
    </>
  );
}
