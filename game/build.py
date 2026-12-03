"""Build the single-file game: shell.html + js/*.js (in name order) -> ShellShock.html."""
import glob, os
here = os.path.dirname(os.path.abspath(__file__))
shell = open(os.path.join(here, 'shell.html')).read()
js = '\n'.join(open(f).read() for f in sorted(glob.glob(os.path.join(here, 'js', '*.js'))))
open(os.path.join(here, 'ShellShock.html'), 'w').write(shell.replace('/*__JS__*/', js))
