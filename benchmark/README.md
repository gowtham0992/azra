# Ember • The navigator’s gauge

**Game asset.** Run `bash benchmark/instrument.sh` on the production Mac. The procedural model exports to `game/assets/instrument.glb` with vertex colors, eight PBR materials and no keyframes. The dimensions and transforms below use glTF coordinates. The offline inspection pass creates `instrument-review.png` with a separate camera and lights after the export. The review uses a 125° opening.

| Node | Control |
|---|---|
| Ember | Identity. Origin at the center, disk diameter approximately 1, positive Z toward the viewer. |
| Hinge | Axis at (−0.521, 0, 0.192). Set local Y rotation from 0 to −π radians. Halfway, the lid faces sideways and extends toward the viewer. At the end it rests to the left of the dial. |
| Dial | Set local Z rotation in radians. Positive is counterclockwise viewed from the front. |

Heart is the emissive material with a baseline strength of 6. The real-time version uses two transparent materials for the glass and its highlights. They rely on environment reflections and do not implement full optical refraction.

**Phase 0 reference.** Run `bash benchmark/render.sh` for the editable Blender study and Cycles beauty shot, or `bash benchmark/render.sh draft` for a small preview. The launcher isolates Blender resources on the external drive. The 1280 × 800 still took 12.128 seconds to render with a warmed Metal cache. The first small frame needed 84.057 seconds including initial shader compilation. The two sample counts and resolutions differ. These measurements cannot predict a character shot or game frame rate.

For the editable study, run `blender -b --factory-startup --disable-autoexec benchmark/ember.blend --python-exit-code 1 -P benchmark/verify.py` with the environment from render.sh to verify the keyed emitter, hinge, camera and output image.
