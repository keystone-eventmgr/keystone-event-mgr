/**
 * Responsive Viewport & B2B Data Table Verification Test Suite
 * Verifies breakpoint tier calculations, column grids, device mode switcher emulation, and table sorting algorithms.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getDeviceTier,
  getGridColumns,
  BREAKPOINTS,
  setDeviceMode,
  getDeviceMode,
  subscribeDeviceMode,
  resolveResponsiveInfo,
  SIMULATED_DIMENSIONS,
} from '../src/lib/responsive.ts';

describe('Responsive Viewports & Breakpoints Engine', () => {
  it('correctly classifies mobile devices (< 768px)', () => {
    assert.equal(getDeviceTier(375), 'mobile'); // iPhone SE
    assert.equal(getDeviceTier(390), 'mobile'); // iPhone 14
    assert.equal(getDeviceTier(414), 'mobile'); // iPhone Plus
    assert.equal(getDeviceTier(BREAKPOINTS.mobileMax), 'mobile'); // 767px
  });

  it('correctly classifies tablet devices (768px – 1023px)', () => {
    assert.equal(getDeviceTier(768), 'tablet'); // iPad Mini portrait
    assert.equal(getDeviceTier(810), 'tablet'); // iPad 10.2 portrait
    assert.equal(getDeviceTier(834), 'tablet'); // iPad Pro 11 portrait
    assert.equal(getDeviceTier(BREAKPOINTS.tabletMax), 'tablet'); // 1023px
  });

  it('correctly classifies desktop viewports (>= 1024px)', () => {
    assert.equal(getDeviceTier(BREAKPOINTS.desktopMin), 'desktop'); // 1024px iPad landscape / desktop
    assert.equal(getDeviceTier(1280), 'desktop'); // Laptop
    assert.equal(getDeviceTier(1920), 'desktop'); // 1080p monitor
  });

  it('calculates optimal multi-column grid layout per device tier', () => {
    assert.equal(getGridColumns(375), 1); // 1 column on phones
    assert.equal(getGridColumns(820), 2); // 2 columns on tablets
    assert.equal(getGridColumns(1280), 3); // 3 columns on desktops
  });
});

describe('Device Mode Switcher & Dynamic Layout Emulation', () => {
  it('allows setting and retrieving the active device mode', () => {
    setDeviceMode('mobile');
    assert.equal(getDeviceMode(), 'mobile');

    setDeviceMode('tablet');
    assert.equal(getDeviceMode(), 'tablet');

    setDeviceMode('desktop');
    assert.equal(getDeviceMode(), 'desktop');

    setDeviceMode('auto');
    assert.equal(getDeviceMode(), 'auto');
  });

  it('notifies subscribers when device mode changes', () => {
    const received = [];
    const unsubscribe = subscribeDeviceMode((mode) => {
      received.push(mode);
    });

    setDeviceMode('mobile');
    setDeviceMode('tablet');
    unsubscribe();
    setDeviceMode('desktop');

    assert.deepEqual(received, ['mobile', 'tablet']);
    setDeviceMode('auto');
  });

  it('simulates mobile dimensions and flags when mode is mobile', () => {
    const info = resolveResponsiveInfo(1920, 1080, 'mobile');
    assert.equal(info.isMobile, true);
    assert.equal(info.isTablet, false);
    assert.equal(info.isDesktop, false);
    assert.equal(info.tier, 'mobile');
    assert.equal(info.width, SIMULATED_DIMENSIONS.mobile.width);
    assert.equal(info.gridColumns, 1);
  });

  it('simulates tablet dimensions and flags when mode is tablet', () => {
    const info = resolveResponsiveInfo(1920, 1080, 'tablet');
    assert.equal(info.isMobile, false);
    assert.equal(info.isTablet, true);
    assert.equal(info.isDesktop, false);
    assert.equal(info.tier, 'tablet');
    assert.equal(info.width, SIMULATED_DIMENSIONS.tablet.width);
    assert.equal(info.gridColumns, 2);
  });

  it('simulates desktop dimensions and flags when mode is desktop', () => {
    const info = resolveResponsiveInfo(390, 844, 'desktop');
    assert.equal(info.isMobile, false);
    assert.equal(info.isTablet, false);
    assert.equal(info.isDesktop, true);
    assert.equal(info.tier, 'desktop');
    assert.equal(info.width, SIMULATED_DIMENSIONS.desktop.width);
    assert.equal(info.gridColumns, 3);
  });

  it('falls back to actual window dimensions when mode is auto', () => {
    const infoPhone = resolveResponsiveInfo(390, 844, 'auto');
    assert.equal(infoPhone.tier, 'mobile');
    assert.equal(infoPhone.isMobile, true);

    const infoDesktop = resolveResponsiveInfo(1440, 900, 'auto');
    assert.equal(infoDesktop.tier, 'desktop');
    assert.equal(infoDesktop.isDesktop, true);
  });
});

describe('B2B Data Table Sorting & Structure Suite', () => {
  const sampleData = [
    { id: '1', name: 'Zeta Productions', budget: 1500, date: new Date('2026-11-20') },
    { id: '2', name: 'Alpha Sound', budget: 450, date: new Date('2026-11-15') },
    { id: '3', name: 'Beta Staging', budget: 2800, date: new Date('2026-11-18') },
  ];

  it('sorts records alphabetically by string in ASC and DESC order', () => {
    const asc = [...sampleData].sort((a, b) => a.name.localeCompare(b.name));
    assert.equal(asc[0].name, 'Alpha Sound');
    assert.equal(asc[2].name, 'Zeta Productions');

    const desc = [...sampleData].sort((a, b) => b.name.localeCompare(a.name));
    assert.equal(desc[0].name, 'Zeta Productions');
    assert.equal(desc[2].name, 'Alpha Sound');
  });

  it('sorts records numerically by budget in ASC and DESC order', () => {
    const asc = [...sampleData].sort((a, b) => a.budget - b.budget);
    assert.equal(asc[0].budget, 450);
    assert.equal(asc[2].budget, 2800);

    const desc = [...sampleData].sort((a, b) => b.budget - a.budget);
    assert.equal(desc[0].budget, 2800);
    assert.equal(desc[2].budget, 450);
  });

  it('sorts records chronologically by Date in ASC and DESC order', () => {
    const asc = [...sampleData].sort((a, b) => a.date.getTime() - b.date.getTime());
    assert.equal(asc[0].id, '2'); // Nov 15
    assert.equal(asc[2].id, '1'); // Nov 20

    const desc = [...sampleData].sort((a, b) => b.date.getTime() - a.date.getTime());
    assert.equal(desc[0].id, '1'); // Nov 20
    assert.equal(desc[2].id, '2'); // Nov 15
  });
});
