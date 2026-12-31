/* ==================== LADDER CHARACTER PORTRAITS ==================== */
/* Renders the 33 16-bit SNES portrait assets (assets/portraits/*.webp) with
   a lightweight inline SVG monogram fallback if an image spec is absent. */

export function renderCharacterPortrait(spec, size = 36) {
  const isShark = !!(spec && (spec.kind === 'shark' || spec.type === 'shark'));
  if (spec && spec.img) {
    return `<img class="px-avatar pixel-img ${isShark ? 'shark' : ''}" src="${spec.img}" width="${size}" height="${size}" alt="" decoding="async" />`;
  }
  const stroke = isShark ? '#ef4444' : 'rgba(255,255,255,0.28)';
  const accent = isShark ? '#f87171' : '#d4af37';
  return `<svg class="px-avatar ${isShark ? 'shark' : ''}" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <rect width="64" height="64" rx="8" fill="#141821"/>
    <circle cx="32" cy="24" r="11" fill="${accent}" opacity="0.88"/>
    <path d="M14,56 C16,42 23,38 32,38 C41,38 48,42 50,56 Z" fill="${accent}" opacity="0.72"/>
    <rect x="1" y="1" width="62" height="62" rx="7" fill="none" stroke="${stroke}" stroke-width="2"/>
  </svg>`;
}
