# AZRA · How we directed the game

This is a curated production record. The prompts below condense working conversations and revision requests into reusable directions. The four linked image briefs preserve the actual art direction text. The linked files show where each decision landed. A generated image can vary between takes. To reproduce the game itself, use the included assets and the [build instructions](../README.md).

## 1 · Choosing a world with something to do

The early request was for a space adventure that felt enormous. A gallery review shifted the question toward how puppet films are made. The director chose the name Azra and asked for a tactile, miniature stop-motion world. The idea that survived was a camera move through the edge of the set. The player who sees the wires gets to move them.

**Working direction**

> Put a mechanic on a forgotten ship. Give her a small companion carrying the last beat of a star. Freeze the action as the world runs out of movement. Pull one camera far enough back to let a player repair the shot. Keep the physical positions of the puppets and set intact. Let a bad edit fail and a new edit change the outcome. Give the player a replay of the version they made.

The resulting three verbs were repair, catch and release. The [production bible](../production/bible.html) contains the shot list, stage scale, character plates and sound cues.

## 2 · Casting and making the puppets

**Azra.** Three alternatives were explored in one [casting lineup](../art/concepts/01-lineup.png) using the [lineup prompt](../art/concepts/01-prompt.txt). The director picked C, the Sailmaker, with the warmth and curiosity of B. The [front-view direction](../art/puppet/azra-reference.txt) produced a separate [reference](../art/puppet/azra-sailmaker.png). It opens the arms, empties the hands and shortens loose hair and cloth, so those parts can move independently in the game.

> Keep the profile recognizable in a gray cast. Put the goggle rims above her brows. Let the boots bear weight. Let the head lead a turn and the braid catch up. On the first reply, change the eyebrows before she smiles.

ImageGen supplied the reference. Tripo produced a detailed static mesh. Blender preparation reduced the geometry in stages. Compare the [inspection plate](../art/puppet/turnaround.png) with the lighter [browser model](../game/assets/azra-lite.glb). The runtime adds [joint weights and acting](../game/azra.mjs), [facial controls](../game/face.mjs) and [loose cloth and hair](../game/tails.mjs).

**Wick.** The first version used code-built articulated wings. The next direction was to make the bird read more clearly. The [new brief](../art/wick/01-direction.txt) called for a small swift with a visible star lamp, a leather saddle and spread wings. ImageGen supplied the [front view](../art/wick/wick-source.png), Tripo the static mesh and Blender the optimized model. The [rig notes](../art/wick/rig-reference.md) explain why the shoulder must turn without taking the tail with it. The [current rig](../game/wick.mjs) drives the exported geometry.

## 3 · Building the two scales

> Keep the sky quiet behind the actors. Use a deep blue painted cyclorama, a thin distant crescent and traces of gold. Leave the star out of the painting so it can dim and revive in three dimensions.

The [sky prompt](../art/sky/cyclorama.txt) led to the painted [backing](../game/assets/cyclorama.png). The [solar shader](../game/solar.mjs) carries the changing star. The [workshop](../studio/studio.py) and [compass](../benchmark/instrument.py) were built with Blender scripts. The compass needs a real hinge because the same lid opens in the first scene and aims reflected light in the last. The mirror is an authored alignment puzzle.

## 4 · Testing the rescue

> Start with the girl at the broken lip. Project the bird's saddle beneath her boots. Scrub both forward and backward. Show one near miss, one contact with too little wing support and one catch where the bird dips under the weight before climbing. Do not reward the same landing for all three.

The [motion engine](../game/rescue.mjs) measures the closest pass in space. Its [tests](../game/rescue.test.mjs) check pose continuity and replay at different sampling rates. The final crossing has its own [flight curve](../game/flight.mjs) and [tests](../game/flight.test.mjs). The two keys are constrained to separate planes in depth.

## 5 · Listening for the reply

> Give Azra two small metallic taps. Leave enough space for doubt before a spring chirps back. Let paired celesta notes and a bowed answer carry that exchange into the score. Leave the final four seconds of the last cue empty for one more reply.

OpenAI Sound generated original instrumental cues and foley. The team auditioned and edited those recordings. The [audio timeline](../game/orchestra.mjs) places the cues against the actions and stops failed takes before the successful landing. The end uses the same little exchange heard at the beginning.

## 6 · Practical influences

- [The Society of Very Merry Gentlemen](https://astra-games.ycombinator.com/g/the-society-of-very-merry-gentlemen-2dv) suggested testing a short isolated performance before a longer cut.
- [The First Watch](https://leroll.github.io/play-html/first-watch/) demonstrated how to compare the sculpt against a finished view at a fixed camera.
- [Bloom](https://github.com/PallavAg/bloom-woolen-world) showed how textile construction can guide timing.
- [Cargo Ship Crane Operator](https://github.com/snowmaker/cargo-crane-operator) illustrated how to test a mechanical consequence before polishing the set.
- [NO AIR](https://github.com/max7dev/no-air-workflow) paired concept frames with actual game views.
- [Dune Crossing](https://github.com/khurrambhutto/shai-hulud) demonstrated connected rider, body and camera movement.

These links document process influences. AZRA uses its own designs and generated assets. The working brief, private accounts, unedited generation histories and full-resolution modeling masters are outside the source handoff.

## 6 · Turning the pilot into a complete story

The director asked whether AZRA would grow beyond the first cut and whether it was a game or a film. We committed to a game that produces a film. We looked again at the [YC gallery](https://astra-games.ycombinator.com/), especially [VÆRKH](https://astra-games.ycombinator.com/g/vaerkh-26j) and [After Rain](https://astra-games.ycombinator.com/g/after-rain-meridian-run-26s). Both make changing a moment part of play. Our version lets the animator interrupt a saved take, edit a shot and retain the other choices.

> On the ship every morning, the girl sends two knocks into a speaking tube. Give the player that rhythm. Say what she means by it once. This time a broken compass answers. At the end her bird gives up its light. Show exactly what it costs. Let the player stitch a new heart from the sailmaker's own thread and hear those knocks come back.

A second Blender set became [the cabin](../cabin/README.md). The star pattern is real [raised yarn](../game/heart.mjs). The [story controls](../game/bookends.mjs) remember the interval and the stitch rhythm. Three more original Sound cues add sparse celesta, a felt needle and a chamber orchestra for the reunion. The recording of the finished film omits the editing interface, as distinct from the annotated playthrough of the game.
