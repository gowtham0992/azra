# AZRA • Performance runs

30 December 2026 UTC. Local loopback server. Browser observations use the optional metrics readout (?metrics). Timing covers requestAnimationFrame callback intervals while the scene animates. Load measures time since navigation to the first completed JS render, including asset fetch and decode. Heap is the browser-reported JavaScript heap when available. None of these readings measures GPU frame completion directly.

| Local Chrome, Begin → hinge visible | Baseline | After first optimization |
|---|---:|---:|
| Drawing buffer | 1872 × 820 | 1800 × 788 |
| Boot, ms | 2930 | 1362 |
| Samples | 1001 | 1270 |
| Median interval, ms | 8.4 | 8.3 |
| 95th percentile, ms | 16.9 | 9.1 |
| Worst interval, ms | 58.1 | 16.6 |
| Peak triangles, including shadow work | 719008 | 475352 |
| Final draws | 131 | 88 |
| Ending heap, MB | 144.4 | 74.3 |

Same Chrome tab and opening action, single before and after passes, normal caching. Changed the rendering resolution ceiling between passes. Improvements cannot be attributed solely to one change. The short scene is not representative of every browser or effect. The first pass used the uncompressed character maps and the original swift. Repeat after bird integration.

The baseline full take using the demonstration recorder in the in-app browser at 1280 × 720 produced 8239 active frame intervals. Median 8.3 ms, 95th percentile 9.1 ms, peak stall 192.2 ms, first draw 1743 ms. Recording is a separate, heavier workload. The earlier H.264 browser capture contained a corrupt frame. The game now prefers VP9/Opus in WebM when supported. The WebM exported by the player and the demo recording both passed FFmpeg strict decoding. FFmpeg's H.264 transcode of the player recording ran 69 seconds.

The target play time is 3–5 minutes including player experimentation. An early independent review took approximately 125 seconds with a retry. A subsequent uncut run by the developer who knew the puzzle solutions took 103.5 seconds. Do not quote the target as a measured user result.

## Release run with the second Wick

The original Tripo bird introduced a 241.4 ms frame interval as its maps and material entered the scene during a 1146 × 865 replay. After a warm-up pass before the first shot, the same shot had a maximum of 9.4 ms and startup took 1316 ms. This trades startup work for more even playback. These are single-session observations, not a device guarantee.

In the final packaged demonstration at 1280 × 720, over 8822 active animation intervals the median was 8.3 ms and p95 9.2 ms. The largest sampled interval was 9.4 ms. The last heap estimate was 40.8 MB. Peak scene count reached 539,120 triangles including shadow passes. The independent Chrome trial of the preceding performance changes took 149 seconds with one planned miss. The final recorded playthrough took 116.25 seconds with a deliberate weak-wing failure and informed control positions. These are agent trials. Human first-play duration remains unmeasured.

## Extended cut · 30 December 2026

- Internal Chrome reviewer used visible controls without skipping any sequence. First action 02:09:22 UTC. The last shot was still fading at 02:12:37. The end card was visible by 02:12:42. This brackets the run at approximately 195–200 seconds. The reviewer had prior production knowledge. This is neither a human user study nor an average.
- Final in-app packaged run, 1280 × 720 buffer, game recording the live scene and controls. First JS draw 999 ms, 17,293 measured animation intervals including the cabin. Median 8.3 ms, 95th percentile 9.1 ms, maximum 16.6 ms. Peak reported draw workload 539,120 triangles including multipass rendering, final JS heap 44.2 MB. Measurement excludes stationary frames in the three dock editors. The recording redraws the editing guides over the live canvas. It excludes the diagnostic overlay.
- The earlier Chrome review measured core scenes only. On the 1800 × 788 drawing buffer, p50 was 8.3 ms, p95 9.2 ms, max 17.6 ms. These times are observed animation intervals, not general claims about GPU speed.
- Handoff targets a desktop with WebGL 2. A narrow viewport check on the title did not establish mobile playability. The hosted output was played through. The direct file URL is outside the test browser's permitted protocols. The build checks the standalone document by reconstructing each of its 15 embedded blobs and comparing every byte with the originals.
