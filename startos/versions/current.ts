import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.6.28:0',
  releaseNotes: {
    en_US:
      'Updates Calibre-Web to 0.6.28: a refreshed interface with theme support (CaliBlur is now a separate theme), better EPUB 3 metadata and cover detection, faster PDF reading, more reliable Kobo sync, and fixes for missing permission checks on editing and shelf arrangement. The library can now be kept on a StartOS shared volume, chosen in Set Library Location. Requires StartOS 0.4.3 or later.',
    es_ES:
      'Actualiza Calibre-Web a 0.6.28: interfaz renovada con soporte de temas (CaliBlur pasa a ser un tema aparte), mejor detección de metadatos y portadas EPUB 3, lectura de PDF más rápida, sincronización con Kobo más fiable y correcciones de comprobaciones de permisos ausentes al editar y al ordenar estanterías. La biblioteca ahora puede guardarse en un volumen compartido de StartOS, elegido en Establecer ubicación de la biblioteca. Requiere StartOS 0.4.3 o posterior.',
    de_DE:
      'Aktualisiert Calibre-Web auf 0.6.28: überarbeitete Oberfläche mit Theme-Unterstützung (CaliBlur ist jetzt ein eigenes Theme), bessere Erkennung von EPUB-3-Metadaten und -Covern, schnelleres PDF-Lesen, zuverlässigere Kobo-Synchronisierung und Korrekturen fehlender Berechtigungsprüfungen beim Bearbeiten und beim Anordnen von Regalen. Die Bibliothek kann jetzt auf einem gemeinsamen StartOS-Volume liegen, auszuwählen unter Bibliotheksort festlegen. Erfordert StartOS 0.4.3 oder neuer.',
    pl_PL:
      'Aktualizuje Calibre-Web do wersji 0.6.28: odświeżony interfejs z obsługą motywów (CaliBlur jest teraz osobnym motywem), lepsze wykrywanie metadanych i okładek EPUB 3, szybsze czytanie PDF, bardziej niezawodna synchronizacja z Kobo oraz poprawki brakujących sprawdzeń uprawnień przy edycji i porządkowaniu półek. Bibliotekę można teraz przechowywać na woluminie współdzielonym StartOS, wybieranym w akcji Ustaw lokalizację biblioteki. Wymaga StartOS 0.4.3 lub nowszego.',
    fr_FR:
      'Met à jour Calibre-Web vers 0.6.28 : interface rafraîchie avec prise en charge des thèmes (CaliBlur devient un thème à part), meilleure détection des métadonnées et couvertures EPUB 3, lecture PDF plus rapide, synchronisation Kobo plus fiable et correction de vérifications d’autorisations manquantes lors de l’édition et du rangement des étagères. La bibliothèque peut désormais être conservée sur un volume partagé StartOS, choisi dans Définir l’emplacement de la bibliothèque. Nécessite StartOS 0.4.3 ou une version ultérieure.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
