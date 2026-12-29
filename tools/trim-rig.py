"""Keep only what the app reads from a human-muscle-rig release.  python3 tools/trim-rig.py <release folder>"""
import json, shutil, sys

src = sys.argv[1] + '/human-muscle-rig'
m = json.load(open(src + '.json'))
motion = json.load(open(src + '.motion.json'))
joints = [{k: j[k] for k in ('name', 'parent', 'position', 'dof', 'ease', 'keeps') if j.get(k)} for j in m['joints']]
fingers = {k: v for k, v in motion['poses']['chin_up_mid']['angles'].items() if k.split('_')[0] in ('index', 'middle', 'ring', 'little', 'thumb')}
out = {
    'joints': joints,
    'drivers': m['drivers'],
    'structures': [{'id': s['id'], 'name': s['names']['en'], 'side': s['side'], 'cell': s['cell'], 'layer': s['layer'], 'group': s['group'], **({'surface': s['surface']} if s.get('surface') else {})} for s in m['structures']],
    'patches': [{k: p[k] for k in ('cell', 'covering', 'deep')} for p in m['patches']],
    'stand': m['poses']['stand']['rootTranslation'],
    'fist': fingers,
    # reference results for data.test.js: named angles in, joint rotations out
    'check': {n: {'angles': motion['poses'][n]['angles'], 'rotations': m['poses'][n]['rotations']} for n in ('stand', 't_pose', 'arms_overhead', 'overhead_elbows_bent')},
}
json.dump(out, open('assets/rig.json', 'w'), separators=(',', ':'))
shutil.copy(src + '.meshopt.glb', 'assets/body.glb')
shutil.copy(src + '.NOTICE.md', 'assets/body-NOTICE.md')
