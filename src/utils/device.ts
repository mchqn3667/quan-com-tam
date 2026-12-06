import { useEffect, useState } from 'react';

/**
 * Hardware pointer check (`(pointer: coarse)`) so iPad / Tablet touchscreens
 * retain touch Build Mode bar & offset previews even when screen width >= 768px.
 */
export function isCoarsePointerDevice(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      return true;
    }
    if (window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches) {
      return true;
    }
    if (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth < 1280) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function useIsCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState<boolean>(() => isCoarsePointerDevice());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setCoarse(isCoarsePointerDevice());
    update();
    mq.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => {
      mq.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return coarse;
}
