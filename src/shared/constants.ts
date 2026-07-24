/**
 * Aircimpco Organizations IDE — Shared Constants & Branding
 *
 * Central source of truth for all product-branding strings, metadata,
 * and asset references used across main process, renderer, splash,
 * about dialog, and build pipeline.
 */

export const PRODUCT_NAME = 'Aircimpco IDE';
export const PRODUCT_NAME_SHORT = 'Aircimpco';
export const ORGANIZATION_NAME = 'Aircimpco Organizations';
export const ORGANIZATION_NAME_SHORT = 'Aircimpco';

export const APP_ID = 'com.aircimpco.ide';
export const APP_VERSION = '1.0.0';
export const APP_COPYRIGHT = 'Copyright © 2024 Aircimpco Organizations. All rights reserved.';

export const WEBSITE_URL = 'https://aircimpco.com';
export const DOCS_URL = 'https://aircimpco.com/docs/ide';
export const ISSUES_URL = 'https://github.com/aircimpco/aircimpco-ide/issues';
export const REPOSITORY_URL = 'https://github.com/aircimpco/aircimpco-ide';

// Branding asset paths (relative to app root)
export const ASSETS = {
  APP_ICON: 'resources/icons/aircimpco-icon.png',
  APP_ICON_ICO: 'resources/icons/aircimpco-icon.ico',
  LOGO_FULL: 'resources/logo.png',
  SPLASH_IMAGE: 'resources/splash.png',
  WATERMARK: 'resources/watermark.png',
  ABOUT_LOGO: 'resources/logo.png',
  INSTALLER_HEADER: 'resources/icons/aircimpco-icon.png',
} as const;

// Brand colors
export const BRAND_COLORS = {
  PRIMARY_DARK: '#1a3a5c',
  PRIMARY_TEAL: '#00b4d8',
  BACKGROUND_DARK: '#0d1b2a',
  BACKGROUND_LIGHT: '#f5f8fa',
  TEXT_PRIMARY: '#e0e0e0',
  TEXT_SECONDARY: '#8899aa',
  ACCENT: '#00b4d8',
} as const;

// Window defaults
export const WINDOW_DEFAULTS = {
  WIDTH: 1280,
  HEIGHT: 800,
  MIN_WIDTH: 400,
  MIN_HEIGHT: 300,
} as const;
