export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting Calibre-Web!': 0,
  'Web Interface': 1,
  'The web interface is ready': 2,
  'The web interface is not ready': 3,

  // interfaces.ts
  'Web UI': 4,
  'The web interface of Calibre-Web': 5,

  // actions/setAdminPassword.ts
  'Set Admin Password': 6,
  'Generates a new random password for the Calibre-Web admin account. This action can only run while Calibre-Web is stopped; the new password takes effect the next time it starts.': 7,
  'This replaces the current admin password, and the old one stops working.': 8,
  'Calibre-Web Admin Password': 9,
  'Sign in to Calibre-Web with this username and password.': 10,
  Username: 11,
  Password: 12,

  // init/watchCredentials.ts
  'Set the admin password before signing in to Calibre-Web': 13,

  // actions/importLibrary.ts and actions/setLibraryLocation.ts
  'Import Library': 14,
  'Replaces the Calibre-Web library with a Calibre library stored in NextExplorer. The copy is checked before anything is replaced, and the original is left untouched.': 15,
  Library: 16,
  'A folder in NextExplorer that holds a Calibre library: a metadata.db file next to the author folders.': 17,
  'No Calibre library found': 18,
  'Replace the current library': 19,
  'Required when Calibre-Web already holds books. The current library, including its book files, is deleted once the new one has been copied and checked. Shelves, read status, and download history are cleared because they refer to the old books.': 20,
  '${path} (${count} books)': 21,
  'No Calibre library was found in NextExplorer. Upload your Calibre library folder to NextExplorer first.': 22,
  'The chosen folder does not contain a metadata.db file.': 23,
  'Calibre-Web already holds books. Turn on "Replace the current library" to replace them.': 24,
  'The chosen folder is not a healthy Calibre library: its metadata.db failed the database check.': 25,
  'The library is incomplete: ${count} book files listed in metadata.db are missing, for example ${files}. If the upload is still running, wait for it to finish and try again.': 26,
  'The import failed: ${detail}': 27,
  'Library Imported': 28,
  'Start Calibre-Web to browse the imported library.': 29,
  Books: 30,
  'Library size': 31,
  'Calibre-Web is storing its library in NextExplorer, so there is nothing to import. Set the library location back to Calibre-Web storage first.': 32,
  'Set Library Location': 33,
  "Chooses where the Calibre library is stored: on Calibre-Web's own storage, on a StartOS shared volume, or in a NextExplorer folder, which Nextcloud can show through External Storage. This action can only run while Calibre-Web is stopped; the change takes effect the next time it starts.": 34,
  'Library stored in': 35,
  'An existing Calibre library in the chosen folder is used as it is. An empty folder receives a copy of the current library. Stop using desktop Calibre on a shared library whenever Calibre-Web is running: two programs writing the same metadata.db can lose changes.': 36,
  'Calibre-Web storage': 37,
  'NextExplorer folder': 38,
  Folder: 39,
  'The folder inside NextExplorer, starting from one of its locations, for example Files/Calibre Library. It is created if it does not exist.': 40,
  'Enter a folder inside a NextExplorer location, for example Files/Calibre Library.': 41,
  'NextExplorer is not installed.': 42,
  '${path} holds other files but no metadata.db, so it is not a Calibre library.': 43,
  'The first part of the folder must be an existing NextExplorer location, such as Files.': 44,
  'The change failed: ${detail}': 45,
  'Library Location Updated': 46,
  'Calibre-Web will use this library the next time it starts.': 47,
  Location: 48,
  'NextExplorer: ${folder}': 49,

  // shared volumes (main.ts, actions/setLibraryLocation.ts, actions/importLibrary.ts)
  'Shared volume': 50,
  Volume: 51,
  "The shared volume to store the library on. Only volumes on the server's data drive or an attached drive that Calibre-Web has read/write access to can be chosen; give it access under Shared Volumes in StartOS. A network share cannot hold the library, because Calibre's database can be damaged on one.": 52,
  'Calibre-Web has no access to a shared volume yet. Give it access under Shared Volumes in StartOS, then run this action again.': 53,
  Subfolder: 54,
  'The folder on the shared volume that holds the library, for example Calibre Library. Leave it empty to use the whole volume. It is created if it does not exist.': 55,
  'Enter a folder path that does not start with a slash and has no folders starting with a dot.': 56,
  'Calibre-Web needs read/write access to that shared volume. Change its access under Shared Volumes in StartOS, then run this action again.': 57,
  "That shared volume is a network share, where Calibre's database can be damaged. Choose a volume on the server's data drive or an attached drive.": 58,
  '${name} is not available. Try again once it is connected.': 59,
  'Calibre-Web cannot write to that library. Run this action again with "Let Calibre-Web write to this library" switched on.': 60,
  'No metadata.db was found in ${path}, and the current library cannot be reached to copy it there. Choose the folder that holds the metadata.db file.': 61,
  'Shared volume: ${path}': 62,
  'Calibre-Web no longer has access to the shared volume that holds its library, so it is not running. Give it access again under Shared Volumes in StartOS, or run Set Library Location to choose another place.': 63,
  'Calibre-Web has read-only access to ${name}, which holds its library, so it is not running. Change the access to read/write under Shared Volumes in StartOS, or run Set Library Location to choose another place.': 64,
  "${name} is a network share, where Calibre's database can be damaged, so Calibre-Web is not running. Run Set Library Location to choose another place.": 65,
  '${name} is not available, so Calibre-Web is not running. It starts once the volume is available again.': 66,
  'Calibre-Web is storing its library on a shared volume, so there is nothing to import. Set the library location back to Calibre-Web storage first.': 67,
  'Calibre libraries found: ${folders}.': 68,
  'the top of the volume (leave Subfolder empty)': 69,
  '${path} has no Calibre library, so the current library is copied there when you start Calibre-Web. A large library can take a long time. Library Copy on the service page shows the progress, and Calibre-Web opens when the copy is finished. If you meant to use a library you already have, check the folder name and run this action again.': 70,
  'Let Calibre-Web write to this library': 71,
  'Changes the file permissions of the library folder and everything in it so that every service with access to the volume can write to it. Needed when the library was uploaded through Nextcloud, whose files only Nextcloud can write to. The owner and the contents of the files stay the same.': 72,
  'Calibre-Web still cannot write to that library after changing its file permissions. Check that the drive is not read-only.': 73,
  'Start Calibre-Web to Copy the Library': 74,
  'Library Copy': 75,
  'Copied ${done} of ${total}. Calibre-Web opens when the copy is finished. If you stop it, the copy continues the next time it starts.': 76,
  'The library cannot be copied, because the shared volume chosen for it is missing, read-only, or not available. Reconnect it or give Calibre-Web read/write access again, or run Set Library Location to choose another place.': 77,
  'Library Copied': 78,
  'Calibre-Web now uses the library in ${path}. The previous library was left where it was.': 79,
  'Library Copy Failed': 80,
  'The library could not be copied to ${path}, so Calibre-Web still uses the previous one. Delete the partial copy in that folder before you try again.': 81,
  'Switching to a different library permanently clears what Calibre-Web itself stores about books: the books on each shelf, read marks, archived books, bookmarks, download history, and Kobo progress. It also unlinks the Calibre column used for read status. Switching back does not restore them. Everything in the Calibre library itself is kept, including its custom columns, and so are users and shelf names. Moving the same library to a new place clears nothing.': 82,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
