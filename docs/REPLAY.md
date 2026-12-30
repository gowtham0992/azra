# How AZRA works

**A puppet, a table and a camera.** At the beginning of the film, a painted sky fills the frame. Moving the same perspective camera away from the puppet reveals the edge of that painting. The stars, span, studio, cables and characters occupy the same Y-up coordinate system. The view travels through the fourth wall in [chapter.mjs](../game/chapter.mjs). The sky is a generated still mapped onto physical scenery. The puppet, flying machine, bridge, star and room are rendered meshes.

## One shot to investigate

Look at the second act twice. Scrub backward and the bridge leaves, flying fasteners and loose fittings return to their hinges. Find frame 48 and bring the bird under Azra. First leave its wings folded. Then open them to about four-fifths of their travel and try the same pass.

[rescue.mjs](../game/rescue.mjs) measures closest approach between a moving saddle and a pair of falling feet in 3D. It searches the stationary point of squared separation. The catch needs both proximity and adequate spread. Inside reach, a short alignment and deceleration make the saddle take the load. It drops as it absorbs the impact. The transition into the final hop happens 3.375 seconds after launch. Outside reach the feet keep falling. An editor can seek to any time without simulating all previous frames.

The two lights in [flight.mjs](../game/flight.mjs) live at different depths. The camera projects a key onto the screen. A ray from the pointer intersects that key's depth plane, and a piecewise quintic curve threads its world position at one-third or two-thirds of the flight. Ring hits test physical locations. The reflected thread is an authored directional puzzle, not an optical simulation.

## How Azra moves

The approved design was the girl with a trailing red scarf and one black braid. The base puppet began as a front study with clipped hair and short scarf ends. Tripo made a high-density static mesh. Blender reduced it to 139,499 faces and then a runtime version with 35,099 faces. The sampler protects hands and face. The plait and loose cloth were constructed separately so their phases, gravity response and stiffness could differ.

[azra.mjs](../game/azra.mjs) builds a skeleton around the normalized rest mesh and weights the surface in code. Leg motion near the first break solves for the ankle height and knee angle. Seven facial channels, including separate brows and lids, work with a custom eye material. [tails.mjs](../game/tails.mjs) rebuilds the braid and scarf from time and motion. The performance uses held poses with smoother flight available. The camera has its own continuous clock.

## Reproduction and recording

The last complete take stores edits locally, not a movie. Repeat playback reads those values and recalculates the motion. Record film makes a new canvas recording and mixes in a browser audio stream. Browser codec support varies. Keep the tab visible. The in-engine demonstration recorder uses the same scene and player actions and redraws the controls over the captured canvas, so it does not contain personal desktop footage.

The movement tests cover closest-pass tolerances, retry hints, support from the saddle, frame-rate-independent seeking at 30, 60 and 144 Hz, flight continuity and key interpolation. Passing mathematical tests does not establish GPU performance. Use the optional metrics overlay to inspect the display and machine being tested.

## The signal

The player sets the gap between the first two knocks. The game stores 0.22 to 1.6 seconds so the reply stays inside a fixed musical phrase. When the player closes the last eyelet the sewn star moves off the fabric toward the light on Wick's chest. The cloth remains behind. The response reuses the interval the player set. During replay, the six stitch times are scaled into the same two-second shot. A previous three-act take has a fallback rhythm.

Press R while watching a main shot to try it again with the original decisions in the other two shots. A successful correction replaces the edited values. Recording is a separate mode so the control overlay cannot interrupt the capture.

The [cabin](../cabin/README.md) is separate from the stage. The same skinned actors move between the two at a cut. The continuous reveal still occurs in the main set. The lighting at the brass porthole, the opening repair and the reunion uses the same physical coordinates in that second room.
