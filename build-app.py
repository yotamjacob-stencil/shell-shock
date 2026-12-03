"""Build everything the site serves.
1. game/build.py: game/shell.html + game/js/*.js -> game/ShellShock.html (the single-file game)
2. that file + src/cloud.js + install/offline tags -> index.html (what Vercel serves)
Usage: python3 build-app.py"""
import sys, shutil, os, subprocess
here = os.path.dirname(os.path.abspath(__file__))
subprocess.run([sys.executable, os.path.join(here, 'game', 'build.py')], check=True)
src = open(os.path.join(here, 'game', 'ShellShock.html')).read()
cloud = open(os.path.join(here, 'src/cloud.js')).read()
head = """<meta name="theme-color" content="#0c0a18">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Shell Shock">
<meta name="description" content="Tap the endless egg. Hire flying monkeys. Crack layer after layer.">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>html,body{overscroll-behavior:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}</style>
<script>
""" + cloud + """
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
</script>
"""
marker = '<title>'
assert src.count(marker) == 1
out = src.replace(marker, head + marker)
open(os.path.join(here, 'index.html'), 'w').write(out)
for f in ['sw.js', 'manifest.webmanifest']: shutil.copy(os.path.join(here, 'src', f), os.path.join(here, f))
print('index.html', len(out) // 1024, 'KB')
