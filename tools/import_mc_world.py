"""Import an explicit, reproducible slice of local MC resources without running Flash."""
import json
import struct
import sys
import zlib
from pathlib import Path
from extract_mc import rect, tags


def collision(source, stride, width, height, cell=20):
    raw = source.read_bytes()
    if raw[:3] == b'CWS':
        raw = raw[:8] + zlib.decompress(raw[8:])
    _, offset = rect(raw, 8)
    payloads = [data[6:] for code, data in tags(raw, offset + 4) if code == 87]
    if len(payloads) != 1:
        raise ValueError('Expected one collision bitmap')
    bits = zlib.decompress(payloads[0])
    def allowed(x, y):
        i = int(y) * stride + int(x)
        return 0 <= x < width and 0 <= y < height and bool(bits[i >> 3] & (1 << (i & 7)))
    cols, rows = (width + cell - 1)//cell, (height + cell - 1)//cell
    grid = []
    for y in range(rows):
        line = ''
        for x in range(cols):
            cx, cy = x*cell+cell//2, y*cell+cell//2
            line += '1' if all(allowed(cx+dx, cy+dy) for dx,dy in [(0,0),(-5,-5),(5,-5),(-5,5),(5,5)]) else '0'
        grid.append(line)
    return {'cell': cell, 'cols': cols, 'rows': rows, 'grid': grid, 'sourceHash': source.name, 'stride': stride}


if __name__ == '__main__':
    root = Path(sys.argv[1]) / 'frontend' / 's' / 'res'
    out = Path(__file__).resolve().parents[1] / 'assets' / 'mc-world'
    out.mkdir(exist_ok=True)
    scenes = [
        {'id': 'village', 'sourceId': 1, 'name': 'Vila de Xuất Vân', 'originalName': 'Xuất Vân Thôn', 'width': 2000, 'height': 1500, 'spawn': {'x': 1000, 'y': 1000}, 'safe': True, 'jpg': '36d51dd37392edf908666bced3544007', 'hit': '4081417bc8ccedcb4dadcdacc73615f4', 'stride': 2031},
        {'id': 'outskirts', 'sourceId': 2, 'name': 'Arredores de Xuất Vân', 'originalName': 'Đông Xuất Vân', 'width': 2400, 'height': 1600, 'spawn': {'x': 2000, 'y': 900}, 'safe': False, 'jpg': '477aabea8ca323a4bbdd92b87e502618', 'hit': 'c237fec775b15b0b5c2c184878816c95', 'stride': 2450},
    ]
    for scene in scenes:
        (out / (scene['id']+'.jpg')).write_bytes((root / scene['jpg']).read_bytes())
        scene['collision'] = collision(root/scene['hit'], scene['stride'], scene['width'], scene['height'])
        scene['background'] = 'assets/mc-world/' + scene['id'] + '.jpg'
    (out / 'scenes.js').write_text('globalThis.MCScenes = '+json.dumps(scenes, ensure_ascii=False, separators=(',', ':'))+';\n', encoding='utf-8')
    print('Imported',len(scenes),'scenes with original collision bitmaps')
