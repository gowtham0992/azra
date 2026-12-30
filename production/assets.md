# AZRA • Asset register

All original creative work is credited to the AZRA production. Working files and production credentials are excluded from the public source package. No competitor art or code was imported.

| Item | How it was made | Handoff |
|---|---|---|
| Cast | ImageGen lineup. The director chose C with B's warmth. Front study with shorter trailing elements for rigging. | [Lineup](../art/concepts/01-lineup.png) and [rest study](../art/puppet/azra-sailmaker.png). Prompts adjacent. |
| Azra | Tripo H3.5 in private mode from the original rest study. Blender reduced a 1,967,460-face export into the 139,499-face study, then the 35,099-face game puppet. | [Character plate](../art/puppet/turnaround.md), [runtime](../game/assets/azra-lite.glb). Code builds the joints, expressive brow and lip controls, eye shading, braid and scarf. |
| Wick | An earlier handmade procedural swift was replaced following director review. ImageGen design, private Tripo H3.5 mesh, Blender optimization, nine-bone flight rig, shader lamp and eye glints. | [Rig measurements](../art/wick/rig-reference.md) and [36,900-triangle game mesh](../game/assets/wick.glb). |
| Ember | Original parametric Blender geometry and materials, hinged and lit independently in the runtime. | [Mechanism](../benchmark/README.md) and [game model](../game/assets/instrument.glb). |
| Workshop | Procedural Blender model with vertex-colored materials. | [Build process](../studio/README.md) and [game model](../game/assets/studio.glb). |
| Backdrop | Original ImageGen painting mounted on stage. The star and brass armillary are shader and mesh work. | [Brief](../art/sky/cyclorama.txt) and [painted sky](../game/assets/cyclorama.png). |
| Dock, ship silhouettes, counterweights and bridge | Original code-built scenery, procedural surfaces and animated mechanical assemblies. | game/bridge.mjs, fleet.mjs, collapse.mjs, solar.mjs, stage.mjs. |
| Sound design | OpenAI Sound, three original effects. Edited and level matched on the external drive. | heart.mp3, taps.mp3, rescue.mp3. |
| Instrumental score | Three original OpenAI Sound cues commissioned for Azra. | listen.mp3, leap.mp3, home.mp3. Source takes and continuations remain private. |
| Typography | Local system fonts and Georgia for type. Font binaries are not bundled. | Browser CSS and rasterized title cards in the promotional edit. |
| Dependencies | Three.js 0.188.0 and esbuild 0.28.2 under MIT notices. The source package includes dependency notices. | package-lock.json, NOTICES.md and licenses in the curated ZIP. |

The two Tripo jobs used the director's logged-in studio account. The plan view showed Max during production. Review [Tripo’s distribution guidance](https://www.tripo3d.ai/help/privacy-policy/how-to-use-tripo-models-commercially) for applicable terms. No third-party gallery models were used.

The creator has not selected a project-wide open-source license. Availability of working code and MIT dependencies does not itself grant a license to the full work. Keep this handoff private until release approval.

## Extended cut

- [The Loom](../cabin/README.md) is a custom Blender set. Its two material tiles were generated procedurally and packed into the GLB. The planetary surface, speaking tube, new heart and connecting light are original runtime geometry and shading.
- The additional cues alone.mp3, thread.mp3 and cabin.mp3 were produced with OpenAI Sound. The score and effects were auditioned before the mix. The new game uses nine cues in total. No music was downloaded.
- The hero Tripo work was produced on a paid tier. See [the service guidance](https://www.tripo3d.ai/help/privacy-policy/how-to-use-tripo-models-commercially). This does not extend rights to unrelated third-party characters or stock models.
