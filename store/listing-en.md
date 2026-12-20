# Chrome Web Store listing — Lingatu Connector (English)

Copy-and-paste source for the English localization of the store listing in the
Developer Dashboard (<https://chrome.google.com/webstore/devconsole>). The
primary (Spanish) listing is in [`listing-es.md`](listing-es.md); the step-by-step
procedure is in [`PUBLICAR.md`](PUBLICAR.md) (Spanish).

- **Package version:** 1.4.0 (`Lingatu-Connector-v1.4.0.zip`).
- **Extension ID:** `kljfmjpiflhpedkbcldmkomhmepnimdl` (unchanged: this updates
  the existing extension).
- **Permissions:** same as the published 1.2.1 — `activeTab`, `contextMenus`,
  `scripting`, `storage`, `host_permissions: file:///*`. **None added.**

## Store listing

**Name** and **short description** are not editable Dashboard fields: the store
takes them from `manifest.json` (`_locales/en`).

- Name (en): `Lingatu Connector — bookmarks`
- Short description (en, 132 chars max — 123 used): `Save bookmarks: add the active tab to your local Lingatu and, with a right click, the selection as a note or as a TXT file.`

**Detailed description** (paste into the *English* language field):

```
Lingatu Connector is the browser companion to Lingatu
(https://github.com/alvama/Lingatu), a personal link manager that lives in a
single HTML file: no server, no accounts, no cloud sync. All your links are
stored in your own browser's local storage.

To save links and notes, this extension needs you to open your copy of
lingatu.html (usually as a local file, file://) and to enter its URL once on
the extension's options page.

What it does when you click the icon:
- Captures the title, URL and meta description of the active tab.
- Finds or opens the tab where you have your lingatu.html loaded.
- If that URL is already in your Lingatu, it focuses the tab and highlights
  the existing link (no duplicates).
- If it isn't, it opens Lingatu's add-link form pre-filled with the title,
  URL, description and an automatically suggested category — you decide
  whether to save, edit or cancel.

What it does from the right-click menu:
- "Save to Lingatu": the same as the icon, from the page menu.
- "Add selection as a note in Lingatu": adds the text you selected as a note
  on that page's link, without leaving the page.
- "Save selection as TXT" (new in version 1.4.0): downloads a .txt file with
  exactly the text you selected, in UTF-8, named after the page. You don't
  need Lingatu open or the link saved first. If a file with that name
  already exists, your browser doesn't silently overwrite it.

What it does NOT do:
- It sends no data to any server, yours or anyone else's. No analytics,
  accounts, ads or telemetry, and it makes no network requests.
- It doesn't read or modify pages other than the active tab at the moment you
  click the icon or a menu entry, and your own lingatu.html tab.
- It only stores, in the extension's local storage, the file:// URL of your
  lingatu.html that you configure.

To save links and notes you need your own copy of lingatu.html (free, MIT
licensed, at https://github.com/alvama/Lingatu). "Save selection as TXT" works
without it. Full, unminified source code is available in the repository.
```

**What's new in this version** (optional field):

```
New: right-click on selected text → "Save selection as TXT": downloads a .txt file with exactly that text, without opening Lingatu. The extension is now translated into Spanish and English. No new permissions.
```

The privacy-practices answers (single purpose, permission justifications, data
usage) are single-language fields: use the Spanish text from `listing-es.md`, or
this English equivalent if you prefer to keep them in English:

```
Single purpose: save, into the user's own Lingatu (a local web page,
lingatu.html), the page they are viewing or the text they have selected — as a
link or as a note — or download that selected text as a .txt file on their
computer. Everything runs in the user's browser and only when they ask for it.
```
