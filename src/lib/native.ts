/** True inside the Android app. The bridge puts `Capacitor` on the window before the page runs. */
export const isNative = () => !!(globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();

/** Android's back button: close what is open, then go back a screen, then leave the app. */
export async function setUpBack() {
  if (!isNative()) return;
  const { App } = await import('@capacitor/app');
  await App.addListener('backButton', () => {
    const open = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].pop();
    if (open) { open.dispatchEvent(new Event('cancel', { cancelable: true })); return; }
    if (location.hash && location.hash !== '#home') history.back(); else void App.exitApp();
  });
}
