import { T } from '@start9labs/start-sdk'
import { defaultStore, storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  appUid,
  dataMounts,
  isNextExplorerInstalled,
  nextexplorerMounts,
  usableForLibrary,
  validLibraryFolder,
} from '../utils'

const { InputSpec, Value, Variants } = sdk

// The library being left is at $CURRENT, the one being adopted at $TARGET
// (empty for Calibre-Web storage). An empty folder is to receive a copy of the
// current library, which main makes at the next start because StartOS stops
// waiting for an action after two minutes; a folder that already holds a
// Calibre library is used as it is. Every check runs on a copy of the
// metadata.db of the library that will be used. $RESUME=1 means $TARGET may
// hold part of an earlier copy. $LOCATION, when set, must already exist.
// $FIX=1 first makes a library adopted on a shared volume writable by
// everyone, keeping its owner. $OWN=1 hands the whole library to Calibre-Web's
// user; a library adopted on a shared volume keeps its owner and must already
// be writable by that user. Exit codes: 10 no library to use, 12 failed
// database check, 13 book files missing, 14 folder holds other files, 15 not
// writable, 16 no such NextExplorer location, 17 no library in the folder and
// the current one unreachable. 14 and 17 print the libraries found under
// $ROOT. Success prints the book count, whether a copy is needed, and then
// those libraries.
const switchScript = `set -eu
COPY=0
libraries() (
  cd "$ROOT"
  find . -maxdepth 5 \\( -name '.?*' -o -path ./_users \\) -prune -o -type f -name metadata.db -print 2>/dev/null | head -n 5 | sed 's|/metadata.db$||; s|^\\./||'
)
FOUND=
if [ -n "$TARGET" ]; then
  if [ -n "$LOCATION" ]; then [ -d "$LOCATION" ] || exit 16; fi
  if [ "$RESUME" = 1 ] || [ ! -f "$TARGET/metadata.db" ]; then
    if [ "$RESUME" = 0 ] && [ -d "$TARGET" ] && [ -n "$(ls -A "$TARGET")" ]; then libraries >&2; exit 14; fi
    { [ -n "$CURRENT" ] && [ -f "$CURRENT/metadata.db" ]; } || { libraries >&2; exit 17; }
    FOUND=$(libraries)
    mkdir -p "$TARGET"
    COPY=1
  fi
else
  TARGET=/books
fi
LIBRARY=$TARGET
if [ "$COPY" = 1 ]; then LIBRARY=$CURRENT; fi
[ -f "$LIBRARY/metadata.db" ] || exit 10
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
cp "$LIBRARY/metadata.db" "$TMP/metadata.db"
cd "$TMP"
[ "$(sqlite3 metadata.db 'pragma integrity_check')" = ok ] || exit 12
[ "$(sqlite3 metadata.db "select count(*) from sqlite_master where type = 'table' and name in ('books', 'authors', 'data', 'library_id')")" = 4 ] || exit 12
cd "$LIBRARY"
missing=$(sqlite3 "$TMP/metadata.db" "select books.path || '/' || data.name || '.' || lower(data.format) from data join books on books.id = data.book" | while IFS= read -r f; do [ -f "$f" ] || printf '%s\\n' "$f"; done)
if [ -n "$missing" ]; then
  echo "$missing" | wc -l >&2
  echo "$missing" | head -n 3 >&2
  exit 13
fi
if [ "$COPY" = 0 ] && [ "$TARGET" != /books ]; then
  if [ "$OWN" = 1 ]; then
    chown -R ${appUid}:${appUid} "$TARGET"
  else
    if [ "$FIX" = 1 ]; then chmod -R a+rwX "$TARGET" || true; fi
    setpriv --reuid=${appUid} --regid=${appUid} --clear-groups sh -c '[ -w . ] && [ -w metadata.db ] && [ -z "$(find . ! -writable -print -quit)" ]' || exit 15
  fi
fi
NEWID=$(sqlite3 "$TMP/metadata.db" 'select uuid from library_id')
OLDID=$(sqlite3 /config/app.db 'select config_calibre_uuid from settings' 2>/dev/null || true)
if [ "$NEWID" != "$OLDID" ]; then
  sqlite3 /config/app.db "delete from archived_book; delete from book_read_link; delete from book_shelf_link; delete from bookmark; delete from downloads; delete from kobo_bookmark; delete from kobo_reading_state; delete from kobo_statistics; delete from kobo_synced_books; delete from thumbnail; update settings set config_read_column = 0, config_restricted_column = 0;"
fi
sqlite3 "$TMP/metadata.db" 'select count(*) from books'
echo "$COPY"
printf '%s\\n' "$FOUND"`

