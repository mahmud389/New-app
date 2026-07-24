/**
 * Aircimpco Organizations IDE — Preload Script
 *
 * Exposes safe IPC bridge between main process and renderer.
 */

import { contextBridge, ipcRenderer  } from 'electron';
import {
  PRODUCT_NAME,
  PRODUCT_NAME_SHORT,
  ORGANIZATION_NAME,
  APP_VERSION,
  APP_COPYRIGHT,
  BRAND_COLORS,
  WEBSITE_URL,
  DOCS_URL,
} from '../shared/constants';

contextBridge.exposeInMainWorld('aircimpcoIDE', {
  // Branding
  brand: {
    productName: PRODUCT_NAME,
    productNameShort: PRODUCT_NAME_SHORT,
    organizationName: ORGANIZATION_NAME,
    version: APP_VERSION,
    copyright: APP_COPYRIGHT,
    colors: BRAND_COLORS,
    websiteUrl: WEBSITE_URL,
    docsUrl: DOCS_URL,
  },

  // Platform
  platform: process.platform,

  // IPC methods
  ipc: {
    send: (channel: string, ...args: unknown[]) => {
      const validSendChannels = ['menu-action', 'window-action'];
      if (validSendChannels.includes(channel)) {
        ipcRenderer.send(channel, ...args);
      }
    },
    on: (channel: string, callback: (...args: unknown[]) => void) => {
      const validReceiveChannels = ['app-event', 'theme-changed'];
      if (validReceiveChannels.includes(channel)) {
        ipcRenderer.on(channel, (_event, ...args) => callback(...args));
      }
    },
    invoke: (channel: string, ...args: unknown[]) => {
      const validInvokeChannels = ['dialog:open', 'fs:read'];
      if (validInvokeChannels.includes(channel)) {
        return ipcRenderer.invoke(channel, ...args);
      }
      return Promise.reject(new Error(`Invalid channel: ${channel}`));
    },
  },
});

// Expose type definition
declare global {
  interface Window {
    aircimpcoIDE: {
      brand: {
        productName: string;
        productNameShort: string;
        organizationName: string;
        version: string;
        copyright: string;
        colors: typeof BRAND_COLORS;
        websiteUrl: string;
        docsUrl: string;
      };
      platform: string;
      ipc: {
        send: (channel: string, ...args: unknown[]) => void;
        on: (channel: string, callback: (...args: unknown[]) => void) => void;
        invoke: (channel: string, ...args: unknown[]) => Promise<unknown>;
      };
    };
  }
}
