/**
 * Joker_checkmate.com – Angaben zum Betreiber (für Kontakt/Impressum und Datenschutzerklärung).
 *
 * BITTE AUSFÜLLEN: Das Schweizer Datenschutzgesetz (Art. 19 DSG) und die DSGVO verlangen,
 * dass die Identität und die Kontaktdaten des Verantwortlichen genannt werden.
 * Solange name/email leer sind, verweist die Seite auf das öffentliche GitHub-Konto.
 */
const SITE_CONFIG = {
    operatorName: '',          // z. B. 'Vorname Nachname'
    email: '',                 // z. B. 'kontakt@example.ch' (am besten eine eigene Adresse für die Website)
    location: '',              // z. B. 'Kanton Luzern, Schweiz' – für ein privates Projekt genügt Ort/Land
    githubUser: 'neunerfranzel-oss',
    repoUrl: 'https://github.com/neunerfranzel-oss/Joker_checkmate',
    siteUrl: 'https://neunerfranzel-oss.github.io/Joker_checkmate/',
    lastUpdated: '2026-12-30',

    // Online-Modus (Supabase). Beide Werte findest du im Supabase-Dashboard unter
    // Project Settings → API ("Project URL" und "anon public" Key). Der anon-Key ist
    // öffentlich gedacht und darf hier stehen; den service_role-Key NIE hier eintragen.
    supabaseUrl: '',
    supabaseAnonKey: ''
};

if (typeof module !== 'undefined') module.exports = { SITE_CONFIG };
