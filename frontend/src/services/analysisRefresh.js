// Refresh after a tab switch and whenever the rolling UTC window advances.
export function watchAnalysisWindow(refresh) {
  let timer;
  function schedule() {
    timer = setTimeout(() => {
      refresh();
      schedule();
    }, 86400000 - (Date.now() % 86400000));
  }
  schedule();
  window.addEventListener('focus', refresh);
  return () => {
    clearTimeout(timer);
    window.removeEventListener('focus', refresh);
  };
}
