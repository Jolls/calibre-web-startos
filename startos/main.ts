import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { adminUsername, appUid, dataMounts, uiPort } from './utils'

const libraryCheckId = 'library' as const

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Calibre-Web!'))

  const adminPassword = await storeJson
    .read((s) => s.adminPassword)
    .const(effects)
  const libraryPath = await storeJson.read((s) => s.libraryPath).const(effects)
  const sharedVolumeId = await storeJson
    .read((s) => s.sharedVolumeId)
    .const(effects)
  const sharedVolumeSubpath = await storeJson
    .read((s) => s.sharedVolumeSubpath)
    .const(effects)
  if (!adminPassword) {
    throw new Error('The admin password has not been set')
  }

  // Granting, revoking, renaming or changing the library's volume re-runs
  // main. Without read/write access to a usable volume there is no library,
  // so nothing is started and the check says why.
  let volume: { id: string; subpath: string | null } | null = null
  if (sharedVolumeId) {
    const grant = (await sdk.getSharedVolumes(effects).const()).find(
      (v) => v.id === sharedVolumeId,
    )
    const problem = !grant
      ? i18n(
          'Calibre-Web no longer has access to the shared volume that holds its library, so it is not running. Give it access again under Shared Volumes in StartOS, or run Set Library Location to choose another place.',
        )
      : grant.readonly
        ? i18n(
            'Calibre-Web has read-only access to ${name}, which holds its library, so it is not running. Change the access to read/write under Shared Volumes in StartOS, or run Set Library Location to choose another place.',
            { name: grant.name },
          )
        : grant.kind === 'network'
          ? i18n(
              "${name} is a network share, where Calibre's database can be damaged, so Calibre-Web is not running. Run Set Library Location to choose another place.",
              { name: grant.name },
            )
          : grant.availability === 'unavailable'
            ? i18n(
                '${name} is not available, so Calibre-Web is not running. It starts once the volume is available again.',
                { name: grant.name },
              )
            : null
    if (problem) {
      return sdk.Daemons.of(effects).addHealthCheck(libraryCheckId, {
        ready: {
          display: i18n('Library'),
          gracePeriod: 0,
          trigger: sdk.trigger.onceTrigger,
          fn: () => ({ result: 'failure', message: problem }),
        },
        requires: [],
      })
    }
    volume = { id: sharedVolumeId, subpath: sharedVolumeSubpath || null }
  }
  const mounts = dataMounts(volume ? null : libraryPath, volume)

  // Applies the stored password through Calibre-Web's own CLI, which also
  // enforces its password policy. A rename of the admin user in the web UI
  // leaves the stored password unapplied.
  const applyPassword = `cd /app/calibre-web && python3 cps.py -p /config/app.db -s "${adminUsername}:$ADMIN_PASSWORD" || echo "Could not set the password for '${adminUsername}'"`

  return sdk.Daemons.of(effects)
    .addOneshot('set-admin-password', {
      subcontainer: sdk.SubContainer.of(
        effects,
        { imageId: 'calibre-web' },
        mounts,
        'set-admin-password-sub',
      ),
      exec: {
        command: ['sh', '-c', applyPassword],
        env: { CALIBRE_DBPATH: '/config', ADMIN_PASSWORD: adminPassword },
        user: 'root',
      },
      requires: [],
    })
    .addDaemon('calibre-web', {
      subcontainer: sdk.SubContainer.of(
        effects,
        { imageId: 'calibre-web' },
        mounts,
        'calibre-web-sub',
      ),
      exec: {
        command: sdk.useEntrypoint(),
        // The image bundles s6-overlay, which must be PID 1.
        runAsInit: true,
        env: { PUID: String(appUid), PGID: String(appUid) },
      },
      ready: {
        display: i18n('Web Interface'),
        gracePeriod: 60_000,
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, uiPort, {
            successMessage: i18n('The web interface is ready'),
            errorMessage: i18n('The web interface is not ready'),
          }),
      },
      requires: ['set-admin-password'],
    })
})
