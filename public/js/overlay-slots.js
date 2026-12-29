// Per-frame upper-zone Overlay Slot Manager (Fix B1 / Roadmap #11).
// Guarantees at most one active overlay per visual slot (`top-left`, `top-right`, `upper-center`, `side-pop`)
// so Checklist, B-Roll, Keyword Pop, Engagement CTA, Number Counter, Phone Call, and Quiz never overlap.
const _claimed = new Map();

export function resetOverlaySlots() {
  _claimed.clear();
}

export function isOverlaySlotTaken(slot) {
  return _claimed.has(slot);
}

export function claimOverlaySlot(slot, id, priority = 50) {
  if (!slot) return false;
  const prev = _claimed.get(slot);
  if (prev && prev.id !== id && prev.priority >= priority) return false;
  _claimed.set(slot, { id, priority });
  return true;
}

export function releaseOverlaySlot(slot, id) {
  const prev = _claimed.get(slot);
  if (prev && (!id || prev.id === id)) _claimed.delete(slot);
}

export function getOverlaySlotsSnapshot() {
  return Object.fromEntries(_claimed.entries());
}
