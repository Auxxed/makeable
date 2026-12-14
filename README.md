# Makeable

Makeable is a small browser app I made for figuring out what you can build with the tools you already own.

Check off a drill, a tape measure, a soldering iron, whatever is actually in the shop. It lists the projects you can start today, the ones that are one tool away, and the single next tool that would open up the most new projects.

**Try it:** https://auxxed.github.io/makeable/

It runs entirely in the browser. Your tool list stays on that device, and you can share a board as a link. The catalog has 65 tools and 155 projects across woodworking, metalwork, electronics, computers, digital fabrication, sewing, leatherwork, around the house, and life and workspace.

The screenshots below are the example starter kit the app loads the first time you open it.

## Picking your tools

![My tools, with the example starter kit checked off](docs/screenshots/picking-tools.png)

Tools are grouped by craft. Tap one and it turns solid blue. The tape under the title fills in as more of the catalog becomes buildable. That note at the top of the board is the example kit. Clear it, or tap tools until the list matches what you own.

On a phone, My tools and Projects are separate tabs along the bottom.

## One tool away

![Projects filtered to One tool away, with the missing tool drawn as a dashed chip](docs/screenshots/one-tool-away.png)

The Projects list can show everything, only what is ready, only what is one tool away, or just the ones you saved. A solid chip is a tool you already marked. A dashed chip is the one you still need. You can also filter by craft, skill level, and how long the project takes.

## The best next tool to buy

![Best next tool, with three tools ranked by how many projects each one finishes](docs/screenshots/best-next-tool.png)

The section is called Best next tool. It ranks things you do not own by how many projects each one would finish. Those are projects you are one tool short of, so this is the view to use when you are deciding what to buy next. "I have one" adds that tool to the board and the list updates.

## Install it on your phone or computer

You can install Makeable like an app. It then opens in its own window, and it keeps working offline after the first load.

**iPhone or iPad**

1. Open https://auxxed.github.io/makeable/ in Safari.
2. Tap the Share button (the square with an arrow).
3. Tap Add to Home Screen, then Add.

**Android**

1. Open that same link in Chrome.
2. Tap Install in the header when it shows up. If it does not, open the Chrome menu and choose Install app or Add to Home screen.

**Computer (Chrome or Edge)**

1. Open the link.
2. Click Install in the header, or the install icon in the address bar.

The header button shows up when the browser is ready to install the app. The address-bar icon does the same job. After that, open Makeable from your home screen, dock, or app list.

## Run it locally

There is no build step. From this folder:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

Serve it that way so the offline cache can install.

A tool list can be shared as a link:

https://auxxed.github.io/makeable/?tools=drill,tape,square,jigsaw

## Tests

```sh
node --test tests/property_test.mjs
python3 tests/verify_invariants.py
```

The first is a property test of the project matcher. The second checks the same rules with Z3.

## License

MIT. See [LICENSE](LICENSE).
