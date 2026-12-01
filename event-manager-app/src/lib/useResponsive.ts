/**
 * Responsive viewport React hook using useWindowDimensions with testing mode overrides.
 */
import { useState, useEffect } from 'react';
import { useWindowDimensions } from 'react-native';
import {
  getDeviceTier,
  getGridColumns,
  getDeviceMode,
  setDeviceMode,
  subscribeDeviceMode,
  resolveResponsiveInfo,
  type ResponsiveInfo,
  type DeviceTier,
  type DeviceMode,
  BREAKPOINTS,
  SIMULATED_DIMENSIONS,
} from './responsive';

export {
  getDeviceTier,
  getGridColumns,
  getDeviceMode,
  setDeviceMode,
  subscribeDeviceMode,
  resolveResponsiveInfo,
  BREAKPOINTS,
  SIMULATED_DIMENSIONS,
  type ResponsiveInfo,
  type DeviceTier,
  type DeviceMode,
};

export function useResponsive(): ResponsiveInfo {
  const { width, height } = useWindowDimensions();
  const [mode, setMode] = useState<DeviceMode>(getDeviceMode());

  useEffect(() => {
    return subscribeDeviceMode((newMode) => {
      setMode(newMode);
    });
  }, []);

  const safeWidth = width || 1024;
  const safeHeight = height || 768;

  return resolveResponsiveInfo(safeWidth, safeHeight, mode);
}
