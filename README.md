# AZRA · A Universe Between Frames

A young mechanic hears a tap from a broken compass. When her world freezes, pull back to the animator's bench and give her the next frame.

[How we made it](prompts/creative-process.md) · [Puppet turnaround](art/puppet/turnaround.md) · [Flight mechanics](docs/REPLAY.md)

![Azra, the Sailmaker, in her cabin at the workbench](cabin/review.png)

*Blender lighting study of the cabin. The playable scenes render in Three.js.*

## Run

Use a desktop browser with WebGL 2 and sound. The game works with a mouse, trackpad or touch. Build with Node 22 and npm. After building, open the standalone `dist/AZRA.html` or use the local server.

```sh
mkdir -p .cache/npm .cache/tmp
export npm_config_cache="$PWD/.cache/npm" TMPDIR="$PWD/.cache/tmp"
npm ci --no-bin-links
npm test
npm run build
npm start
```

Open [the local game](http://127.0.0.1:4327/). The server listens only on loopback. Build produces dist/AZRA.html, dist/site/ and dist/AZRA-site.zip. The site archive can be served statically with no API keys or credentials. Keep the Three.js license embedded. The public runtime does not depend on Blender, a generation service or an account.

## Animate

- **The loose pin** — Drag the loose brass pin to the hinge. Wind the pointer to the gold mark.
- **The broken span** — Scrub the time control, move Wick beneath the boots and unfold his wings. A miss returns to the bench. Use Z to undo the last edit.
- **The last exposure** — Tilt the mirror, then drag the numbered flight keys into their corresponding rings. The lower ring is first.
- **Replay** — Watch the resulting film or record it to a supported video format. Allow it to play through, then save. Escape leaves replay. Recordings with sound require the sound control on.
- Arrow keys move a focused handle. Comma and period adjust time. The motion control switches between smooth and stepped flight.

See [technical notes](docs/REPLAY.md), [studio construction](studio/README.md), [Ember](benchmark/README.md) and [the production bible](production/bible.html). The included game assets are sufficient to run the experience. The heavy original design masters, generation histories and private working directories are deliberately excluded from release archives.

## Extended edition

Before the first repair, knock twice on the brass key. The time between taps becomes a call sign. When the last flight is over, follow the gold eyelets on the embroidery hoop and finish at the first hole. Your stitched star plays back at the close of the film. To revise one of the three main shots, use Edit this shot or R during normal replay. The rest of your take is kept. Recording mode deliberately leaves the film uninterrupted.

For the full check, run the movement tests, then the four geometry checks.

```sh
node tools/check-skin.mjs
node tools/check-wick.mjs
node tools/check-clearance.mjs
node tools/cabin-clearance.mjs
```

## Inside this source edition

Read the [creative direction and prompt history](prompts/creative-process.md) and [dependency notices](NOTICES.md). Run the commands above to produce the standalone HTML and hosted archive. The source archive itself includes the editable game and the required runtime models. The first npm install needs network access or a populated npm cache.

For supplementary rig checks use Node to run tools/check-skin.mjs and tools/check-wick.mjs. The procedural set and compass generators are optional Blender scripts. Their launchers expect Bash and Blender on the command path or a BLENDER_BIN variable. The rendering presets target Metal. Work in a copy when regenerating the set or compass because generators update exported files.

The included plates document both the original model studies and compact assets. In this edition the optional inspection scripts read the distributed models, without the earlier masters. The compact Azra plate uses Blender's default typeface and a separate filename. Production timings describe the particular runs recorded, not hardware requirements.


## Hosting

The build emits a static site in `dist/site` with relative asset URLs for a project subpath. To publish on GitHub Pages, choose GitHub Actions as the Pages source in the repository settings, then run the manual **Publish AZRA to GitHub Pages** workflow on main. Ordinary pushes do not deploy. Only the contents of `dist/site` are included in the Pages artifact.

## License

AZRA is released under the [MIT License](LICENSE). Copyright © 2026 Gowtham Sarveswaran. See [dependency notices](NOTICES.md) for third-party licenses.
