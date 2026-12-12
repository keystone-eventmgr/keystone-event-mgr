/**
 * Pure responsive breakpoints & device classification logic (no React Native imports).
 * Safe for Node.js test runner and server environments.
 */

export type DeviceTier = 'mobile' | 'tablet' | 'desktop';
export type DeviceMode = 'auto' | DeviceTier;

export interface ResponsiveInfo {
  width: number;
  height: number;
  tier: DeviceTier;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  gridColumns: number;
  mode: DeviceMode;
}

export const BREAKPOINTS = {
  mobileMax: 767,
  tabletMax: 1023,
  desktopMin: 1024,
};

export const SIMULATED_DIMENSIONS = {
  mobile: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1280, height: 800 },
};

const DEVICE_MODE_STORAGE_KEY = 'keystone:deviceMode';

function loadInitialDeviceMode(): DeviceMode {
  if (typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined') {
    try {
      const saved = window.sessionStorage.getItem(DEVICE_MODE_STORAGE_KEY);
      if (saved === 'mobile' || saved === 'tablet' || saved === 'desktop' || saved === 'auto') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
  }
  return 'auto';
}

let activeMode: DeviceMode = loadInitialDeviceMode();
const modeListeners = new Set<(mode: DeviceMode) => void>();

export function getDeviceMode(): DeviceMode {
  return activeMode;
}

export function setDeviceMode(mode: DeviceMode): void {
  activeMode = mode;
  if (typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined') {
    try {
      window.sessionStorage.setItem(DEVICE_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }
  modeListeners.forEach((fn) => {
    try {
      fn(mode);
    } catch {
      // ignore
    }
  });
}

export function subscribeDeviceMode(fn: (mode: DeviceMode) => void): () => void {
  modeListeners.add(fn);
  return () => {
    modeListeners.delete(fn);
  };
}

export function getDeviceTier(width: number): DeviceTier {
  if (width < BREAKPOINTS.tabletMax && width <= BREAKPOINTS.mobileMax) {
    return 'mobile';
  }
  if (width < BREAKPOINTS.desktopMin) {
    return 'tablet';
  }
  return 'desktop';
}

export function getGridColumns(width: number): number {
  if (width <= BREAKPOINTS.mobileMax) return 1;
  if (width < BREAKPOINTS.desktopMin) return 2;
  return 3;
}

export function resolveResponsiveInfo(
  windowWidth: number,
  windowHeight: number,
  mode: DeviceMode = activeMode
): ResponsiveInfo {
  let effectiveWidth = windowWidth;
  let effectiveHeight = windowHeight;
  let effectiveTier: DeviceTier;

  if (mode === 'mobile') {
    effectiveWidth = SIMULATED_DIMENSIONS.mobile.width;
    effectiveHeight = SIMULATED_DIMENSIONS.mobile.height;
    effectiveTier = 'mobile';
  } else if (mode === 'tablet') {
    effectiveWidth = SIMULATED_DIMENSIONS.tablet.width;
    effectiveHeight = SIMULATED_DIMENSIONS.tablet.height;
    effectiveTier = 'tablet';
  } else if (mode === 'desktop') {
    effectiveWidth = SIMULATED_DIMENSIONS.desktop.width;
    effectiveHeight = SIMULATED_DIMENSIONS.desktop.height;
    effectiveTier = 'desktop';
  } else {
    effectiveTier = getDeviceTier(windowWidth);
  }

  return {
    width: effectiveWidth,
    height: effectiveHeight,
    tier: effectiveTier,
    isMobile: effectiveTier === 'mobile',
    isTablet: effectiveTier === 'tablet',
    isDesktop: effectiveTier === 'desktop',
    gridColumns: getGridColumns(effectiveWidth),
    mode,
  };
}
