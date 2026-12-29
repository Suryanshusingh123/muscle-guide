# Muscle Guide

Run `python3 -m http.server 4173` in this folder, then open http://localhost:4173. No build step.
Test the planner and muscle map with `node data.test.js`, and calories and meals with `node food.test.js`.

- `assets/body.glb`, `assets/rig.json`: [human-muscle-rig](https://github.com/robin38n/human-muscle-rig) 1.2.0 © 2026 Robin Neubauer, CC BY 4.0, adapted from BodyParts3D (see `assets/body-NOTICE.md`). Keep the credit in the page footer. `tools/trim-rig.py` makes `rig.json` from a release.
- `parts.js`: the parts of each muscle, and the rules that sort exercises into them by name.
- `moves.js`: the movements, and which exercises use them. `rig.js` turns their angles into joint rotations; `node rig.test.js` compares it with the model's reference poses.
- `assets/exercises.json`: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), Unlicense. Photos load from that repository.
- `vendor/`: three.js 0.188.0, MIT.
