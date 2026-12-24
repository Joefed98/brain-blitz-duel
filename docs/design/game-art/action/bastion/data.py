"""Writes src/lib/arcade/bastionField.data.ts from pack.py's out/data.json. Run beside out/: python data.py <repo root>"""
import json, sys
d=json.load(open("out/data.json")); p=sys.argv[1]+"/src/lib/arcade/bastionField.data.ts"; s=open(p).read()
f=lambda v:"["+", ".join(str(x) for x in v)+"]"
i=s.index("export const BASTION_KIT")
o=s[:i]+"export const BASTION_KIT: Readonly<Record<string, readonly number[]>> = {\n"+"".join(f"  {k}: {f(d['kit'][k])},\n" for k in sorted(d['kit']))
o+="};\nexport const BASTION_GUN: readonly (readonly number[])[] = [\n"+"".join(f"  {f(g)},\n" for g in d['gun'])+"];\nexport const BASTION_BREACH: Readonly<Record<string, readonly number[]>> = {\n"+"".join(f"  {k}: {f(v)},\n" for k,v in d['breach'].items())+"};\n"
open(p,"w").write(o)
