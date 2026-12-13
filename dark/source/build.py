# Build: splices the tour data, the 3D viewer and three.js into src.html and writes ../index.html.
# Run from anywhere:  python3 dark/source/build.py
import os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
s = open(D + 'src.html', encoding='utf-8').read()
parts = {'/*TOURDATA_INLINED_BY_BUILD*/': open(D + 'tourdata.js', encoding='utf-8').read(),
         '/*K3D_INLINED_BY_BUILD*/': open(D + 'k3d.js', encoding='utf-8').read(),
         '<!--THREE_JS_INLINED_HERE_BY_BUILD-->': '<script>' + open(D + 'three.min.js', encoding='utf-8').read() + '</script>'}
for m, body in parts.items():
    assert s.count(m) == 1, 'marker missing or repeated: ' + m
    s = s.replace(m, body)
out = os.path.normpath(D + '../index.html')
open(out, 'w', encoding='utf-8').write(s)
print('built', len(s.encode('utf-8')), 'bytes ->', out)
