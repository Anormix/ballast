"""Draws the PNG icons (Chrome does not accept SVG). Run after changing the design."""
import pathlib, struct, zlib

def curve(y):
    """The two quadratic segments of one wave in icon.svg."""
    for (x0, x1, x2), bend in (((18, 33, 48), -14), ((48, 63, 78), 14)):
        for i in range(41):
            t = i / 40
            yield ((1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t * t * x2,
                   y + 2 * (1 - t) * t * bend)

WAVES = [*curve(42), *curve(62)]

def pixel(x, y):
    if (x - 48) ** 2 + (y - 48) ** 2 > 46 ** 2:
        return (0, 0, 0, 0)
    if any((x - a) ** 2 + (y - b) ** 2 <= 3.5 ** 2 for a, b in WAVES):
        return (255, 255, 255, 255)
    return (29, 106, 122, 255)

def png(size, n=3):
    rows = b""
    for py in range(size):
        rows += b"\0"
        for px in range(size):
            s = [pixel((px + (i + .5) / n) * 96 / size, (py + (j + .5) / n) * 96 / size)
                 for i in range(n) for j in range(n)]
            solid = [c for c in s if c[3]]
            rgb = [round(sum(c[k] for c in solid) / len(solid)) if solid else 0 for k in range(3)]
            rows += bytes(rgb + [round(255 * len(solid) / len(s))])
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b""))

out = pathlib.Path(__file__).parent / "icons"
out.mkdir(exist_ok=True)
for size in (16, 32, 48, 96, 128):
    (out / f"ballast-{size}.png").write_bytes(png(size))
