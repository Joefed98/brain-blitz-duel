"""Writes a round-2 game page (mockups only). python3 tools/page2.py <game> <Title>"""
import sys
g, title = sys.argv[1], sys.argv[2]
open(f'r2-{g}.html','w').write(f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}: round 2</title>
<link rel="stylesheet" href="assets/kit.css">
<link rel="stylesheet" href="assets/r2/kit2.css">
<link rel="stylesheet" href="assets/games/{g}.css">
<link rel="stylesheet" href="assets/r2/{g}.css">
</head>
<body>
<script src="assets/boards.js"></script>
<script src="assets/kit.js"></script>
<script src="assets/r2/kit2.js"></script>
<script src="assets/games/{g}.js"></script>
<script src="assets/r2/{g}.js"></script>
<script>
K.render(G2.{g}.page());
</script>
</body>
</html>
''')
