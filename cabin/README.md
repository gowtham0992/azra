# The Loom

[Cabin from the animator’s camera](review.png) · [Face and materials](detail.png)

A pair of Blender Cycles framing proofs, using the game’s resting Azra and painted sky. The game places its own animated actors, light and sky. The table center is open for the mending action.

Rebuild on the production Mac from the project root with `bash cabin/build.sh`. The [generator](loom.py) creates the shell, props, small walnut and woven maps and the packed [set](../game/assets/cabin.glb). Run `bash cabin/proof.sh` to check the exported GLB at two distances. Both scripts place Blender working files under `cabin/.cache`.

The set uses Y up, a clear circular opening of radius 1.08 at (0.60, 1.31, −0.90), and a worktop at Y 0.65 from Z 0.19 to 0.92. Keep items in the center between X −1 and +1. A front camera at (0, 1.20, 3.10) aims at (0, 1.04, 0) with a 34° vertical field of view. The [proof setup](proof.py) combines warm practicals with cool light through the window. It reads Azra and the background after import, keeping both separate from the asset.

The brass rosettes and charts repeat the compass star. Uneven page heights, irregular winding, scarred screws and exposed stitches support close shots. All geometry and embedded textures of the cabin itself are procedural. The [asset report](cabin.json) counts indexed triangles and material batches before shadow or effect passes.
