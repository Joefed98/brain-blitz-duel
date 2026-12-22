# Coral Pop, round 2: the bubble pick (December 2026)

[`sheet.jpg`](sheet.jpg) is for Joe's pick. [`mid-a-and-b.jpg`](mid-a-and-b.jpg) is the same screen on its own, at 2x. The win, the loss and the 375x667 size follow the pick.

- **From the Claude trial (PR 824), drawn by its own code:** the background, the seabed, the launcher with its power bars, the red rope, and no strip or panel.
- **After Codex (PR 789):** the twisted red and orange roots, and a face on each creature. Both were modelled again in Blender.
- **Left out:** the trial's earned mine, because the rules page puts it in stage 2.
- **Set up by hand:** the reef, so that both styles show matching creatures.

To redraw from `source/`: `node serve.mjs`, then `node pick.mjs`. `art/reef.py` renders the bubbles and roots and needs Blender's `bpy` package. No picture is AI-generated.
