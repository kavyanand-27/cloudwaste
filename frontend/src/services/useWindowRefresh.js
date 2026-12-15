import { useEffect } from 'react';
import { watchAnalysisWindow } from './analysisRefresh';

// Keep the current view mounted on focus refresh (including open dialogs).
export function useWindowRefresh(refresh) {
  useEffect(() => {
    const stop = watchAnalysisWindow(refresh);
    const timer = setTimeout(refresh, 0);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [refresh]);
}
