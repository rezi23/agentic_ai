// ============================================================================
// CENTRAL APPLICATION & BRANDING CONFIGURATION
// Mesin Proposal — BY VDE CORPORA (Local Persistence Workspace Mode)
// ============================================================================

export const APP_CONFIG = {
  appName: 'Mesin Proposal',
  appSubtitle: 'BY VDE CORPORA',
  appTagline: 'From Business Ideas to Investment-Ready Documents',
  companyName: 'VDE Corpora',
  companyDivision: 'Automated Investment Document & Advisory Platform',
  sandboxNotice:
    'LOCAL WORKSPACE MODE — Penyimpanan Draft & Simulasi Terstruktur Lokal (Siap Integrasi Supabase & Midtrans)',
  supportEmail: 'support@mesinproposal.com',
  supportPhone: '+62 811 9900 188',
  verifyBaseUrl: 'http://localhost:5173/?verify=',
  watermarkText: 'MESIN PROPOSAL • BY VDE CORPORA • WATERMARK EDITION',
  version: 'v1.2.0-vde',
  defaultUser: {
    fullName: 'Rizky Pratama',
    email: 'rizky.pratama@vdecorpora.id',
    whatsapp: '+62 812 8899 7700',
    companyName: 'PT Nusantara Kapital Mandiri',
    roleLabel: 'Managing Director',
  },
  aiProviders: {
    generator: {
      name: 'Provider-A (Narrative Synthesis Engine)',
      model: 'AlphaGen-Enterprise-v4',
      role: 'Penyusun Narasi Investasi & Struktur Dokumen',
    },
    verifier: {
      name: 'Provider-B (Red-Team Audit Engine)',
      model: 'BetaAudit-Verifier-v2',
      role: 'Verifikator Angka, Fakta & Anti-Halusinasi',
    },
  },
} as const;
