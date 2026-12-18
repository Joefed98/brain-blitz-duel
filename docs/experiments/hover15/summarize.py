"""Aggregate the deterministic experiments. Usage: python3 summarize.py SCRATCH."""
import csv
import json
import sys
from pathlib import Path
from statistics import median, quantiles

root = Path(__file__).parent
scratch = Path(sys.argv[1])
levels = dict(easy=24, normal=24, hard=19, expert=16)
profiles = ['average', 'good', 'great', 'near', 'elite']
proofs = {(r['level'], r['seed']): r for r in map(json.loads, (root/'qualified.jsonl').read_text().splitlines())}


def subset(group, level, seed, current):
    r = proofs.get((level, int(seed)))
    if group == 'rank':
        return r and r['rank'] <= levels[level]
    if group == 'slot':
        return r and r['slot']
    if group == 'current':
        return int(current)
    return True


def spread(values):
    q = quantiles(values, n=10, method='inclusive')
    return [round(v, 2) for v in (q[0], median(values), q[8])]


with (root/'outcomes.csv').open('w') as f:
    out = csv.writer(f, lineterminator='\n')
    out.writerow('experiment,group,level,attempts,survivors,perfect,s10,s50,s90,seconds10,seconds50,seconds90,late'.split(','))
    for exp in (['wide-'+p for p in profiles + ['delay','jitter','slow']]
                + ['pilot-'+p for p in profiles + ['wide','precise','thin','first']]):
        trials = list(csv.reader((scratch/(exp+'.csv')).open()))
        for group in ('all','current','slot','rank'):
            for level, n in levels.items():
                a = [list(map(int,r[5:])) for r in trials if r[2]==level and subset(group,level,r[3],r[4])]
                assert len(a)==(100 if group=='all' else n)*len(trials)//400
                out.writerow([exp,group,level,len(a),sum(t[3] for t in a),sum(t[4] for t in a),
                              *spread([t[0] for t in a]),*spread([t[1]/60 for t in a]),sum(t[2]>=23 for t in a)])

margins = list(map(json.loads, (scratch/'tolerance15.jsonl').read_text().splitlines()))
with (root/'margins.csv').open('w') as f:
    out = csv.writer(f, lineterminator='\n')
    out.writerow(['group','level','courses','phase','delta','tests','held','corrected','clean','saved','immediate',
                  *[k+str(t) for t in (15,18,21,24) for k in ('forced','blocked','considered','shortest')]])
    for group in ('all','current','slot','rank'):
        for level in levels:
            rows = [r for r in margins if r['level']==level and subset(group,level,r['seed'],r['current'])]
            stats = []
            for i in range(4):
                d = [r['delays'][i] for r in rows]
                stats += [sum(a[k] for a in d) for k in ['forcedContact','blocked','considered']]+[min(a['shortest'] for a in d)]
            for late in (False,True):
                for dt in (1,2):
                    a = [g for r in rows for g in r['groups'] if g['late']==late and g['delta']==dt]
                    out.writerow([group,level,len(rows),'late' if late else 'early',dt,
                                  *[sum(g[k] for g in a) for k in ['n','held','recovered','clean','saved','immediate']],*stats])

prior = list(csv.reader((scratch/'repeat15.csv').open()))
shift = list(csv.reader((scratch/'first-fixed15.csv').open()))
for level in levels:
    noisy = [r for r in prior if r[0]!='fixed' and r[2]==level]
    assert len(noisy)==1500 and all(r[5]==r[6] and r[9]=='0' for r in noisy)
    print(level, 'blocked', sum(r[-1]=='blocked' for r in noisy),
          'fixed completions before/after offset', *[sum(int(r[9]) for r in rows if r[0]=='fixed' and r[2]==level)
                                                    for rows in (prior,shift)])