const subfolderPattern = '[^/.][^/]*(/[^/.][^/]*)*'
const sharedVolumePath = (name: string, subfolder: string) =>
  subfolder ? `${name}/${subfolder}` : name

const foundLibraries = (lines: string[]) => {
  const folders = lines
    .filter(Boolean)
    .map((f) =>
      f === '.' ? i18n('the top of the volume (leave Subfolder empty)') : f,
    )
    .join(', ')
  return folders
    ? ` ${i18n('Calibre libraries found: ${folders}.', { folders })}`
    : ''
}

const inputSpec = async ({ effects }: { effects: T.Effects }) => {
  const store = (await storeJson.read().once()) ?? defaultStore
  const grants = await sdk.getSharedVolumes(effects).once()
  const chosen = store.pendingLibrary ?? store
  const current = grants.find((v) => v.id === chosen.sharedVolumeId)

  return InputSpec.of({
    location: Value.union({
      name: i18n('Library stored in'),
      description: i18n(
        'An existing Calibre library in the chosen folder is used as it is. An empty folder receives a copy of the current library. Stop using desktop Calibre on a shared library whenever Calibre-Web is running: two programs writing the same metadata.db can lose changes.',
      ),
      default: chosen.sharedVolumeId
        ? 'volume'
        : chosen.libraryPath
          ? 'nextexplorer'
          : 'local',
      variants: Variants.of({
        local: {
          name: i18n('Calibre-Web storage'),
          spec: InputSpec.of({}),
        },
        volume: {
          name: i18n('Shared volume'),
          spec: InputSpec.of({
            volume: Value.dynamicSelect(async () => ({
              name: i18n('Volume'),
              description: i18n(
                "The shared volume to store the library on. Only volumes on the server's data drive or an attached drive that Calibre-Web has read/write access to can be chosen; give it access under Shared Volumes in StartOS. A network share cannot hold the library, because Calibre's database can be damaged on one.",
              ),
              default: current && usableForLibrary(current) ? current.id : null,
              // StartOS resolves selection IDs from unique display labels.
              values: Object.fromEntries(grants.map((v) => [v.id, v.name])),
              disabled: grants.length
                ? grants.filter((v) => !usableForLibrary(v)).map((v) => v.id)
                : i18n(
                    'Calibre-Web has no access to a shared volume yet. Give it access under Shared Volumes in StartOS, then run this action again.',
                  ),
            })),
            subfolder: Value.text({
              name: i18n('Subfolder'),
              description: i18n(
                'The folder on the shared volume that holds the library, for example Calibre Library. Leave it empty to use the whole volume. It is created if it does not exist.',
              ),
              required: false,
              default: chosen.sharedVolumeId
                ? chosen.sharedVolumeSubpath
                : store.sharedVolumeSubpath,
              placeholder: defaultStore.sharedVolumeSubpath,
              patterns: [
                {
                  regex: subfolderPattern,
                  description: i18n(
                    'Enter a folder path that does not start with a slash and has no folders starting with a dot.',
                  ),
                },
              ],
            }),
            fixPermissions: Value.toggle({
              name: i18n('Let Calibre-Web write to this library'),
              description: i18n(
                'Changes the file permissions of the library folder and everything in it so that every service with access to the volume can write to it. Needed when the library was uploaded through Nextcloud, whose files only Nextcloud can write to. The owner and the contents of the files stay the same.',
              ),
              default: false,
            }),
          }),
        },
        nextexplorer: {
          name: i18n('NextExplorer folder'),
          spec: InputSpec.of({
            folder: Value.text({
              name: i18n('Folder'),
              description: i18n(
                'The folder inside NextExplorer, starting from one of its locations, for example Files/Calibre Library. It is created if it does not exist.',
              ),
              required: true,
              default: chosen.libraryPath ?? 'Files/Calibre Library',
              patterns: [
                {
                  regex: subfolderPattern,
                  description: i18n(
                    'Enter a folder inside a NextExplorer location, for example Files/Calibre Library.',
                  ),
                },
              ],
            }),
          }),
        },
      }),
    }),
  })
}

