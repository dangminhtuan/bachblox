import { useEffect, useState } from 'react';

function detectTouchCapability(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const maxTouch = (navigator.maxTouchPoints ?? 0) > 0;
  return coarse || maxTouch || 'ontouchstart' in window;
}

export function useTouchMode(setting: 'auto' | 'on' | 'off' = 'auto') {
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(detectTouchCapability);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    const onTouchStart = () => setIsTouchDevice(true);
    const onResize = () => {
      setViewportWidth(window.innerWidth);
      setIsTouchDevice((prev) => prev || detectTouchCapability());
    };
    window.addEventListener('touchstart', onTouchStart, { once: true, passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const showTouchControls =
    setting === 'on' ? true : setting === 'off' ? false : isTouchDevice;
  const isCompactViewport = viewportWidth <= 1080 || showTouchControls;

  return { showTouchControls, isCompactViewport };
}
