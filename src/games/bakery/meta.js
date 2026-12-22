// The hub tile: the same picture as the icon (DESIGN 6.9), gradient ids prefixed so they cannot clash in the hub.
export const meta = {
  id: 'bakery',
  name: 'Bakery',
  tone: 'ink',
  icon: `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 150" aria-hidden="true">
  <defs>
    <linearGradient id="bk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1633"/><stop offset="0.6" stop-color="#25407E"/><stop offset="1" stop-color="#4A74B8"/></linearGradient>
    <radialGradient id="bk-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFC46B" stop-opacity="0.95"/><stop offset="0.45" stop-color="#FF9E3F" stop-opacity="0.4"/><stop offset="1" stop-color="#FF9E3F" stop-opacity="0"/></radialGradient>
    <linearGradient id="bk-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD9F5"/><stop offset="1" stop-color="#5E86C8"/></linearGradient>
    <radialGradient id="bk-bun" cx="0.34" cy="0.28" r="0.85"><stop offset="0" stop-color="#F4B866"/><stop offset="0.5" stop-color="#D98F3B"/><stop offset="1" stop-color="#8A4417"/></radialGradient>
    <radialGradient id="bk-glaze" cx="0.34" cy="0.25" r="0.9"><stop offset="0" stop-color="#FFD0E2"/><stop offset="0.5" stop-color="#FF86B3"/><stop offset="1" stop-color="#C23A78"/></radialGradient>
    <radialGradient id="bk-cherry" cx="0.33" cy="0.3" r="0.8"><stop offset="0" stop-color="#FF7A92"/><stop offset="0.5" stop-color="#D81E4B"/><stop offset="1" stop-color="#6E0B26"/></radialGradient>
    <radialGradient id="bk-gloss" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect x="3" y="3" width="154" height="144" rx="26" fill="url(#bk-sky)"/>
  <circle cx="122" cy="30" r="9" fill="#E8F3FF"/><circle cx="126" cy="27" r="8" fill="#1F3A78"/>
  <g fill="#E8F3FF"><circle cx="24" cy="26" r="1.6"/><circle cx="52" cy="18" r="1.2"/><circle cx="92" cy="22" r="1.4"/><circle cx="140" cy="58" r="1.4"/><circle cx="16" cy="60" r="1.2"/></g>
  <circle cx="80" cy="92" r="64" fill="url(#bk-glow)"/>
  <path d="M3 104 Q40 84 80 98 T157 92 V121 a26 26 0 0 1 -26 26 H29 a26 26 0 0 1 -26 -26 Z" fill="url(#bk-snow)"/>
  <g><rect x="16" y="78" width="34" height="26" fill="#18295A"/><path d="M12 80 L33 62 L54 80 Z" fill="#BFD9F5"/><rect x="22" y="86" width="9" height="9" fill="#FFC46B"/><rect x="36" y="86" width="9" height="9" fill="#FFAE4B"/></g>
  <g><rect x="112" y="76" width="34" height="28" fill="#18295A"/><path d="M108 78 L129 59 L150 78 Z" fill="#BFD9F5"/><rect x="118" y="85" width="9" height="9" fill="#FFC46B"/><rect x="132" y="85" width="9" height="9" fill="#FFAE4B"/></g>
  <ellipse cx="84" cy="131" rx="44" ry="7" fill="#1B2D66" opacity="0.45"/>
  <ellipse cx="80" cy="108" rx="44" ry="31" fill="url(#bk-bun)"/>
  <path d="M37 104 C38 80 122 80 123 104 C121 109 117 108 115 113 C113 117 110 116 109 107 C103 112 96 106 93 110 C91 123 84 123 82 111 C75 108 70 112 66 107 C63 117 58 117 56 108 C52 111 44 110 37 104 Z" fill="url(#bk-glaze)"/>
  <ellipse cx="62" cy="92" rx="14" ry="6" fill="url(#bk-gloss)" transform="rotate(-18 62 92)"/>
  <ellipse cx="55" cy="96" rx="6" ry="2.6" fill="#fff" opacity="0.9" transform="rotate(-24 55 96)"/>
  <g fill="#7BE0BC"><rect x="76" y="93" width="7" height="2.6" rx="1.3" transform="rotate(30 79 94)"/><rect x="94" y="98" width="7" height="2.6" rx="1.3" transform="rotate(-20 97 99)"/></g>
  <g fill="#FFD58A"><rect x="66" y="100" width="7" height="2.6" rx="1.3" transform="rotate(-40 69 101)"/><rect x="104" y="94" width="7" height="2.6" rx="1.3" transform="rotate(50 107 95)"/></g>
  <circle cx="82" cy="76" r="12" fill="url(#bk-cherry)"/>
  <ellipse cx="78" cy="71" rx="4" ry="2.2" fill="#fff" opacity="0.9" transform="rotate(-30 78 71)"/>
  <path d="M82 65 Q88 53 98 55" fill="none" stroke="#3E7A4A" stroke-width="2.6" stroke-linecap="round"/>
</svg>
  `,
};
