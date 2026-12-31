# Calibre-Web

## Documentation

- [Calibre-Web wiki](https://github.com/janeczku/calibre-web/wiki) — configuration, user management, and troubleshooting

## What you get on StartOS

A **Web UI** interface serving your ebook library. The library starts empty: it lives on the service's own storage and is managed entirely from the browser, so you don't need the Calibre desktop app. Calibre-Web also publishes an OPDS feed at `/opds` on the same address for ebook reader apps.

Uploads are switched on, so you can add books straight from the web interface.

## Getting set up

1. Open the Calibre-Web service. A task asks you to set the admin password; run **Set Admin Password** and copy the username and password it shows. They aren't shown again, but you can run the action again for a new one.
2. Start the service.
3. Open the **Web UI** and sign in as `admin` with that password.
4. Click **Upload** to add your first books.
5. To give other people access, add users from Calibre-Web's admin settings.

## Admin account

The `admin` password is managed by StartOS: each start applies the password from **Set Admin Password**, so a password changed inside Calibre-Web is replaced at the next start. Keep the account named `admin`, and create separate users for everyone else.

## Importing an existing Calibre library

To bring a library you already have onto Calibre-Web:

1. Close Calibre on your computer, then upload the whole library folder (the one with `metadata.db` in it) to NextExplorer. With Nextcloud, upload into its **NextExplorer** folder, which Nextcloud's **External Storage** action provides. Wait for the upload to finish.
2. Run **Import Library** and pick your library from the list.
3. If Calibre-Web already holds books, switch on **Replace the current library**. Its books are deleted once the new library has been copied and checked.
4. Start Calibre-Web and sign in.

The import checks the copy before replacing anything, and your uploaded folder is left as it was; delete it once you're happy. Only the library comes across, not another Calibre-Web's users or settings.

## Keeping the library on a shared volume

To keep the library on a StartOS shared volume, such as a folder on an attached drive that other services or devices also use:

1. Give Calibre-Web **read/write** access to the volume under **Shared Volumes** in StartOS. A network share can't hold the library, because Calibre's database can be damaged on one.
2. Run **Set Library Location**, choose **Shared volume**, pick the volume, and enter a subfolder such as `Calibre Library`, or leave it empty to use the whole volume.
3. An empty or new folder receives a copy of your current library (see step 4). A folder that already holds a Calibre library is used as it is. If you uploaded it through Nextcloud, also switch on **Let Calibre-Web write to this library**, because only Nextcloud can write to files it uploads; libraries uploaded through NextExplorer don't need this. Run the action again with the switch on if you later add files to the library through Nextcloud.
4. Start Calibre-Web. If the library has to be copied, that happens now, and a large library can take a long time: **Library Copy** on the service page shows the progress, and Calibre-Web opens when the copy is finished. If you stop Calibre-Web, the copy continues the next time you start it. The old library stays where it was.

If Calibre-Web loses access to the volume, or the volume is disconnected, Calibre-Web stays stopped and its **Library** check says why. A library on a shared volume is not part of Calibre-Web's backups.

## Switching to a different library

To swap one library for another, keep Calibre-Web installed: uninstalling also deletes its users, shelves and settings.

1. Put the new library on a shared volume that Calibre-Web has **read/write** access to, or in NextExplorer, and wait for the copy to finish.
2. Stop Calibre-Web and run **Set Library Location**. Enter the folder that holds the new library's `metadata.db`; if that file is at the top of a shared volume, clear **Subfolder**.
3. Start Calibre-Web.

This works even if the old library has already been deleted. If the folder you entered has no `metadata.db`, the action copies the current library there if it still can, or stops with an error; either way it lists the Calibre libraries it found nearby, so check the message for a mistyped folder name. If the new library is a different one, Calibre-Web permanently clears its own data about books (see below). Moving the same library to a new place clears nothing.

## What Calibre-Web stores outside your library

Calibre's database has no user accounts, so Calibre-Web keeps everything that belongs to a user in its own database:

- **Cleared when you switch to a different library:** the books on each shelf, read marks, archived books, bookmarks from the browser reader, download history, and Kobo progress. Switching back does not restore them.
- **Kept when you switch:** users and their passwords and permissions, shelf names, and Calibre-Web's settings.

Titles, authors, tags, covers, custom columns and other book details you edit in Calibre-Web are saved in the Calibre library itself and travel with it.

To keep read marks in the library too, link them to a Yes/No custom column: sign in as admin, open **Admin**, then **Edit UI Configuration**, and choose the column under **Link Read/Unread Status to Calibre Column**. Every user then shares the same read marks, and marks made before linking are not carried over. Link the column again after switching to a different library.

## Keeping the library in NextExplorer

By default the library lives on Calibre-Web's own storage. To keep it in a NextExplorer folder instead, where Nextcloud can show it and desktop Calibre can open it:

1. Run **Set Library Location**, choose **NextExplorer folder**, and enter a folder that starts with one of your NextExplorer locations, for example `Files/Calibre Library`.
2. An empty or new folder receives a copy of your current library. A folder that already holds a Calibre library is used as it is.
3. Start Calibre-Web. If the library has to be copied, **Library Copy** on the service page shows the progress, and Calibre-Web opens when the copy is finished.

Only one program should write the library at a time. Stop Calibre-Web before you work on the library in desktop Calibre, wait for it to finish syncing, and start Calibre-Web again afterwards.

The library in NextExplorer is backed up with NextExplorer, not with Calibre-Web. Run **Set Library Location** again and choose **Calibre-Web storage** to go back, from NextExplorer or a shared volume. That uses the older copy still on Calibre-Web's storage, without any changes you made to the library while it was elsewhere.
