# The Joulz cast · Codex round

[Recommended line-up](lineup.png) · [All twelve designs beside Captain Joulz](comparison.png)

Mockups for Joe. Never merge. Each row uses one orthographic scale, including the Captain. A is my pick in each pair. The small arena and silhouette tests fit the whole equipped figure into 40 logical pixels of height. View these 2× PNGs at half their pixel dimensions to judge that size.

## What held the earlier rounds back

- [Round one](../cast/sheets/the-cast.jpg) has strong silhouettes. The trouble is what makes them strong. Cover the armour and you still see Flux’s horns and Spark’s spines. Ohm’s planted feet and weight across the shoulders are worth keeping.
- [Round two](../cast-2/sheets/the-cast-2.jpg) doubles down on spectacle. Static’s crown and Flux’s burst of spikes swallow the helmet outline. The bright slits and dark gaps between plates start to look like faces and mechanical joints.
- [Round three](../cast-3/sheets/the-cast-3.jpg) gets the wearer back. The coat and the sprinter’s stance work. But shrink the sabre, crossed batons and shoulder tools and too many of the remaining shapes are the same upright soldier. I want to know who just shoved me even when the ghost has lost its colour.

The [3D](../../../build-sheets-dec-2026/captain-joulz/3d.jpg) and [2D](../../../build-sheets-dec-2026/captain-joulz/2d.jpg) comparisons show the signed pictures alongside the game versions. In both, the Captain’s knees, wrists and waist stay narrow, the visor reads as one piece of glass and the cape gives him a second big shape. I kept his helmet construction and used a different large shape for each recruit.

## My six

| Sheet | Pick | Why |
| --- | --- | --- |
| [Spark](spark.png) | Slipstream | The yellow scarf stretches sideways while the back heel lifts. You can see the acceleration. Afterburn’s turbines mostly disappear behind the boots from the front. |
| [Ohm](ohm.png) | Breakwater | The emerald shield runs nearly to the ground and leaves one fist visible. Pile driver hides both hands and risks the mechanical look again. |
| [Flux](flux.png) | Orbit | The purple field ring frames the open hands. Its empty centre survives the ghost treatment. Polarity’s two poles merge with the helmet from some angles. |
| [Ember](ember.png) | Hotshot | One hot cutting edge above the shoulder and a pair of fuel tanks tell you what the orange suit is for. Kiln’s nozzle is a stronger close-up than a small silhouette. |
| [Static](static.png) | Red flag | White armour, a low baton and a red mantle pulled to one side give the Captain a rival. Crosscut’s paired handles echo Polarity too closely. |
| [Coil](coil.png) | Grapnel | The blue crouched figure carries a hook and a long hanging loop. The line pulls the eye down towards the floor. Reel’s wrist drums hide the hands. |

## Limits

These are static studies. Coil and Ember both carry high diagonal tools, so the low crouch and hanging loop matter most for Coil. Static’s baton is easy to lose on dark ground. I would rely on the mantle there. The long kit has no collision or animation tests. The arena floors are contrast studies, the ghost is a translucent treatment of the render, and 800 is a placeholder shop price. No device tests or app changes.

## Rebuild

Run here with Blender 4.3.2 on PATH and Python 3.12 with numpy, scikit-image, Pillow, fonttools, brotli and opencv-python-headless. Keep the sibling source and font directories from this branch.

```sh
work=$(mktemp -d)
python bodies.py "$work"
sh run.sh "$work" 0a 1a 1b 2a 2b 3a 3b 4a 4b 5a 5b 6a 6b
python sheets.py "$work"
```

[bodies.py](bodies.py) poses the shared [Captain sculpt](../cast/source/captain/) through the original cast helper, including stance data from that round. [render.py](render.py) builds the armour additions, fabric, equipment and materials in Blender and renders both angles in Cycles. The Captain is rendered under the same new lights, so his highlights differ from the reference. [sheets.py](sheets.py) filters render noise, composites the boards in Archivo and checks render margins and text bounds. No generated concept pictures were used.
