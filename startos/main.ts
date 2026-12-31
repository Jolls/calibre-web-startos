import { T } from '@start9labs/start-sdk'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  adminUsername,
  appUid,
  copyMounts,
  dataMounts,
  formatBytes,
  uiPort,
  usableForLibrary,
} from './utils'

const libraryCheckId = 'library' as const

// Copies the library at /books to /target, and picks up where a stopped copy
// left off: cp sets a file's time only once it is complete, so a file whose
// size or time differs from the original is a partial one and is copied again.
// A failed copy keeps no metadata.db, so it can't be mistaken for a library.
const copyScript = `set -eu
trap 'rm -f /target/metadata.db; chown -R ${appUid}:${appUid} /target' EXIT
cd /target
find . ! -type d -exec sh -c 'for f; do
  [ ! -e "/books/$f" ] || [ "$(stat -c "%s %Y" "$f")" = "$(stat -c "%s %Y" "/books/$f")" ] || rm -f "$f"
done' sh {} +
cp -a --reflink=auto --update=none /books/. /target/
chown -R ${appUid}:${appUid} /target
trap - EXIT`

const libraryProblem = (effects: T.Effects, message: string) =>
  sdk.Daemons.of(effects).addHealthCheck(libraryCheckId, {
    ready: {
      display: i18n('Library'),
      gracePeriod: 0,
      trigger: sdk.trigger.onceTrigger,
      fn: () => ({ result: 'failure', message }),
    },
    requires: [],
  })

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
  const pending = await storeJson.read((s) => s.pendingLibrary).const(effects)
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
    if (problem) return libraryProblem(effects, problem)
    volume = { id: sharedVolumeId, subpath: sharedVolumeSubpath || null }
  }

  // Set Library Location chose an empty folder. Only the copy runs; saving the
  // new location re-runs main, which then starts Calibre-Web there.
  if (pending) {
    const { sharedVolumeId: id, sharedVolumeSubpath: subpath } = pending
    const grant = id
      ? (await sdk.getSharedVolumes(effects).const()).find((v) => v.id === id)
      : undefined
    if (
      id &&
      (!grant ||
        !usableForLibrary(grant) ||
        grant.availability === 'unavailable')
    ) {
      return libraryProblem(
        effects,
        i18n(
          'The library cannot be copied, because the shared volume chosen for it is missing, read-only, or not available. Reconnect it or give Calibre-Web read/write access again, or run Set Library Location to choose another place.',
        ),
      )
    }
    const path = grant
      ? [grant.name, subpath].filter(Boolean).join('/')
      : (pending.libraryPath ?? '')
    const copySub = sdk.SubContainer.of(
      effects,
      { imageId: 'calibre-web' },
      copyMounts(volume ? null : libraryPath, volume, {
        libraryPath: pending.libraryPath,
        volume: id ? { id, subpath: subpath || null } : null,
      }),
      'copy-library-sub',
    )

    return sdk.Daemons.of(effects)
      .addOneshot('copy-library', {
        subcontainer: copySub,
        exec: {
          fn: async (sub, abort) => {
            const res = await sub.exec(['sh', '-c', copyScript], {
              user: 'root',
              timeout: null,
              abort,
            })
            // Stopped part-way: the next start resumes the copy.
            if (abort.aborted) return null
            const copied = res.exitCode === 0
            await storeJson.merge(
              effects,
              {
                pendingLibrary: null,
                ...(copied
                  ? {
                      libraryPath: pending.libraryPath,
                      sharedVolumeId: id,
                      ...(id ? { sharedVolumeSubpath: subpath } : {}),
                    }
                  : {}),
              },
              { allowWriteAfterConst: true },
            )
            await sdk.notification.create(
              effects,
              copied
                ? {
                    level: 'success',
                    title: i18n('Library Copied'),
                    message: i18n(
                      'Calibre-Web now uses the library in ${path}. The previous library was left where it was.',
                      { path },
                    ),
                  }
                : {
                    level: 'error',
                    title: i18n('Library Copy Failed'),
                    message: i18n(
                      'The library could not be copied to ${path}, so Calibre-Web still uses the previous one. Delete the partial copy in that folder before you try again.',
                      { path },
                    ),
                    data: String(res.stderr).trim().slice(-2000),
                  },
            )
            return null
          },
        },
        requires: [],
      })
      .addHealthCheck('copy-library-progress', {
        ready: {
          display: i18n('Library Copy'),
          gracePeriod: 0,
          fn: async (signal) => {
            const res = await copySub.exec(['du', '-sb', '/target', '/books'], {
              user: 'root',
              timeout: null,
              abort: signal,
            })
            const [done, total] = String(res.stdout)
              .split('\n')
              .map((line) => parseInt(line) || 0)
            return {
              result: 'loading',
              message: i18n(
                'Copied ${done} of ${total}. Calibre-Web opens when the copy is finished. If you stop it, the copy continues the next time it starts.',
                {
                  done: formatBytes(Math.min(done, total)),
                  total: formatBytes(total),
                },
              ),
            }
          },
        },
        requires: [],
      })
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
