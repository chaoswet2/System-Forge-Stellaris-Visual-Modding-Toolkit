# System Forge 0.25.1

An unofficial offline Stellaris 4.6 mod editor. This is a development preview. The editor runs in one HTML file, with no server, accounts or external packages. No version of Stellaris is included.

## Reproduce the release

Run `python3 build.py` from the extracted source tree using Python 3.10 or later. Open `dist/System_Forge_0.25.1.html` in a browser. On Windows use `py -3 build.py`. The output directory is created automatically. The build also writes intermediate JavaScript into f24.

Run `python3 build.py --test` with Node 22 or later installed to exercise the editor forms in a simulated DOM, validation, dependency handling, backups, binary preservation and project round trips. This command also produces the Niri deposit test ZIP in dist. These tests do not launch the game.

## Working with existing mods

Use **Edit existing mod** for an unpacked mod root. It opens a new project with an independent file tree. Select a file to edit UTF-8 text or change standalone numbers and yes/no values. Visual editors add definitions alongside those files. Arbitrary scripts do not automatically become visual forms. Imported content is included in the project backup, including binary assets. Choose a directory containing only files you want to share before exporting.

- The import limit is 96 MiB and 60,000 files. Mobile browsers may run out of memory earlier. The importer skips dotfiles, development caches and selected executable types. Directory selection requires browser support.
- Original script paths and non-edited assets are kept. The launcher descriptor is rebuilt as an independent local copy. Workshop IDs, source paths and preview image fields are omitted. Use project settings for name, folder and version, and Dependencies for launcher dependencies. Disable the original mod while testing the copy.
- If a generated path would replace a source file, change the project ID or rename the file. The two standard resource-group lists have special merging support. Review manual links after renames. Source text edits do not update every cached scan suggestion.
- Use the full mod ZIP for your working copy. Share ZIP omits the Editor backup. Review all files and rights before distributing. Scanning is distinct from importing. Scan game or other mod folders in Dependencies to index them without bundling their scripts.
- Validation flags likely ID and file collisions, broken references and script structure issues. Check the suggested dependency names before adding them. Results cannot prove script scope, load order, DLC support or runtime behaviour. Logs remain in memory. An invalid launcher or unrelated game diagnostic may have no matching definition.
- Save the project JSON separately. Automatic backups keep up to eight recent snapshots across projects when IndexedDB is available. Browser settings and local file locations can affect access. Undo and redo cover committed project changes. Input fields use native text undo. A modal draft is not part of a snapshot until committed.

## Game-specific limits

The new forms are experimental. Ship components support utility modules, lasers, kinetic guns and missiles in small, medium and large slots. Weapons use inline stats and built-in graphics. Test tooltips and combat in Stellaris 4.6 before sharing. A megastructure has a site and one upgrade. Armies are assault units. Leader traits apply on the council. A player crisis uses Nemesis objectives and a generated ascension perk. A galaxy crisis is a timed, empire-wide emergency with a mitigation choice and an optional follow-up event. Neither template automatically generates an invading fleet or win screen. Custom government, ethic, perk and authority art and empire selection controls may need separate UI work. Use Events to grant relics or start a special project. Check generated scripts before publication.

The old bundled map was replaced by a generated 2,500-star map. Coordinates, spawn points and lanes differ. Inspect migrated positions before using them or import the original map. The original artwork placeholder is absent. Existing project art stays with its project.

## Code layout

- f24/build.py defines script order. The editor uses shared browser bindings and no bundler.
- f24/editors24.js contains the additional forms and script templates. makers.js and design.js connect them to existing editors.
- f24/bridge.js and bridge-ui.js manage imported files, conflict hints and logs. release.js handles snapshots, history and validation.
- f24/forge-core.js manages projects and ZIP encoding. projects.js builds launcher metadata. mapgen.py builds sample geometry.
- f24/template.html, guides.py and the UI scripts define the workspace. tutorial25.js provides five learning paths. Visual editing lives in visual25.js and release.js. weapons25.js handles components.

## Licence

The original editor code is provided under GPL-3.0-only. See LICENSE. Supply the corresponding source and licence when redistributing this build. This repository does not grant rights to the game, third-party mods, user imports or artwork. The included reference tables contain game identifiers and compatibility facts. Exported work may contain third-party content or generated templates. Review the applicable permissions before sharing. System Forge is independent of Paradox Interactive.

## 0.25.1 walkthrough

Open Tutorial and select Build the Amber Lance. Progress is local to your browser when storage is available. You can move between lessons without generating project content. The full course covers all 42 tabs.

In Visual links, place a prerequisite before its unlock or an event before its follow-up. Press the source card’s plus button, choose a response for an event, then tap the target. Drag the move handle or focus it and use arrow keys. Auto arrange clears manual positions for the current diagram. Traditions use two fixed tree layouts. Tap two interior cards to exchange their contents.

The test suite exports Forge_Weapons_Test_0.25.1.zip with its editable project and WEAPON_TEST.txt. The new project format is 25. Keep a backup for older versions.

## Previous fixes

For custom ethics open Dependencies and select the local Stellaris interface/customize_species_editors.gui file. The editor inserts up to four additional controls in the vanilla layout. Check for overlaps on altered layouts. The attached layout travels in the project and exported mod, but is absent from the source distribution. Verify permissions before sharing game files. Never overwrite your installation. Avoid mods that replace the same interface.

The galaxy emergency exporter now writes a real newline between its namespace and country event. Re-export older projects to pick up the fixes.
