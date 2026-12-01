// متجر ميزان التجاري — مشغّل Windows Touch Screen POS (يعمل بالكامل بدون إنترنت)
// متوافق مع Windows 7 / 8 / 8.1 / 10 / 11 / 12 — معماريتي 32-bit (x86/ia32) و 64-bit (x64)
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

// تفعيل دعم شاشات اللمس المتعدد ومنع الرجوع بالسحب العرضي على شاشات الكاشير
app.commandLine.appendSwitch('touch-events', 'enabled');
app.commandLine.appendSwitch('enable-touch-drag-drop');
app.commandLine.appendSwitch('overscroll-history-navigation', '0');

function createPosWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'متجر ميزان التجاري — Touch POS',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  win.maximize();

  // فتح الخادم المحلي المباشر (أو ملف dist المحلي بالكامل بدون أي اتصال بالإنترنت)
  const localUrl = process.env.MIZAN_POS_URL || 'http://169.254.8.1:3000';
  win.loadURL(localUrl).catch(() => {
    win.loadFile(path.join(__dirname, 'dist', 'index.html')).catch(() => {});
  });
}

app.whenReady().then(() => {
  createPosWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createPosWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
