import { describe, expect, it } from 'vitest';
import { detectDeviceCapabilities, MODELS } from './deviceDetection';
import type { DeviceInfo } from './deviceDetection';

const iPhoneUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15';
const device = (overrides: Partial<DeviceInfo>): DeviceInfo => ({
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131',
  platform: 'MacIntel',
  maxTouchPoints: 0,
  screenWidth: 1512,
  screenHeight: 982,
  ...overrides,
});

describe('detectDeviceCapabilities', () => {
  it('gives a computer the full model', () => {
    expect(detectDeviceCapabilities(device({}))).toMatchObject({ tier: 'desktop', model: MODELS.full });
  });

  it('gives a recent iPhone the small model without claiming an exact model, in either orientation', () => {
    for (const [w, h] of [[393, 852], [852, 393], [440, 956]]) {
      const result = detectDeviceCapabilities(device({ userAgent: iPhoneUA, platform: 'iPhone', maxTouchPoints: 5, screenWidth: w, screenHeight: h }));
      expect(result).toMatchObject({ tier: 'mobile', model: MODELS.small, deviceName: 'iPhone (15 Pro or newer)' });
    }
  });

  it('tells an older iPhone that AI needs a newer phone, and that the cookbook works', () => {
    const result = detectDeviceCapabilities(device({ userAgent: iPhoneUA, platform: 'iPhone', maxTouchPoints: 5, screenWidth: 390, screenHeight: 844 }));
    expect(result.tier).toBe('unsupported');
    expect(result.model).toBeNull();
    expect(result.note).toMatch(/cookbook/i);
  });

  it('lets an unrecognised iPhone try the small model', () => {
    const result = detectDeviceCapabilities(device({ userAgent: iPhoneUA, platform: 'iPhone', maxTouchPoints: 5, screenWidth: 420, screenHeight: 912 }));
    expect(result).toMatchObject({ tier: 'mobile', model: MODELS.small, deviceName: 'iPhone' });
  });

  it('treats an iPad, which reports itself as a Mac, as an iPad rather than an iPhone', () => {
    const result = detectDeviceCapabilities(device({ maxTouchPoints: 5, screenWidth: 1032, screenHeight: 1376 }));
    expect(result).toMatchObject({ tier: 'mobile', deviceName: 'iPad', model: MODELS.small });
  });
});
