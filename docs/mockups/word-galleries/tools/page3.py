"""Writes a round-3 game page (mockups only). python3 tools/page3.py <game> '<lede>'"""
import os, sys, json
g, lede = sys.argv[1], sys.argv[2]
r3css = f'<link rel="stylesheet" href="assets/r3/{g}.css">\n' if os.path.exists(f'assets/r3/{g}.css') else ''
game_js = '<script src="assets/r2/forage-boards.js"></script>' if g == 'forage' else f'<script src="assets/games/{g}.js"></script>'
open(f'r3-{g}.html','w').write(f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{g.capitalize()}: round 3</title>
<link rel="stylesheet" href="assets/kit.css">
<link rel="stylesheet" href="assets/r2/kit2.css">
<link rel="stylesheet" href="assets/r3/kit3.css">
<link rel="stylesheet" href="assets/games/{g}.css">
<link rel="stylesheet" href="assets/r2/{g}.css">
{r3css}</head>
<body>
<script src="assets/boards.js"></script>
<script src="assets/kit.js"></script>
<script src="assets/r2/kit2.js"></script>
<script src="assets/r3/kit3.js"></script>
{game_js}
<script src="assets/r2/{g}.js"></script>
<script>
K.render(K.r3Page(G2.{g}.page(), "{g}", {json.dumps(lede)}));
</script>
</body>
</html>
''')
