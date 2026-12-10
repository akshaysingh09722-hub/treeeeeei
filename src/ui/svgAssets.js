(function (global) {
  "use strict";

  var MM = global.MergeMeadow = global.MergeMeadow || {};

  function getLogoSVG() {
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="logoBg" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#8DE67B"/><stop offset="100%" stop-color="#3E9A42"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect x="2" y="2" width="36" height="36" rx="12" fill="url(#logoBg)" stroke="#FFFDF5" stroke-width="2.2"/>' +
      '<path d="M20 30V18" stroke="#FFFDF5" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M20 22c-7 0-10-6-8-10 5 0 8 4 8 10z" fill="#D9F99D"/>' +
      '<path d="M20 19c7 0 10-6 8-10-5 0-8 4-8 10z" fill="#FEF08A"/>' +
      '<circle cx="29" cy="11" r="2.2" fill="#FFF"/>' +
    '</svg>';
  }

  function getCurrencySVG(type) {
    if (type === "coin") {
      return '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<defs><radialGradient id="cg" cx="35%" cy="30%"><stop offset="0%" stop-color="#FFF3A1"/><stop offset="60%" stop-color="#F7B32B"/><stop offset="100%" stop-color="#C87D0A"/></radialGradient></defs>' +
        '<circle cx="16" cy="16" r="14" fill="url(#cg)" stroke="#B86E00" stroke-width="2"/>' +
        '<circle cx="16" cy="16" r="10" fill="none" stroke="#FFE78C" stroke-width="1.5"/>' +
        '<path d="M16 9v14M13 13c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5-1.5 2-3 2.5-3 1-3 2.5 1.3 2.5 3 2.5 3-1 3-2.5" stroke="#9B5800" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
      '</svg>';
    }
    if (type === "gem") {
      return '<svg viewBox="0 0 32 32" aria-hidden="true">' +
        '<defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F3C4FF"/><stop offset="52%" stop-color="#B16CE8"/><stop offset="100%" stop-color="#6B2FA0"/></linearGradient></defs>' +
        '<polygon points="9,5 23,5 29,13 16,28 3,13" fill="url(#gg)" stroke="#5B2190" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<polygon points="9,5 23,5 19,13 13,13" fill="#F8E1FF" opacity="0.72"/>' +
        '<polygon points="13,13 19,13 16,28" fill="#8C48C7" opacity="0.5"/>' +
      '</svg>';
    }
    return '<svg viewBox="0 0 32 32" aria-hidden="true">' +
      '<defs><linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#A7F3D0"/><stop offset="55%" stop-color="#2FB889"/><stop offset="100%" stop-color="#147D59"/></linearGradient></defs>' +
      '<path d="M18 3L7 18h8l-2 11 12-16h-8z" fill="url(#eg)" stroke="#0F6346" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M17 6l-6 9h4" stroke="#E6FFF5" stroke-width="1.4" stroke-linecap="round" fill="none"/>' +
    '</svg>';
  }

  // Cohesive botanical soft-3D family for V1.0 Tiers 0..7
  function getTierSVG(tier) {
    switch (tier) {
      case 0: // Basic Seed
        return '<svg viewBox="0 0 64 64">' +
          '<ellipse cx="32" cy="53" rx="14" ry="4.5" fill="rgba(75,55,25,0.16)"/>' +
          '<path d="M32 13C21 22 17 35 21 45c3 6 19 6 22 0 4-10 0-23-11-32z" fill="#9D6B3B" stroke="#6E4722" stroke-width="2.2"/>' +
          '<path d="M32 14c-6 8-7 20-4 29 2 4 8 4 10 0 3-9 0-21-6-29z" fill="#C48F59"/>' +
          '<ellipse cx="27" cy="29" rx="3" ry="6" transform="rotate(-18 27 29)" fill="#F6D8AA" opacity="0.72"/>' +
          '<path d="M32 14c3-5 9-6 12-2-3 4-7 5-12 2z" fill="#7AD154" stroke="#3F8928" stroke-width="1.6"/>' +
        '</svg>';
      case 1: // Small Sprout
        return '<svg viewBox="0 0 64 64">' +
          '<ellipse cx="32" cy="53" rx="15" ry="4.5" fill="rgba(75,55,25,0.16)"/>' +
          '<ellipse cx="32" cy="51" rx="13" ry="4.2" fill="#8B6239"/>' +
          '<path d="M32 50V26" stroke="#4D9C3B" stroke-width="4.6" stroke-linecap="round"/>' +
          '<path d="M32 32C19 32 13 22 17 15c9 0 15 7 15 17z" fill="#82E361" stroke="#3B872C" stroke-width="2"/>' +
          '<path d="M32 29C45 29 51 19 47 12c-9 0-15 7-15 17z" fill="#5CC443" stroke="#3B872C" stroke-width="2"/>' +
          '<circle cx="22" cy="20" r="2.6" fill="#E0F7FF" stroke="#7CCCE8" stroke-width="1"/>' +
        '</svg>';
      case 2: // Young Plant
        return '<svg viewBox="0 0 64 64">' +
          '<ellipse cx="32" cy="55" rx="16" ry="4.2" fill="rgba(75,55,25,0.15)"/>' +
          '<path d="M20 35h24l-3 18H23z" fill="#DC804D" stroke="#9C4D24" stroke-width="2" stroke-linejoin="round"/>' +
          '<rect x="17" y="31" width="30" height="6" rx="3" fill="#EE9967" stroke="#9C4D24" stroke-width="2"/>' +
          '<path d="M32 31V18M26 31l-5-10M38 31l5-10" stroke="#3D8A35" stroke-width="2.8" stroke-linecap="round"/>' +
          '<ellipse cx="32" cy="14" rx="7" ry="5" fill="#77DC5E" stroke="#2F7A29" stroke-width="1.8"/>' +
          '<ellipse cx="19" cy="20" rx="6.5" ry="4.5" transform="rotate(-25 19 20)" fill="#63CF4B" stroke="#2F7A29" stroke-width="1.8"/>' +
          '<ellipse cx="45" cy="20" rx="6.5" ry="4.5" transform="rotate(25 45 20)" fill="#54BC40" stroke="#2F7A29" stroke-width="1.8"/>' +
        '</svg>';
      case 3: // Flowering Plant
        return '<svg viewBox="0 0 64 64">' +
          '<ellipse cx="32" cy="54" rx="16" ry="4.2" fill="rgba(75,55,25,0.15)"/>' +
          '<path d="M32 52V28" stroke="#3D9136" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M32 42c-9 0-14-5-14-10 7 0 12 4 14 10z" fill="#6CD158" stroke="#2F7A29" stroke-width="1.8"/>' +
          '<path d="M32 39c9 0 14-5 14-10-7 0-12 4-14 10z" fill="#59BD48" stroke="#2F7A29" stroke-width="1.8"/>' +
          '<circle cx="32" cy="16" r="6" fill="#F9A8D4" stroke="#BE3E82" stroke-width="1.6"/>' +
          '<circle cx="24" cy="22" r="6" fill="#F472B6" stroke="#BE3E82" stroke-width="1.6"/>' +
          '<circle cx="40" cy="22" r="6" fill="#F472B6" stroke="#BE3E82" stroke-width="1.6"/>' +
          '<circle cx="27" cy="29" r="5.5" fill="#FBCFE8" stroke="#BE3E82" stroke-width="1.6"/>' +
          '<circle cx="37" cy="29" r="5.5" fill="#FBCFE8" stroke="#BE3E82" stroke-width="1.6"/>' +
          '<circle cx="32" cy="23" r="5.5" fill="#FDE047" stroke="#D97706" stroke-width="1.5"/>' +
        '</svg>';
      case 4: // Small Bush
        return '<svg viewBox="0 0 64 64">' +
          '<ellipse cx="32" cy="54" rx="19" ry="4.5" fill="rgba(75,55,25,0.16)"/>' +
          '<circle cx="21" cy="37" r="12" fill="#46A844" stroke="#286E2B" stroke-width="2"/>' +
          '<circle cx="43" cy="37" r="12" fill="#3B953A" stroke="#286E2B" stroke-width="2"/>' +
          '<circle cx="32" cy="27" r="15" fill="#5EC757" stroke="#286E2B" stroke-width="2"/>' +
          '<circle cx="28" cy="21" r="6.5" fill="#89E27A" opacity="0.55"/>' +
          '<circle cx="22" cy="35" r="3.6" fill="#F43F5E" stroke="#9F1239" stroke-width="1.3"/>' +
          '<circle cx="35" cy="25" r="3.6" fill="#FB7185" stroke="#9F1239" stroke-width="1.3"/>' +
          '<circle cx="42" cy="38" r="3.6" fill="#F43F5E" stroke="#9F1239" stroke-width="1.3"/>' +
          '<circle cx="30" cy="41" r="3.2" fill="#FDE047" stroke="#B45309" stroke-width="1.2"/>' +
        '</svg>';
      case 5: // Blossom Tree
        return '<svg viewBox="0 0 64 64">' +
          '<ellipse cx="32" cy="55" rx="17" ry="4.5" fill="rgba(75,55,25,0.16)"/>' +
          '<path d="M28 54c1-10 1-16 0-22h8c-1 6-1 12 0 22z" fill="#8C5932" stroke="#5E381B" stroke-width="2"/>' +
          '<circle cx="21" cy="29" r="11.5" fill="#F9A8D4" stroke="#B84481" stroke-width="1.8"/>' +
          '<circle cx="43" cy="29" r="11.5" fill="#F472B6" stroke="#B84481" stroke-width="1.8"/>' +
          '<circle cx="32" cy="20" r="13.5" fill="#FBCFE8" stroke="#B84481" stroke-width="1.8"/>' +
          '<circle cx="28" cy="16" r="3.2" fill="#FFFBEB"/>' +
          '<circle cx="39" cy="27" r="2.8" fill="#FFFBEB"/>' +
          '<circle cx="20" cy="28" r="2.8" fill="#FFFBEB"/>' +
        '</svg>';
      case 6: // Golden Sunbloom
        return '<svg viewBox="0 0 64 64">' +
          '<ellipse cx="32" cy="55" rx="15" ry="4" fill="rgba(75,55,25,0.15)"/>' +
          '<path d="M32 54V30" stroke="#3F8E35" stroke-width="4.2" stroke-linecap="round"/>' +
          '<path d="M32 44c-9 0-13-5-13-10 6 0 11 4 13 10z" fill="#68C852" stroke="#31752A" stroke-width="1.6"/>' +
          '<g transform="translate(32 23)">' +
            '<circle r="15" fill="#FBBF24" stroke="#D97706" stroke-width="1.8"/>' +
            '<path d="M0-20L4-10 -4-10zM0 20L4 10 -4 10zM-20 0L-10 4 -10-4zM20 0L10 4 10-4z" fill="#FDE047" stroke="#D97706" stroke-width="1.2"/>' +
            '<path d="M-14-14L-5-8 -8-5zM14 14L5 8 8 5zM-14 14L-8 5 -5 8zM14-14L8-5 5-8z" fill="#FDE047" stroke="#D97706" stroke-width="1.2"/>' +
            '<circle r="8" fill="#92400E" stroke="#78350F" stroke-width="1.6"/>' +
            '<circle cx="-2.5" cy="-2.5" r="2.2" fill="#FEF08A" opacity="0.75"/>' +
          '</g>' +
        '</svg>';
      case 7: // Magical Plant
        return '<svg viewBox="0 0 64 64">' +
          '<circle cx="32" cy="30" r="23" fill="rgba(192,132,252,0.22)"/>' +
          '<path d="M32 54V33" stroke="#0D9488" stroke-width="4" stroke-linecap="round"/>' +
          '<ellipse cx="32" cy="49" rx="16" ry="4.5" fill="#5EEAD4" stroke="#0F766E" stroke-width="1.6"/>' +
          '<path d="M32 10c7 8 10 18 0 28-10-10-7-20 0-28z" fill="#E879F9" stroke="#86198F" stroke-width="1.8"/>' +
          '<path d="M14 23c10 1 16 9 15 19-11-1-17-9-15-19z" fill="#60A5FA" stroke="#1D4ED8" stroke-width="1.8"/>' +
          '<path d="M50 23c-10 1-16 9-15 19 11-1 17-9 15-19z" fill="#A78BFA" stroke="#6D28D9" stroke-width="1.8"/>' +
          '<circle cx="32" cy="26" r="4.5" fill="#FEF08A" stroke="#D97706" stroke-width="1.4"/>' +
        '</svg>';
      case 8: // Crystal Lotus
        return '<svg viewBox="0 0 64 64">' +
          '<ellipse cx="32" cy="49" rx="22" ry="6" fill="#2DD4BF" stroke="#0F766E" stroke-width="1.8"/>' +
          '<path d="M32 12c7 9 10 19 0 30-10-11-7-21 0-30z" fill="#99F6E4" stroke="#0D9488" stroke-width="1.8"/>' +
          '<path d="M14 23c10 2 16 10 15 21-11-1-17-10-15-21z" fill="#5EEAD4" stroke="#0D9488" stroke-width="1.8"/>' +
          '<path d="M50 23c-10 2-16 10-15 21 11-1 17-10 15-21z" fill="#5EEAD4" stroke="#0D9488" stroke-width="1.8"/>' +
          '<circle cx="32" cy="26" r="4" fill="#FEF08A"/>' +
        '</svg>';
      case 9: // Moonlit Willow
        return '<svg viewBox="0 0 64 64">' +
          '<circle cx="47" cy="15" r="7" fill="#FEF08A" opacity="0.9"/>' +
          '<path d="M28 54c1-12 2-18 0-24h8c-2 6-1 12 0 24z" fill="#64748B" stroke="#334155" stroke-width="2"/>' +
          '<path d="M14 28C14 14 50 14 50 28c0 12-5 16-8 16-2 0-3-8-10-8s-8 8-10 8c-3 0-8-4-8-16z" fill="#60A5FA" stroke="#1E40AF" stroke-width="2"/>' +
          '<path d="M20 26v16M27 23v18M37 23v18M44 26v16" stroke="#DBEAFE" stroke-width="2" stroke-linecap="round"/>' +
        '</svg>';
      case 10: // Starlight Oak
        return '<svg viewBox="0 0 64 64">' +
          '<ellipse cx="32" cy="55" rx="18" ry="4.5" fill="rgba(161,98,7,0.22)"/>' +
          '<path d="M26 54c2-11 2-17 0-24h12c-2 7-2 13 0 24z" fill="#92400E" stroke="#451A03" stroke-width="2"/>' +
          '<circle cx="20" cy="29" r="11" fill="#FACC15" stroke="#B45309" stroke-width="2"/>' +
          '<circle cx="44" cy="29" r="11" fill="#EAB308" stroke="#B45309" stroke-width="2"/>' +
          '<circle cx="32" cy="20" r="14" fill="#FDE047" stroke="#B45309" stroke-width="2"/>' +
          '<circle cx="32" cy="18" r="4.5" fill="#FFFBEB"/>' +
        '</svg>';
      default: // Tier 11: Nature Spirit
        return '<svg viewBox="0 0 64 64">' +
          '<circle cx="32" cy="32" r="24" fill="rgba(232,121,249,0.22)"/>' +
          '<path d="M14 28c-6-9 2-17 12-9 3 3 5 8 5 12-6 3-13 2-17-3z" fill="#A7F3D0" stroke="#059669" stroke-width="1.5"/>' +
          '<path d="M50 28c6-9-2-17-12-9-3 3-5 8-5 12 6 3 13 2 17-3z" fill="#A7F3D0" stroke="#059669" stroke-width="1.5"/>' +
          '<path d="M23 50c2-11 4-18 9-18s7 7 9 18c-6 3-12 3-18 0z" fill="#E879F9" stroke="#86198F" stroke-width="1.8"/>' +
          '<circle cx="32" cy="24" r="8" fill="#FFF5E1" stroke="#A21CAF" stroke-width="1.8"/>' +
          '<path d="M24 21c3-7 13-7 16 0-3-2-13-2-16 0z" fill="#4ADE80" stroke="#15803D" stroke-width="1.4"/>' +
          '<circle cx="29.5" cy="24" r="1.3" fill="#4A2545"/><circle cx="34.5" cy="24" r="1.3" fill="#4A2545"/>' +
          '<path d="M32 6l1.8 4L38 11.8 34 13.5 32 17.5l-2-4-4-1.7 4.2-1.8z" fill="#FDE047"/>' +
        '</svg>';
    }
  }

  function getCharacterSVG(charId) {
    if (charId === "bunny") {
      var hasCrown = MM.State && MM.State.get().cosmeticsUnlocked && MM.State.get().cosmeticsUnlocked.indexOf("royal_bunny_outfit") !== -1;
      return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<circle cx="32" cy="34" r="26" fill="#DCFCE7" stroke="#86EFAC" stroke-width="2"/>' +
        '<ellipse cx="24" cy="18" rx="4.5" ry="11" transform="rotate(-10 24 18)" fill="#FFF7ED" stroke="#9A7B56" stroke-width="1.8"/>' +
        '<ellipse cx="40" cy="18" rx="4.5" ry="11" transform="rotate(10 40 18)" fill="#FFF7ED" stroke="#9A7B56" stroke-width="1.8"/>' +
        '<ellipse cx="24" cy="19" rx="2" ry="6" transform="rotate(-10 24 19)" fill="#FBCFE8"/>' +
        '<ellipse cx="40" cy="19" rx="2" ry="6" transform="rotate(10 40 19)" fill="#FBCFE8"/>' +
        (hasCrown
          ? '<polygon points="22,25 25,15 32,21 39,15 42,25" fill="#FACC15" stroke="#B45309" stroke-width="1.4"/>'
          : '<ellipse cx="32" cy="24" rx="16" ry="4" fill="#FDE68A" stroke="#D97706" stroke-width="1.5"/>') +
        '<circle cx="32" cy="37" r="13" fill="#FFF7ED" stroke="#9A7B56" stroke-width="1.8"/>' +
        '<circle cx="27" cy="36" r="1.8" fill="#3E3022"/><circle cx="37" cy="36" r="1.8" fill="#3E3022"/>' +
        '<circle cx="23" cy="40" r="2.2" fill="#F9A8D4" opacity="0.7"/><circle cx="41" cy="40" r="2.2" fill="#F9A8D4" opacity="0.7"/>' +
        '<polygon points="30,39 34,39 32,41.5" fill="#F472B6"/>' +
      '</svg>';
    }
    if (charId === "mia") {
      return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<circle cx="32" cy="34" r="26" fill="#F3E8FF" stroke="#D8B4FE" stroke-width="2"/>' +
        '<path d="M12 30c-5-8 2-15 11-8 3 3 5 8 5 11-6 2-12 1-16-3z" fill="#BAE6FD" stroke="#60A5FA" stroke-width="1.4"/>' +
        '<path d="M52 30c5-8-2-15-11-8-3 3-5 8-5 11 6 2 12 1 16-3z" fill="#BAE6FD" stroke="#60A5FA" stroke-width="1.4"/>' +
        '<path d="M20 34c0-10 24-10 24 0v10H20z" fill="#A855F7"/>' +
        '<circle cx="32" cy="35" r="11" fill="#FFE4D6" stroke="#7E22CE" stroke-width="1.6"/>' +
        '<path d="M21 31c4-8 18-8 22 0-4-2-18-2-22 0z" fill="#C084FC"/>' +
        '<circle cx="28" cy="36" r="1.7" fill="#3B0764"/><circle cx="36" cy="36" r="1.7" fill="#3B0764"/>' +
        '<path d="M29 41q3 2.5 6 0" stroke="#BE185D" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
        '<path d="M32 15l1.6 3.2L37 19.5l-3.4 1.3L32 24l-1.6-3.2L27 19.5l3.4-1.3z" fill="#FDE047"/>' +
      '</svg>';
    }
    if (charId === "oliver") {
      return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<circle cx="32" cy="34" r="26" fill="#FEF3C7" stroke="#FCD34D" stroke-width="2"/>' +
        '<circle cx="32" cy="36" r="12.5" fill="#FDE0C2" stroke="#92400E" stroke-width="1.6"/>' +
        '<path d="M20 38c1 9 23 9 24 0-3 3-21 3-24 0z" fill="#92400E"/>' +
        '<path d="M20 28c0-9 24-9 24 0z" fill="#4ADE80" stroke="#15803D" stroke-width="1.6"/>' +
        '<rect x="17" y="27" width="30" height="4" rx="2" fill="#22C55E" stroke="#15803D" stroke-width="1.4"/>' +
        '<circle cx="28" cy="35" r="1.7" fill="#3E3022"/><circle cx="36" cy="35" r="1.7" fill="#3E3022"/>' +
        '<path d="M29 41q3 2 6 0" stroke="#78350F" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
      '</svg>';
    }
    // Little Fox
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="32" cy="34" r="26" fill="#FFEDD5" stroke="#FDBA74" stroke-width="2"/>' +
      '<polygon points="18,30 20,15 30,25" fill="#F97316" stroke="#9A3412" stroke-width="1.6"/>' +
      '<polygon points="46,30 44,15 34,25" fill="#F97316" stroke="#9A3412" stroke-width="1.6"/>' +
      '<ellipse cx="32" cy="37" rx="14" ry="12" fill="#FB923C" stroke="#9A3412" stroke-width="1.8"/>' +
      '<path d="M20 39c4 7 20 7 24 0-5 2-19 2-24 0z" fill="#FFF7ED"/>' +
      '<circle cx="27" cy="35" r="1.8" fill="#291D16"/><circle cx="37" cy="35" r="1.8" fill="#291D16"/>' +
      '<circle cx="32" cy="41" r="2.2" fill="#291D16"/>' +
      '<path d="M24 49h16" stroke="#22C55E" stroke-width="4" stroke-linecap="round"/>' +
    '</svg>';
  }

  function getCollectibleSVG(color, eventId) {
    if (eventId === "butterfly_festival") {
      return '<svg viewBox="0 0 64 64">' +
        '<path d="M30 30C18 14 8 22 14 34c4 7 12 6 16 2z" fill="' + color + '" stroke="#3E3022" stroke-width="1.8"/>' +
        '<path d="M34 30c12-16 22-8 16 4-4 7-12 6-16 2z" fill="' + color + '" stroke="#3E3022" stroke-width="1.8"/>' +
        '<path d="M30 36c-9 4-12 14-4 17 5 2 8-4 6-12z" fill="' + color + '" opacity="0.85" stroke="#3E3022" stroke-width="1.6"/>' +
        '<path d="M34 36c9 4 12 14 4 17-5 2-8-4-6-12z" fill="' + color + '" opacity="0.85" stroke="#3E3022" stroke-width="1.6"/>' +
        '<rect x="30" y="22" width="4" height="24" rx="2" fill="#3E3022"/>' +
        '<circle cx="21" cy="28" r="2.5" fill="#FFF" opacity="0.7"/><circle cx="43" cy="28" r="2.5" fill="#FFF" opacity="0.7"/>' +
      '</svg>';
    }
    return '<svg viewBox="0 0 64 64">' +
      '<circle cx="32" cy="32" r="18" fill="' + color + '" stroke="#3E3022" stroke-width="2"/>' +
      '<circle cx="32" cy="32" r="8" fill="#FFFBEB"/>' +
      '<path d="M32 10v8M32 46v8M10 32h8M46 32h8" stroke="#FFFBEB" stroke-width="3" stroke-linecap="round"/>' +
    '</svg>';
  }

  MM.SVG = {
    getLogoSVG: getLogoSVG,
    getCurrencySVG: getCurrencySVG,
    getTierSVG: getTierSVG,
    getCharacterSVG: getCharacterSVG,
    getCollectibleSVG: getCollectibleSVG
  };
})(window);
