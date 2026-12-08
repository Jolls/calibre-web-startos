import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.6.27:1',
  releaseNotes: {
    en_US: 'Initial release for StartOS. Requires StartOS 0.4.2 or later.',
    es_ES:
      'Lanzamiento inicial para StartOS. Requiere StartOS 0.4.2 o posterior.',
    de_DE:
      'Erstveröffentlichung für StartOS. Erfordert StartOS 0.4.2 oder neuer.',
    pl_PL: 'Pierwsze wydanie dla StartOS. Wymaga StartOS 0.4.2 lub nowszego.',
    fr_FR:
      'Version initiale pour StartOS. Nécessite StartOS 0.4.2 ou une version ultérieure.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
