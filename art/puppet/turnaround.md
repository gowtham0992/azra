# Azra • The Sailmaker

[Open the full turnaround](turnaround.png) · [Character reference](azra-sailmaker.png) · [Generation brief](azra-reference.txt)

![Front, profile, rear and three-quarter views of Azra with her original materials and as a neutral sculpture](turnaround.png)

### Reading the plate

Each column pairs the finished surface above with a matte gray cast below. The camera is orthographic. The figure stays at the same height under the same lighting. Each short side tick marks one quarter of her height. The gray pass removes the normal map along with color and surface response. A feature still visible there exists in the shape of the model.

| Shot | Look for | Animation constraint |
|---|---|---|
| Front · 0° | The slight difference in brow height, the rolled cuffs and the weight of the large leather pouch on her right. | Preserve the line between the wrist and hip. At rest the belt and tool hang on opposite sides. |
| Profile · 90° | The forward nose, tucked chin, goggle rims and heel. Notice the piled folds where the wrap meets the narrow neck. | Keep the scarf clear of the chin as the head dips. Check the heel before settling the weight. |
| Rear · 180° | Tie at the nape, brass belt studs, sleeve repairs and uneven boot shafts. | The head carries the hair. The torso carries the wrap. Check the overlap at the nape on a turn. |
| Three-quarter · 45° | The eyebrow beyond the bridge of the nose, a cheek in profile, belt depth and the open silhouette between sleeve and waist. | Test glances from this direction to catch the instant when the far eye disappears. |

### Source and scope

The [approved image reference](azra-sailmaker.png) established the goggles, cropped black hair, red neck wrap, pale repairs and oversized boots. The Tripo conversion includes a tied lock reaching onto the upper back. Its repair stitches and the reference differ in placement. Use the image for color and costume intent, and the gray cast to place joints.

![Original front-view reference for the asset generator](azra-sailmaker.png)

The comparison uses one earlier game model throughout. The mesh has 139,499 triangles and three 4096 × 4096 maps for base color, metallic and roughness, and surface normals. Its rest height is one scene unit. The front faces positive Z in the game and the pouch lies on negative X. The editable Blender source is separate.

These are Blender inspection renders of the base pose. The playable version adds [seven procedural facial controls and eye shading](../../game/face.mjs), [joint weights, pose controls and a 1.35× scale](../../game/azra.mjs), and [separate moving braid and scarf extensions](../../game/tails.mjs). The hair tie and wrapped collar shown in this plate are part of the original mesh. The extra moving lengths are absent.

### Reproduction

The supplied comparison shows the higher density study. The [current model](../../game/assets/azra-lite.glb) has 35,099 triangles. Use bash art/puppet/turnaround.sh to inspect the compact model separately. The script writes compact-turnaround.png, or compact-turnaround-proof.png with the draft argument.
