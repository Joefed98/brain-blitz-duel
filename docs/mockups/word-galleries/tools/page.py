"""Writes a game's gallery page and finish page shell (mockups only). python3 tools/page.py <game> <Title>"""
import sys
g, title = sys.argv[1], sys.argv[2]
head = lambda t: f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title>
<link rel="stylesheet" href="assets/kit.css">
<link rel="stylesheet" href="assets/games/{g}.css">
</head>
<body>
<script src="assets/boards.js"></script>
<script src="assets/kit.js"></script>
<script src="assets/games/{g}.js"></script>
'''
open(f'finish-{g}.html','w').write(head(f'{title}: the finish')+f'<script>\nK.finishPage("{g}", "{title}", G.{g}.finish);\n</script>\n</body>\n</html>\n')
open(f'{g}.html','w').write(head(f'{title}: word gallery')+f'<script>\nK.render(G.{g}.page());\n</script>\n</body>\n</html>\n')
