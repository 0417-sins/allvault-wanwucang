import { useEffect, useState } from 'react';
import { ArrowLeft, Download, Monitor, Smartphone } from 'lucide-react';
import { VaultProvider } from './context/VaultContext';
import { MobileAppShell } from './components/app/MobileAppShell';
import { PortfolioShowcasePage } from './components/website/PortfolioShowcasePage';

export type AppViewMode = 'home' | 'desktop' | 'mobile';

declare global {
  interface Window {
    __ALLVAULT_DEFAULT_MODE__?: AppViewMode;
  }
}

export const DESKTOP_DOWNLOAD_URL = '/downloads/allvault-desktop-windows.zip';
export const DESKTOP_DOWNLOAD_NAME = '万物藏-电脑版-Windows.zip';
export const ANDROID_APK_URL = '/downloads/allvault-android.apk';
export const ANDROID_APK_NAME = '万物藏-安卓版-v1.0.0.apk';
export const MOBILE_DOWNLOAD_URL = ANDROID_APK_URL;
export const MOBILE_DOWNLOAD_NAME = ANDROID_APK_NAME;
export const MOBILE_OFFLINE_URL = '/downloads/allvault-mobile-offline.html';
export const MOBILE_OFFLINE_NAME = '万物藏-手机随身版.html';

function resolveViewMode(): AppViewMode {
  if (typeof window === 'undefined') return 'home';

  const hash = window.location.hash.replace(/^#/, '').toLowerCase();
  const modeParam = new URLSearchParams(window.location.search).get('mode')?.toLowerCase();
  const token = modeParam || hash;

  if (token === 'desktop') return 'desktop';
  if (token === 'mobile') return 'mobile';
  if (token === 'home' || token === 'showcase') return 'home';
  if (token === 'app') {
    return window.innerWidth >= 760 ? 'desktop' : 'mobile';
  }

  if (window.__ALLVAULT_DEFAULT_MODE__) {
    return window.__ALLVAULT_DEFAULT_MODE__;
  }

  const isCapacitorNative = 'Capacitor' in window;
  const isStandalonePwa = window.matchMedia?.('(display-mode: standalone)').matches;
  if (isCapacitorNative) return 'mobile';
  if (isStandalonePwa) return window.innerWidth >= 760 ? 'desktop' : 'mobile';

  // 默认网页主页：纯产品介绍官网（电脑版与手机版各自独立点入）
  return 'home';
}

export function App() {
  const [view, setView] = useState<AppViewMode>(resolveViewMode);
  const isLocalFile = typeof window !== 'undefined' && window.location.protocol === 'file:';
  const isCapacitorNative = typeof window !== 'undefined' && 'Capacitor' in window;

  useEffect(() => {
    const sync = () => setView(resolveViewMode());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  function navigate(next: AppViewMode) {
    const targetUrl = isLocalFile
      ? `#${next}`
      : next === 'home'
        ? '/'
        : `/?mode=${next}`;
    if (window.location.pathname + window.location.search + window.location.hash !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
    setView(next);
    window.scrollTo(0, 0);
  }

  if (view === 'home') {
    return (
      <PortfolioShowcasePage
        onOpenDesktop={() => navigate('desktop')}
        onOpenMobile={() => navigate('mobile')}
      />
    );
  }

  if (view === 'mobile') {
    if (isCapacitorNative) {
      return (
        <VaultProvider>
          <MobileAppShell deviceMode="mobile" />
        </VaultProvider>
      );
    }

    return (
      <VaultProvider>
        <div className="av-mobile-page">
          {/* 仅在宽屏电脑浏览器打开「手机版独立体验页」时展示顶部轻量切换栏；真机手机端自动全屏隐藏 */}
          <header className="av-mobile-topbar">
            <div className="av-mobile-topbar-inner">
              {!isLocalFile ? (
                <button
                  type="button"
                  className="av-mobile-navbtn"
                  onClick={() => navigate('home')}
                >
                  <ArrowLeft size={16} />
                  <span>返回产品主页</span>
                </button>
              ) : (
                <span className="av-mobile-badge hand">万物藏 · 手机随身版</span>
              )}

              <div className="av-mobile-title">
                <Smartphone size={16} />
                <span>万物藏 · 手机版体验</span>
              </div>

              <div className="av-mobile-actions">
                <button
                  type="button"
                  className="av-mobile-navbtn"
                  onClick={() => navigate('desktop')}
                >
                  <Monitor size={15} />
                  <span>切到电脑版</span>
                </button>
                {!isLocalFile && (
                  <a
                    href={ANDROID_APK_URL}
                    download={ANDROID_APK_NAME}
                    className="av-mobile-dlbtn"
                  >
                    <Download size={15} />
                    <span>下载安卓 APK</span>
                  </a>
                )}
              </div>
            </div>
          </header>

          <div className="av-mobile-viewport">
            <div className="av-mobile-device">
              <MobileAppShell
                isFramedInPhone={true}
                onIntro={isLocalFile ? undefined : () => navigate('home')}
                onSwitchDevice={() => navigate('desktop')}
                deviceMode="mobile"
              />
            </div>
          </div>
        </div>
      </VaultProvider>
    );
  }

  // view === 'desktop'
  return (
    <VaultProvider>
      <MobileAppShell
        onIntro={isLocalFile ? undefined : () => navigate('home')}
        onSwitchDevice={() => navigate('mobile')}
        deviceMode="desktop"
      />
    </VaultProvider>
  );
}

export default App;
