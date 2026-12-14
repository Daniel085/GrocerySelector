/**
 * Which AI model this device should run, if any.
 *
 * A web page can't read the exact phone model, so iPhones are sorted by screen
 * class: the classes below arrived with the iPhone 15 Pro and newer, which
 * have enough GPU memory for the small model. Some older phones share a
 * screen class (an iPhone 14 Pro looks like a 15 Pro), so the app says
 * "15 Pro or newer" rather than naming a model, and an unrecognised iPhone
 * may still try. WebGPU support is checked separately, at run time.
 */

export interface ModelInfo {
  id: string;
  label: string;
  /** Download size, from the model repository. */
  downloadMB: number;
  /** GPU memory needed while running, from web-llm's model list. */
  gpuMB: number;
  /** Hugging Face commit the weights are pinned to. */
  revision: string;
}

/** The compiled model libraries are pinned to this binary-mlc-llm-libs commit. */
export const MODEL_LIB_REVISION = 'b8abdcc3cf23f1ad9ad72c865377d246961ffdc4';

export const MODELS = {
  full: {
    id: 'Phi-3-mini-4k-instruct-q4f16_1-MLC',
    label: 'Phi-3-mini',
    downloadMB: 2152,
    gpuMB: 3672,
    revision: '7ecdc19b399efd7e967025c02496353e0dc50500',
  },
  small: {
    id: 'SmolLM2-360M-Instruct-q4f16_1-MLC',
    label: 'SmolLM2-360M',
    downloadMB: 207,
    gpuMB: 376,
    revision: '3a622fd89e0216e8bb10c410c007c786baa8a033',
  },
} as const satisfies Record<string, ModelInfo>;

export type DeviceTier = 'desktop' | 'mobile' | 'unsupported';

export interface DeviceCapabilities {
  tier: DeviceTier;
  deviceName: string;
  /** Null when this device can't run any model; cookbook plans still work. */
  model: ModelInfo | null;
  /** A caution to show before the download, or the reason AI is unavailable. */
  note?: string;
}

/** Portrait screen sizes (points) of iPhones from the 15 Pro onward. */
const RECENT_IPHONE_SCREENS = new Set(['393x852', '430x932', '402x874', '440x956']);

/** Portrait screen sizes of older iPhones, which don't have the GPU memory. */
const OLDER_IPHONE_SCREENS = new Set(['320x568', '375x667', '414x736', '375x812', '414x896', '390x844', '428x926', '360x780']);

export interface DeviceInfo {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  screenWidth: number;
  screenHeight: number;
}

function currentDevice(): DeviceInfo {
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
  };
}

export function detectDeviceCapabilities(device: DeviceInfo = currentDevice()): DeviceCapabilities {
  const ua = device.userAgent;
  const isIPad = /iPad/.test(ua) || (device.platform === 'MacIntel' && device.maxTouchPoints > 1);
  const isIPhone = /iPhone|iPod/.test(ua);

  if (isIPad) {
    return {
      tier: 'mobile',
      deviceName: 'iPad',
      model: MODELS.small,
      note: 'iPads run the smaller model to stay within Safari\'s GPU memory limits, so meals may be simpler than on a computer.',
    };
  }

  if (!isIPhone) {
    return { tier: 'desktop', deviceName: 'Computer', model: MODELS.full };
  }

  const w = Math.min(device.screenWidth, device.screenHeight);
  const h = Math.max(device.screenWidth, device.screenHeight);
  const screen = `${w}x${h}`;

  if (OLDER_IPHONE_SCREENS.has(screen)) {
    return {
      tier: 'unsupported',
      deviceName: 'iPhone',
      model: null,
      note: 'AI generation needs an iPhone 15 Pro or newer. Cookbook plans work on any phone.',
    };
  }

  return {
    tier: 'mobile',
    deviceName: RECENT_IPHONE_SCREENS.has(screen) ? 'iPhone (15 Pro or newer)' : 'iPhone',
    model: MODELS.small,
    note: RECENT_IPHONE_SCREENS.has(screen)
      ? 'iPhones run a smaller model to stay within Safari\'s GPU memory limits, so meals may be simpler than on a computer. Some older iPhones share this screen size and may not be able to load it.'
      : 'We couldn\'t recognise this iPhone. You can try the smaller model; if it fails, use the cookbook or a computer.',
  };
}

/** True when the browser can give us a WebGPU adapter, which web-llm requires. */
export async function hasWebGPU(): Promise<boolean> {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  if (!gpu) return false;
  try {
    return (await gpu.requestAdapter()) !== null;
  } catch {
    return false;
  }
}

export function formatMB(mb: number): string {
  return mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${Math.round(mb)} MB`;
}