export const setLibraryLocation = sdk.Action.withInput(
  'set-library-location',

  async ({ effects }) => ({
    name: i18n('Set Library Location'),
    description: i18n(
      "Chooses where the Calibre library is stored: on Calibre-Web's own storage, on a StartOS shared volume, or in a NextExplorer folder, which Nextcloud can show through External Storage. This action can only run while Calibre-Web is stopped; the change takes effect the next time it starts.",
    ),
    warning: i18n(
      'Switching to a different library permanently clears what Calibre-Web itself stores about books: the books on each shelf, read marks, archived books, bookmarks, download history, and Kobo progress. It also unlinks the Calibre column used for read status. Switching back does not restore them. Everything in the Calibre library itself is kept, including its custom columns, and so are users and shelf names. Moving the same library to a new place clears nothing.',
    ),
    allowedStatuses: 'only-stopped',
    group: null,
    visibility: 'enabled',
  }),

  inputSpec,

  // StartOS reads inactive variants' values from the input spec defaults.
  async () => null,

  async ({ effects, input }) => {
    const loc = input.location
    const folder =
      loc.selection === 'nextexplorer'
        ? loc.value.folder.trim().replace(/\/+$/, '')
        : null
    if (folder !== null) {
      if (!validLibraryFolder(folder)) {
        throw new Error(
          i18n(
            'Enter a folder inside a NextExplorer location, for example Files/Calibre Library.',
          ),
        )
      }
      if (!(await isNextExplorerInstalled(effects))) {
        throw new Error(i18n('NextExplorer is not installed.'))
      }
    }

    const fixPermissions =
      loc.selection === 'volume' && loc.value.fixPermissions
    const grants = await sdk.getSharedVolumes(effects).once()
    let target: { grant: T.GrantedSharedVolume; subfolder: string } | null =
      null
    if (loc.selection === 'volume') {
      const grant = grants.find((v) => v.id === loc.value.volume)
      if (!grant || grant.readonly) {
        throw new Error(
          i18n(
            'Calibre-Web needs read/write access to that shared volume. Change its access under Shared Volumes in StartOS, then run this action again.',
          ),
        )
      }
      if (grant.kind === 'network') {
        throw new Error(
          i18n(
            "That shared volume is a network share, where Calibre's database can be damaged. Choose a volume on the server's data drive or an attached drive.",
          ),
        )
      }
      if (grant.availability === 'unavailable') {
        throw new Error(
          i18n('${name} is not available. Try again once it is connected.', {
            name: grant.name,
          }),
        )
      }
      const subfolder = (loc.value.subfolder ?? '')
        .trim()
        .replace(/^\/+|\/+$/g, '')
      if (subfolder && !new RegExp(`^${subfolderPattern}$`).test(subfolder)) {
        throw new Error(
          i18n(
            'Enter a folder path that does not start with a slash and has no folders starting with a dot.',
          ),
        )
      }
      target = { grant, subfolder }
    }

    // The library being left: Calibre-Web storage, a NextExplorer folder, or
    // a shared volume that is still reachable.
    const store = (await storeJson.read().once()) ?? defaultStore
    const currentGrant = store.sharedVolumeId
      ? grants.find(
          (v) =>
            v.id === store.sharedVolumeId && v.availability !== 'unavailable',
        )
      : undefined
    const currentPath = store.sharedVolumeId ? null : store.libraryPath

    let mounts =
      folder !== null || currentPath !== null
        ? nextexplorerMounts(true)
        : dataMounts(null)
    if (target) {
      mounts = mounts.mountSharedVolume({
        id: target.grant.id,
        subpath: null,
        mountpoint: '/target',
        readonly: false,
      })
    }
    if (currentGrant && currentGrant.id !== target?.grant.id) {
      mounts = mounts.mountSharedVolume({
        id: currentGrant.id,
        subpath: null,
        mountpoint: '/current',
        readonly: true,
      })
    }
    const currentRoot = currentGrant
      ? currentGrant.id === target?.grant.id
        ? '/target'
        : '/current'
      : null
    const current = store.sharedVolumeId
      ? currentRoot
        ? [currentRoot, store.sharedVolumeSubpath].filter(Boolean).join('/')
        : ''
      : currentPath
        ? `/import/${currentPath}`
        : '/books'

    const destination = {
      libraryPath: folder,
      sharedVolumeId: target?.grant.id ?? null,
      ...(target ? { sharedVolumeSubpath: target.subfolder } : {}),
    }
    const pending = store.pendingLibrary
    const resume =
      !!pending &&
      pending.libraryPath === destination.libraryPath &&
      pending.sharedVolumeId === destination.sharedVolumeId &&
      (!target || pending.sharedVolumeSubpath === target.subfolder)

    const res = await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'calibre-web' },
      mounts,
      'set-library-location',
      (sub) =>
        sub.exec(['sh', '-c', switchScript], {
          user: 'root',
          timeout: null,
          env: {
            TARGET: target
              ? ['/target', target.subfolder].filter(Boolean).join('/')
              : folder
                ? `/import/${folder}`
                : '',
            ROOT: target ? '/target' : '/import',
            LOCATION: folder ? `/import/${folder.split('/')[0]}` : '',
            CURRENT: current,
            OWN: folder ? '1' : '0',
            FIX: fixPermissions ? '1' : '0',
            RESUME: resume ? '1' : '0',
          },
        }),
    )

    const path = target
      ? sharedVolumePath(target.grant.name, target.subfolder)
      : (folder ?? '')
    if (res.exitCode !== 0) {
      const detail = String(res.stderr).trim().split('\n')
      const found = foundLibraries(detail)
      throw new Error(
        {
          10: i18n('The chosen folder does not contain a metadata.db file.'),
          12: i18n(
            'The chosen folder is not a healthy Calibre library: its metadata.db failed the database check.',
          ),
          13: i18n(
            'The library is incomplete: ${count} book files listed in metadata.db are missing, for example ${files}. If the upload is still running, wait for it to finish and try again.',
            { count: detail[0], files: detail.slice(1).join(', ') },
          ),
          14:
            i18n(
              '${path} holds other files but no metadata.db, so it is not a Calibre library.',
              { path },
            ) + found,
          15: fixPermissions
            ? i18n(
                'Calibre-Web still cannot write to that library after changing its file permissions. Check that the drive is not read-only.',
              )
            : i18n(
                'Calibre-Web cannot write to that library. Run this action again with "Let Calibre-Web write to this library" switched on.',
              ),
          16: i18n(
            'The first part of the folder must be an existing NextExplorer location, such as Files.',
          ),
          17:
            i18n(
              'No metadata.db was found in ${path}, and the current library cannot be reached to copy it there. Choose the folder that holds the metadata.db file.',
              { path },
            ) + found,
        }[res.exitCode ?? 0] ??
          i18n('The change failed: ${detail}', { detail: detail.join(' ') }),
      )
    }

    const [books, copy, ...others] = String(res.stdout).trim().split('\n')
    const copying = copy === '1'

    await storeJson.merge(
      effects,
      copying
        ? { pendingLibrary: { sharedVolumeSubpath: '', ...destination } }
        : { ...destination, pendingLibrary: null },
    )

    return {
      version: '1',
      title: copying
        ? i18n('Start Calibre-Web to Copy the Library')
        : i18n('Library Location Updated'),
      message: copying
        ? i18n(
            '${path} has no Calibre library, so the current library is copied there when you start Calibre-Web. A large library can take a long time. Library Copy on the service page shows the progress, and Calibre-Web opens when the copy is finished. If you meant to use a library you already have, check the folder name and run this action again.',
            { path },
          ) + foundLibraries(others)
        : i18n('Calibre-Web will use this library the next time it starts.'),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Location'),
            description: null,
            value: target
              ? i18n('Shared volume: ${path}', {
                  path: sharedVolumePath(target.grant.name, target.subfolder),
                })
              : folder
                ? i18n('NextExplorer: ${folder}', { folder })
                : i18n('Calibre-Web storage'),
            masked: false,
            copyable: false,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Books'),
            description: null,
            value: books,
            masked: false,
            copyable: false,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)
