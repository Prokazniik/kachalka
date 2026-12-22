/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Telegram passes its launch parameters in the URL hash; a normal browser visit has none
export function initTelegramMiniApp() {
  if (!window.location.hash.includes('tgWebAppData')) return;

  const script = document.createElement('script');
  script.src = 'https://telegram.org/js/telegram-web-app.js';
  script.onload = () => {
    const app = (window as any).Telegram?.WebApp;
    if (!app) return;
    app.ready();
    app.expand();
    if (app.isVersionAtLeast('6.1')) {
      app.setHeaderColor('#000000');
      app.setBackgroundColor('#0A0C0E');
    }
    // Without this, scrolling the exercise list down can close the app
    if (app.isVersionAtLeast('7.7')) app.disableVerticalSwipes();
  };
  document.head.appendChild(script);
}
