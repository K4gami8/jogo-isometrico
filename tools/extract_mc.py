"""Decode only bitmap SWF timelines into PNG atlases; never executes ActionScript.

Usage: python tools/extract_mc.py PATH_TO_MCGAME_ROOT
Requires Pillow. Source files are opened read-only.
"""
import io
import json
import math
import re
from pathlib import Path
import struct
import sys
import zlib
from PIL import Image


class Bits:
    def __init__(self, data, offset=0):
        self.data, self.bit = data, offset * 8

    def read(self, count, signed=False):
        value = 0
        for _ in range(count):
            value = (value << 1) | ((self.data[self.bit // 8] >> (7 - self.bit % 8)) & 1)
            self.bit += 1
        if signed and count and value & (1 << (count - 1)):
            value -= 1 << count
        return value

    @property
    def offset(self):
        return (self.bit + 7) // 8


def rect(data, offset):
    bits = Bits(data, offset)
    size = bits.read(5)
    bounds = [bits.read(size, True) for _ in range(4)]
    return bounds, bits.offset


def matrix(data, offset):
    bits = Bits(data, offset)
    a = d = 1.0
    b = c = 0.0
    if bits.read(1):
        size = bits.read(5)
        a, d = bits.read(size, True) / 65536, bits.read(size, True) / 65536
    if bits.read(1):
        size = bits.read(5)
        b, c = bits.read(size, True) / 65536, bits.read(size, True) / 65536
    size = bits.read(5)
    tx, ty = bits.read(size, True), bits.read(size, True)
    return (a, b, c, d, tx, ty), bits.offset


def multiply(p, q):
    a, b, c, d, x, y = p
    e, f, g, h, u, v = q
    return (a*e+c*f, b*e+d*f, a*g+c*h, b*g+d*h, a*u+c*v+x, b*u+d*v+y)


def tags(data, offset):
    while offset + 2 <= len(data):
        header = struct.unpack_from('<H', data, offset)[0]
        offset += 2
        code, length = header >> 6, header & 63
        if length == 63:
            length = struct.unpack_from('<I', data, offset)[0]
            offset += 4
        yield code, data[offset:offset + length]
        offset += length
        if code == 0:
            break


def extract(source, destination, name, anchor):
    raw = source.read_bytes()
    if raw[:3] == b'CWS':
        raw = raw[:8] + zlib.decompress(raw[8:])
    elif raw[:3] != b'FWS':
        raise ValueError('Unsupported SWF signature')
    _, offset = rect(raw, 8)
    fps = struct.unpack_from('<H', raw, offset)[0] / 256
    offset += 4
    images, shapes, display, timeline, labels = {}, {}, {}, [], {}
    identity = (1, 0, 0, 1, 0, 0)
    for code, data in tags(raw, offset):
        if code == 35:  # DefineBitsJPEG3: encoded RGB bitmap + zlib alpha plane.
            ident, length = struct.unpack_from('<HI', data)
            encoded = data[6:6 + length]
            if encoded.startswith(b'\xff\xd9\xff\xd8'):
                encoded = encoded[2:]
            img = Image.open(io.BytesIO(encoded)).convert('RGBA')
            alpha = zlib.decompress(data[6 + length:])
            if len(alpha) != img.width * img.height:
                raise ValueError('Unexpected bitmap alpha size')
            img.putalpha(Image.frombytes('L', img.size, alpha))
            images[ident] = img
        elif code == 2:  # DefineShape: all selected source shapes are bitmap rectangles.
            ident = struct.unpack_from('<H', data)[0]
            bounds, pos = rect(data, 2)
            count = data[pos]
            pos += 1
            if count != 1 or data[pos] not in (0x40, 0x41, 0x42, 0x43):
                raise ValueError('Selected SWF needs a non-bitmap shape renderer')
            bitmap = struct.unpack_from('<H', data, pos + 1)[0]
            transform, pos = matrix(data, pos + 3)
            shapes[ident] = (bitmap, transform, bounds)
        elif code == 26:  # PlaceObject2 display list; transforms persist across frames.
            flags, depth = data[0], struct.unpack_from('<H', data, 1)[0]
            entry = dict(display.get(depth, {'matrix': identity}))
            pos = 3
            if flags & 2:
                entry['shape'] = struct.unpack_from('<H', data, pos)[0]
                pos += 2
            if flags & 4:
                entry['matrix'], pos = matrix(data, pos)
            if flags & 8:
                raise ValueError('Selected SWF uses a color transform; extend extractor first')
            display[depth] = entry
        elif code == 28:
            display.pop(struct.unpack_from('<H', data)[0], None)
        elif code == 43:
            labels[data.split(b'\0', 1)[0].decode()] = len(timeline)
        elif code == 1:
            timeline.append({depth: dict(entry) for depth, entry in display.items()})
    if '--inspect' in sys.argv:
        print(name, 'fps', fps, 'images', len(images), 'shapes', len(shapes), 'frames', len(timeline))
        print('image sizes', [im.size for im in list(images.values())[:4]])
        print('shapes', list(shapes.items())[:2], 'placements', timeline[:2])
        return
    frames, unique, cells, lookup = [], [], [], {}
    for display in timeline:
        frame = Image.new('RGBA', (max(200, anchor[0]*2+40), max(150, anchor[1]+100)))
        for _, entry in sorted(display.items()):
            bitmap, fill, _ = shapes[entry['shape']]
            a, b, c, d, x, y = multiply(entry['matrix'], fill)
            a, b, c, d, x, y = [v / 20 for v in (a, b, c, d, x, y)]
            determinant = a*d-b*c
            if abs(determinant) < 1e-8:
                continue
            inverse = (d/determinant, -c/determinant, (c*y-d*x)/determinant,
                       -b/determinant, a/determinant, (b*x-a*y)/determinant)
            placed = images[bitmap].transform(frame.size, Image.Transform.AFFINE, inverse, Image.Resampling.BICUBIC)
            frame = Image.alpha_composite(frame, placed)
        bounds = frame.getbbox()
        if not bounds:
            raise ValueError('Empty character frame')
        crop = frame.crop(bounds)
        key = (bounds, crop.tobytes())
        if key not in lookup:
            lookup[key] = len(unique)
            unique.append(crop)
            cells.append({'w': crop.width, 'h': crop.height, 'offsetX': bounds[0] - anchor[0], 'offsetY': bounds[1] - anchor[1]})
        frames.append(lookup[key])
    cell_width = max(img.width for img in unique) + 2
    cell_height = max(img.height for img in unique) + 2
    columns = 12
    sheet = Image.new('RGBA', (cell_width * columns, cell_height * math.ceil(len(unique)/columns)))
    for i, img in enumerate(unique):
        x, y = i % columns * cell_width + 1, i // columns * cell_height + 1
        sheet.paste(img, (x, y))
        cells[i].update(x=x, y=y)
    ordered = sorted(((label, start) for label, start in labels.items() if re.fullmatch(r'[0-7]-[0-7]', label)), key=lambda item:item[1])
    animations = {}
    for i, (label, start) in enumerate(ordered):
        end = ordered[i+1][1] if i+1 < len(ordered) else len(frames)
        animations[label] = frames[start:end]
    destination.mkdir(parents=True, exist_ok=True)
    sheet.save(destination / (name + '.png'), optimize=True)
    metadata = {'image': name + '.png', 'fps': fps, 'anchor': anchor, 'sourceHash': source.name,
                'frames': cells, 'animations': animations}
    (destination / (name + '.json')).write_text(json.dumps(metadata, separators=(',', ':')), encoding='utf-8')
    preview = Image.new('RGBA', (400, 240), '#243b2e')
    for i, direction in enumerate([0, 2, 1, 3, 4, 5, 6, 7]):
        n = animations[str(direction) + '-0'][0]
        img = unique[n]
        preview.alpha_composite(img, (i % 4 * 100 + 50 + cells[n]['offsetX'], i // 4 * 120 + 105 + cells[n]['offsetY']))
    preview.save(destination / (name + '-preview.png'))
    print(name, len(frames), 'frames;', len(unique), 'unique;', sheet.size, 'atlas;', (destination / (name + '.png')).stat().st_size, 'bytes')


if __name__ == '__main__':
    root = Path(sys.argv[1])
    destination = Path(__file__).resolve().parents[1] / 'assets' / 'mc-test'
    for name, digest, anchor in [('male', 'b68e68f7e6ed33ca378b507e60664d2b', (100, 102)), ('female', 'd0f31343c4877922fc9201747607b3b3', (87, 101)), ('mushroom', '28af28f7cb24a4660eccf8576a787c5d', (60,59)), ('guide', '695827cf4ae73fde8b4f02d84c35cc19', (98,151))]:
        extract(root / 'frontend' / 's' / 'res' / digest, destination, name, anchor)
    metadata = {name: json.loads((destination / (name+'.json')).read_text()) for name in ['mushroom','guide']}
    world = destination.parent / 'mc-world'
    world.mkdir(exist_ok=True)
    (world / 'sprites.js').write_text('Object.assign(globalThis.MCSpriteData,'+json.dumps(metadata,separators=(',',':'))+');\n',encoding='utf-8')
