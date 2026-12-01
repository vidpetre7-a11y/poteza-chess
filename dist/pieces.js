const shapes = {
  p: '<circle cx="30" cy="16" r="8"/><path d="M24 24h12l-2 14 7 9H19l7-9Z"/><path d="M16 48h28v6H16Z"/>',
  r: '<path d="M15 8h7v8h5V8h6v8h5V8h7v16l-6 4v17H21V28l-6-4Z"/><path d="M17 45h26v5H17ZM13 51h34v5H13Z"/>',
  n: '<path d="m18 44 5-12-10 3-5-7 11-13 3-10 9 8c14 2 22 17 17 32H27l11-19-9-6-8 9 8 2-7 13Z"/><path d="M16 45h31v5H16ZM13 51h37v5H13Z"/><circle cx="27" cy="18" r="1.7" fill="var(--eye)" stroke="none"/>',
  b: '<path d="M30 7c-5 5-13 11-13 18 0 6 6 10 13 10s13-4 13-10c0-7-8-13-13-18Z"/><path d="m31 15-6 10" fill="none"/><path d="m24 35-5 11h22l-5-11Z"/><path d="M16 47h28v6H16Z"/><circle cx="30" cy="6" r="3"/>',
  q: '<path d="m13 19 7 22h20l7-22-12 10-5-15-5 15Z"/><circle cx="11" cy="15" r="4"/><circle cx="30" cy="10" r="4"/><circle cx="49" cy="15" r="4"/><path d="M19 42h22v5H19ZM15 49h30v6H15Z"/>',
  k: '<path d="M30 5v15M24 11h12" fill="none" stroke-width="4"/><path d="M30 24c-12-14-23-1-12 10l5 8h14l5-8c11-11 0-24-12-10Z"/><path d="M21 43h18v5H21ZM16 49h28v6H16Z"/>',
};
export function pieceSVG(type, color) {
  const white = color === "w";
  return `<svg viewBox="0 0 60 60" aria-hidden="true" style="--eye:${white ? "#24363b" : "#f4faf6"}" fill="${white ? "#fcfdf9" : "#243b36"}" stroke="${white ? "#3b5550" : "#112923"}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${shapes[type]}</svg>`;
}
export function mascot() {
  return `<svg class="mascot" viewBox="0 0 180 190" aria-hidden="true"><ellipse cx="90" cy="169" rx="61" ry="12" fill="#153d32" opacity=".4"/><path d="M45 145c0-29 12-41 35-60L53 96 34 78 65 40l4-22 26 23c43 6 61 46 46 96H94l21-43-25-20-20 18 20 4c-23 20-30 30-30 49Z" fill="#b7e9bc" stroke="#d7f4b7" stroke-width="3" stroke-linejoin="round"/><path d="M49 138h91l8 24H40Z" fill="#75bd84"/><path d="M44 145h98" stroke="#99dca1" stroke-width="4"/><ellipse cx="85" cy="60" rx="5" ry="7" fill="#163e32"/><circle cx="86" cy="58" r="2" fill="white"/><path d="m114 34 5-12 5 12 12 5-12 5-5 12-5-12-12-5Z" fill="#f7cb73"/><path d="m36 117 3-8 3 8 8 3-8 3-3 8-3-8-8-3Z" fill="#f7cb73"/></svg>`;
}
export const ICONS = {
  play: '<path d="m8 4 12 8-12 8Z"/>',
  book: '<path d="M12 5c-3-3-7-3-10-1v15c3-2 7-2 10 1 3-3 7-3 10-1V4c-3-2-7-2-10 1Z"/><path d="M12 5v15"/>',
  home: '<path d="m3 11 9-8 9 8v10h-6v-7H9v7H3Z"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-7Z"/>',
  target:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  chart: '<path d="M4 20V10m8 10V4m8 16v-7"/>',
  flame:
    '<path d="M12 2c1 6-7 7-7 13a7 7 0 0 0 14 0c0-3-2-6-4-7 0 4-2 5-2 5S15 6 12 2Z"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
  check: '<path d="m5 12 4 4L20 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  settings:
    '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
  crown: '<path d="m3 6 5 5 4-8 4 8 5-5-2 13H5Z"/><path d="M5 22h14"/>',
  seed: '<path d="M12 22V10C4 11 3 7 3 3c7-1 9 3 9 7 0-5 4-7 9-7 1 6-3 10-9 10"/>',
  shield:
    '<path d="m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6Z"/><path d="m8 12 3 3 5-6"/>',
  knight:
    '<path d="M7 18c0-4 5-7 6-9l-5 2-3-3 5-5V1l4 4c6 0 8 7 6 13H7ZM5 22h16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  repeat:
    '<path d="M19 7A8 8 0 0 0 5 6L2 9m0-5v5h5m-2 8a8 8 0 0 0 14 1l3-3m0 5v-5h-5"/>',
  bulb: '<path d="M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7ZM9 20h6m-5 3h4"/>',
  flip: '<path d="M3 7h16l-4-4M21 17H5l4 4"/>',
  chevron: '<path d="m8 4 8 8-8 8"/>',
  volume:
    '<path d="M3 9h4l5-5v16l-5-5H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  heart:
    '<path d="M12 21S1 14 2 7c1-6 8-6 10-1 2-5 9-5 10 1 1 7-10 14-10 14Z"/>',
  download: '<path d="M12 2v13m-5-5 5 5 5-5M4 17v5h16v-5"/>',
  github:
    '<path d="M9 21c-6 2-6-3-8-3m16 6v-4c0-1-.3-2-1-2 4 0 8-2 8-7 0-2-1-4-2-5 0-1 0-3-1-4 0 0-2 0-4 2a14 14 0 0 0-8 0C6 2 4 2 4 2 3 3 3 5 3 6 2 7 1 9 1 11c0 5 4 7 8 7-1 1-1 2-1 3v3"/>',
};
export function icon(name, cls = "") {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.book}</svg>`;
}
