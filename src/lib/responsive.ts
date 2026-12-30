import { useWindowDimensions } from 'react-native';

export type ResponsiveLayout = {
  width: number;
  isCompact: boolean;
  isWide: boolean;
  contentMaxWidth: number;
  padding: number;
  /** Two-column grid on wide screens, single column on phones. */
  gridColumns: number;
};

/** Mobile-first layout metrics: comfortable on 320dp phones, capped on desktop. */
export function useResponsiveLayout(): ResponsiveLayout {
  const { width } = useWindowDimensions();
  const isCompact = width < 360;
  const isWide = width >= 860;
  return {
    width,
    isCompact,
    isWide,
    contentMaxWidth: isWide ? 760 : width,
    padding: isCompact ? 14 : isWide ? 28 : 18,
    gridColumns: isWide ? 2 : 1,
  };
}
