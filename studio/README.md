# The second shift

From the project root, run `bash studio/build.sh` on this Mac with Blender 5.3.1. It regenerates `game/assets/studio.glb`, `studio/studio.json` and a standalone Cycles preview in `studio/review.png`. The preview uses studio lights and a camera created after GLB export. The game supplies the moving camera, stage, subjects, shadows and actual lights.

The instrument, lamps, paint jars, books, bindings, clock, pincushion-colored drawers, brush ferrules, postcards, paper plans, ruler, brass loupe, loose thread and hanging stars are original procedural geometry. No external model or texture files are used. Each finish is batched into a single primitive with vertex colors. Keep COLOR_0 and emissive strength during import. Use a 34° vertical lens at (0, 4, 21) aimed at the origin. Light positions and targets are constructed in studio.py.

Run `python3 studio/verify.py` to inspect the mesh counts and the stage clearance. It samples vertices rather than testing edge or triangle intersections. The tolerance excludes the table surface and small strips at cabinet edges. Review the integrated scene from the game camera as well.
