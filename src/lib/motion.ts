import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/** Respects both OS "Reduce Motion" and web `prefers-reduced-motion`. */
export function useReducedMotionPreference(): boolean {
  const reanimatedReduced = useReducedMotion();
  const [systemReduced, setSystemReduced] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((enabled) => {
        if (active) setSystemReduced(Boolean(enabled));
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      setSystemReduced
    );
    return () => {
      active = false;
      subscription?.remove?.();
    };
  }, []);

  return Boolean(reanimatedReduced || systemReduced);
}

export function motionMs(duration: number, reduced: boolean): number {
  return reduced ? 0 : duration;
}
