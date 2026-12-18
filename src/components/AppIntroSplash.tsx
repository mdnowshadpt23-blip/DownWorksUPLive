import { useEffect, useState } from 'react';

const INTRO_SESSION_KEY = 'downworksup_intro_seen_v1';

export function AppIntroSplash() {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    const fadeTimer = window.setTimeout(() => setFading(true), 780);
    const hideTimer = window.setTimeout(() => setVisible(false), 1120);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white dark:bg-[#070E09] transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl keep-white bg-white shadow-[0_20px_50px_-15px_rgba(20,83,45,0.22)] border border-slate-200 p-3 flex items-center justify-center animate-pulse">
          <img
            src="./assets/aistudio/favicon_app_icon___app_intro_logo_129c5022.png"
            alt="DownWorksUp"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-8 rounded-full bg-[#EF0000]" />
          <span className="h-1.5 w-10 rounded-full bg-[#14532D] dark:bg-white" />
          <span className="h-1.5 w-8 rounded-full bg-[#84CC16]" />
        </div>
      </div>
    </div>
  );
}
