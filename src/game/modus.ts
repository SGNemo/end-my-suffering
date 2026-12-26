/** Schalter für die 3D-Probe: `#allesmodell3d` (`MODELL3D=1` vor den Werkzeugen). Eigene Datei, weil Haltungen, Abläufe und Figuren ihn schon beim Laden brauchen. */
export const MODELL = typeof location !== 'undefined' && location.hash.includes('modell3d') || !!(globalThis as { __MODELL3D?: boolean }).__MODELL3D;
