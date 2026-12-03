// Web Speech exposes voice labels, not a reliable quality or gender field.
// Do not play an ordinary, unlabelled, or known synthetic/basic voice.
export function isNaturalDeviceVoice(voice) {
 const label=[voice?.name,voice?.voiceURI].filter(Boolean).join(' ');
 return /\b(natural|neural|premium|enhanced|hochwertig|erweitert)\b/i.test(label) &&
  !/espeak|mbrola|robot|festival|flite|pico|svox|\bsam\b|compact|legacy|basic|standard/i.test(label);
}
