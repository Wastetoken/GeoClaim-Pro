"""Run python index_localities.py [localities_all.kml] to refresh the regional snapshot."""
import sys, gzip, json, math, pathlib, urllib.request, xml.etree.ElementTree as ET
from collections import defaultdict
source = sys.argv[1] if len(sys.argv)>1 else urllib.request.urlopen('https://pub-b382766e0cb14ca8a47adf43b31f8333.r2.dev/localities/localities_all.kml')
regions = defaultdict(list)
out = pathlib.Path('public/regions')
out.mkdir(exist_ok=True,parents=True)
for _, p in ET.iterparse(source):
    if not p.tag.endswith('}Placemark'): continue
    coords = p.findtext('.//{*}coordinates','').strip()
    if coords:
        x,y = map(float,coords.split()[0].split(',')[:2])
        if p.findtext("{*}name","").strip().endswith((", The Moon",", Venus",", Mars",", Mercury")):
            p.clear()
            continue
        if x < -180: x += 360
        if abs(x)<=180 and abs(y)<=90:
            regions[math.floor(x/4)*4, math.floor(y/4)*4].append([x,y,p.findtext('{*}name','').strip(),p.findtext('{*}description','').strip()])
    p.clear()
index = []
for (x,y),rows in regions.items():
    (out/f'{x}_{y}.bin').write_bytes(gzip.compress(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=5,mtime=0))
    index.append([x,y,len(rows),sum(r[0] for r in rows)/len(rows),sum(r[1] for r in rows)/len(rows)])
(out/'index.json').write_text(json.dumps(index))
print(len(index),sum(r[2] for r in index))
