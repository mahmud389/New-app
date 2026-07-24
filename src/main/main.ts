/**
 * Aircimpco Organizations IDE — Electron Main Process
 *
 * Manages the application lifecycle, window creation, native menus,
 * about dialog, splash screen, and platform-specific integrations.
 */

import { app, BrowserWindow, Menu, dialog, shell, nativeTheme } from 'electron';
import * as path from 'path';
import {
  PRODUCT_NAME,
  PRODUCT_NAME_SHORT,
  ORGANIZATION_NAME,
  APP_ID,
  APP_VERSION,
  APP_COPYRIGHT,
  WEBSITE_URL,
  REPOSITORY_URL,
  DOCS_URL,
  ASSETS,
  WINDOW_DEFAULTS,
} from '../shared/constants';

// ── Globals ───────────────────────────────────────────────────────────────────

let mainWindow: BrowserWindow | null = null;
let splashWindow: BrowserWindow | null = null;

// ── Application Configuration ─────────────────────────────────────────────────

app.setName(PRODUCT_NAME);
app.setAppUserModelId(APP_ID);

if (process.platform === 'win32') {
  app.setUserTasks([
    {
      program: process.execPath,
      arguments: '--new-window',
      iconPath: path.join(__dirname, '..', '..', ASSETS.APP_ICON),
      iconIndex: 0,
      title: `New ${PRODUCT_NAME_SHORT} Window`,
      description: `Open a new ${PRODUCT_NAME} window`,
    },
  ]);
}

// ── Window Creation ───────────────────────────────────────────────────────────

function createSplashWindow(): BrowserWindow {
  const splash = new BrowserWindow({
    width: 600,
    height: 400,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    center: true,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, '..', '..', ASSETS.APP_ICON),
    title: PRODUCT_NAME,
  });

  const splashHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100vh;
          background: #0d1b2a;
          color: #e0e0e0;
          font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
          user-select: none;
          -webkit-app-region: drag;
          overflow: hidden;
        }
        .splash-logo {
          width: 96px;
          height: 96px;
          margin-bottom: 24px;
          border-radius: 20px;
          box-shadow: 0 4px 24px rgba(0, 180, 216, 0.3);
        }
        .splash-title {
          font-size: 28px;
          font-weight: 300;
          letter-spacing: 1px;
          color: #e0e0e0;
        }
        .splash-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: #00b4d8;
          margin-top: 8px;
          letter-spacing: 2px;
          text-transform: uppercase;
        }
        .splash-loader {
          margin-top: 40px;
          width: 200px;
          height: 3px;
          background: rgba(255,255,255,0.1);
          border-radius: 2px;
          overflow: hidden;
        }
        .splash-loader-bar {
          width: 30%;
          height: 100%;
          background: linear-gradient(90deg, #1a3a5c, #00b4d8);
          border-radius: 2px;
          animation: loading 1.5s ease-in-out infinite;
        }
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(400%); }
        }
      </style>
    </head>
    <body>
      <img class="splash-logo" src="file://${path.join(__dirname, '..', '..', ASSETS.LOGO_FULL).replace(/\\/g, '/')}" onerror="this.style.display='none'">
      <div class="splash-title">${PRODUCT_NAME}</div>
      <div class="splash-subtitle">${ORGANIZATION_NAME}</div>
      <div class="splash-loader">
        <div class="splash-loader-bar"></div>
      </div>
    </body>
    </html>
  `;

  splash.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(splashHtml)}`);
  return splash;
}

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: WINDOW_DEFAULTS.WIDTH,
    height: WINDOW_DEFAULTS.HEIGHT,
    minWidth: WINDOW_DEFAULTS.MIN_WIDTH,
    minHeight: WINDOW_DEFAULTS.MIN_HEIGHT,
    backgroundColor: '#0d1b2a',
    show: false,
    title: PRODUCT_NAME,
    icon: path.join(__dirname, '..', '..', ASSETS.APP_ICON),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      sandbox: true,
      webgl: true,
      spellcheck: true,
    },
  });

  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  win.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
      splashWindow = null;
    }
    win.show();
    win.focus();
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  return win;
}

// ── Native Menu Bar ───────────────────────────────────────────────────────────

function buildMenu(): Electron.Menu {
  const isMac = process.platform === 'darwin';

  const template: Electron.MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: PRODUCT_NAME_SHORT,
            submenu: [
              {
                label: `About ${PRODUCT_NAME}`,
                click: () => showAboutDialog(),
              },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'New Window',
          accelerator: 'CmdOrCtrl+Shift+N',
          click: () => {
            const newWin = createMainWindow();
            newWin.show();
          },
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: `${PRODUCT_NAME} Documentation`,
          click: () => shell.openExternal(DOCS_URL),
        },
        {
          label: 'Visit Website',
          click: () => shell.openExternal(WEBSITE_URL),
        },
        {
          label: 'Report Issue',
          click: () => shell.openExternal(`${REPOSITORY_URL}/issues/new`),
        },
        { type: 'separator' },
        {
          label: `About ${PRODUCT_NAME}`,
          click: () => showAboutDialog(),
        },
      ],
    },
  ];

  return Menu.buildFromTemplate(template);
}

// ── About Dialog ──────────────────────────────────────────────────────────────

function showAboutDialog(): void {
  dialog.showMessageBox({
    type: 'info',
    title: `About ${PRODUCT_NAME}`,
    message: PRODUCT_NAME,
    detail: [
      `Version ${APP_VERSION}`,
      '',
      `${APP_COPYRIGHT}`,
      '',
      `Built for ${ORGANIZATION_NAME}`,
      '',
      `Repository: ${REPOSITORY_URL}`,
    ].join('\n'),
    icon: path.join(__dirname, '..', '..', ASSETS.ABOUT_LOGO),
    buttons: ['OK'],
    defaultId: 0,
  });
}

// ── App Lifecycle ─────────────────────────────────────────────────────────────

app.whenReady().then(() => {
  // Set application menu
  Menu.setApplicationMenu(buildMenu());

  // Show splash
  splashWindow = createSplashWindow();

  // Create main window after a short delay to show splash
  setTimeout(() => {
    mainWindow = createMainWindow();
  }, 1500);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    mainWindow = createMainWindow();
  }
});

// Prevent multiple instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}
