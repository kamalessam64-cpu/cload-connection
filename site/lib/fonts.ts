import "@/app/fonts.css";

// The fonts are self-hosted copies of the Google fonts (public/fonts, declared in app/fonts.css with the same
// unicode ranges), so a build never has to reach fonts.googleapis.com. Each export sets one CSS variable.
// Arabic text falls back from Cairo to Barlow in globals.css; there is no auto-generated Arial fallback.
type Font = { variable: string };

// Body text: Barlow, the sports pairing for the Barlow Condensed headlines, at a normal reading weight.
export const latinFont: Font = { variable: "peak-font-latin" };

// Certificates keep the typeface they were first issued with.
export const certificateSans: Font = { variable: "peak-font-cert-sans" };

export const arabicFont: Font = { variable: "peak-font-arabic" };

// Handwriting face for the instructor signature on certificates.
export const signatureFont: Font = { variable: "peak-font-signature" };

// Engraved-style serif for certificate headings and the recipient's name.
export const certificateSerif: Font = { variable: "peak-font-cert" };

// Bold condensed italic for athletic headlines (Arabic headlines use Cairo 800 instead).
export const displayFont: Font = { variable: "peak-font-display" };
