# Wick • Mechanical star carrier

![Neutral-key front and wing-on profile](wick-review.png)

The [concept reference](wick-source.png) and [original direction](01-direction.txt) informed the private Tripo source. The color pass above comes from the [optimized game geometry](../../game/assets/wick.glb), rendered in Blender. It contains no extra illumination in the breast lamp or procedural eye glints.

### Bind-space landmarks

Use Three.js coordinates with the character facing positive Z. The wings span one unit. Surface sampling and the orthographic plate give the following approximate placements, before any parent transform.

| Point | X | Y | Z |
|---|---:|---:|---:|
| Eye centers, outer surfaces | −.040 and .033 | .242 | .080 |
| Neck pivot | −.003 | .194 | .024 |
| Shoulder pins | ±.101 | .181 | −.016 |
| Inner brass link | ±.178 | .217 | −.034 |
| Outer elbow | ±.240 | .244 | −.040 |
| Star lamp, front face | −.001 | .147 | .071 |
| Sternum | .000 | .144 | −.006 |
| Suggested saddle, upper surface | .000 | .210 | −.068 |

The lamp rim extends about .035 from the center. The luminous portion spans a radius closer to .023. The inside edges of the wings, head and tail are joined in a single surface. Keep the shoulder influence out of the forked tail below .104. The back slopes down behind the head. A level saddle needs a thicker back edge.

### Rebuild

The archived review script reads the included game geometry. Run bash art/wick/review.sh with Blender available. The compact model contains 36,900 triangles, one material, a 2048-square base color map and two 1024-square surface maps. The private master and conversion inputs are excluded.
