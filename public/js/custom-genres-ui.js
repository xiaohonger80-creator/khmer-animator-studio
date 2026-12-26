// Custom Admin genre presets removed for general user builds.
// Kept as a safe no-op module so existing imports remain compatible while clearing legacy localStorage state.
export function initCustomGenresUi() {
  try { localStorage.removeItem('kas-custom-genre'); } catch { /* ignore */ }
}
