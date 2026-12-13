# Mid-play mock-ups for all 6 Gridbreaker eras plus the New York -> Niagara screen tear.
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from review_pages import BG, CLEAN, FOSS, TR, sprites as base_sprites

W, H = 1080, 1920
OUT = '_look/mock'
FILES = {
    'ny': '1-newyork.png', 'niagara': '2-niagara.png', 'denmark': '3-denmark.png',
    'europe': '4-europe.png', 'vietnam': '5-vietnam.png', 'asia': '6-asia.png', 'tear': '7-tear.png',
}
DROP_MAP = {
    'solar': 'sun', 'wind': 'turbine', 'hydro': 'wave', 'nuclear': 'atom',
    'geothermal': 'geo', 'battery': 'battery', 'interconnector': 'pylon', 'fusion': 'fusion',
    'brownout': 'bulb', 'curtailment': 'valve', 'breaker': 'switch', 'gasprice': 'flame',
    'negative': 'coin', 'polarity': 'magnet',
}
PIXEL_ERAS = {'ny', 'niagara', 'denmark'}
DARK_BG_ERAS = {'ny', 'niagara', 'vietnam', 'asia'}
DARK_ENEMIES = {'coal', 'train', 'smog', 'slick'}

ERA_STYLE = {
    'ny': dict(rim=(244, 247, 243), bat=(244, 247, 243), bat_in=(12, 12, 12), hud=(244, 247, 243),
               bar_bg=(5, 5, 5), bar_fg=(244, 247, 243), trail=(244, 247, 243), font='consolab.ttf'),
    'niagara': dict(rim=(248, 244, 227), bat=(255, 210, 63), bat_in=(139, 92, 246), hud=(248, 244, 227),
                    bar_bg=(11, 40, 56), bar_fg=(255, 210, 63), trail=(180, 145, 255), font='consolab.ttf'),
    'denmark': dict(rim=(10, 18, 32), bat=(255, 255, 255), bat_in=(249, 115, 22), hud=(255, 255, 255),
                    bar_bg=(14, 38, 76), bar_fg=(125, 211, 252), trail=(224, 246, 255), font='consolab.ttf'),
    'europe': dict(rim=(14, 18, 28), bat=(255, 201, 60), bat_in=(63, 163, 77), hud=(255, 255, 255),
                   bar_bg=(20, 48, 86), bar_fg=(63, 163, 77), trail=(255, 242, 180), font='ariblk.ttf'),
    'vietnam': dict(rim=(250, 246, 232), bat=(245, 158, 11), bat_in=(16, 185, 129), hud=(254, 247, 228),
                    bar_bg=(17, 24, 39), bar_fg=(16, 185, 129), trail=(255, 222, 140), font='segoeuib.ttf'),
    'asia': dict(rim=(246, 240, 226), bat=(232, 160, 32), bat_in=(16, 185, 129), hud=(246, 240, 226),
                 bar_bg=(16, 18, 24), bar_fg=(16, 185, 129), trail=(245, 186, 100), font='georgiab.ttf'),
}

def load_sprites(era):
    got = base_sprites(era)
    if era == 'vietnam':
        for kind, names in [('clean', CLEAN), ('fossil', FOSS), ('trouble', TR)]:
            p = f'_look/art/vietnam-{kind}-2.png'
            if os.path.exists(p):
                im = Image.open(p).convert('RGBA'); w, h = im.size
                for i, n in enumerate(names):
                    c = im.crop((i % 4 * w // 4, i // 4 * h // 2, (i % 4 + 1) * w // 4, (i // 4 + 1) * h // 2))
                    bb = c.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()
                    if bb: got[n] = c.crop(bb)
    return got

def load_bg(era):
    im = Image.open(BG[era]).convert('RGBA').resize((W, H), Image.NEAREST if era in PIXEL_ERAS else Image.LANCZOS)
    if era == 'niagara':  # Fix B: darken and soften behind play area only
        soft = im.filter(ImageFilter.GaussianBlur(3.2))
        dark = Image.blend(soft, Image.new('RGBA', (W, H), (6, 22, 34, 255)), 0.44)
        mask = Image.new('L', (W, H), 0); md = ImageDraw.Draw(mask)
        for y in range(210, 1670):
            t = min((y - 210) / 140, (1670 - y) / 140, 1.0)
            md.line([(0, y), (W, y)], fill=int(255 * max(0.0, t)))
        im = Image.composite(dark, im, mask)
    return im

def outline_sprite(spr, width, color, pixel=False, shadow=False):
    if width <= 0: return spr
    pad = width + (8 if shadow else 2)
    base = Image.new('RGBA', (spr.width + pad * 2, spr.height + pad * 2), (0, 0, 0, 0))
    base.paste(spr, (pad, pad))
    a = base.getchannel('A').point(lambda v: 255 if v > 72 else 0)
    if pixel:
        dil = a.filter(ImageFilter.MaxFilter(width * 2 + 1))
    else:
        dil = Image.new('L', a.size, 0)
        for dx in range(-width, width + 1):
            for dy in range(-width, width + 1):
                if dx * dx + dy * dy <= width * width + 1:
                    dil.paste(255, (dx, dy), a)
        dil = dil.filter(ImageFilter.GaussianBlur(0.5)).point(lambda v: 255 if v > 96 else 0)
    out = Image.new('RGBA', base.size, (0, 0, 0, 0))
    if shadow:
        sh_a = dil.filter(ImageFilter.GaussianBlur(3.5)).point(lambda v: int(v * 0.65))
        sh = Image.new('RGBA', base.size, (6, 10, 16, 0)); sh.putalpha(sh_a)
        out.alpha_composite(sh, (0, 2))
    rim = Image.new('RGBA', base.size, color + (0,)); rim.putalpha(dil)
    out.alpha_composite(rim)
    out.alpha_composite(base)
    return out

def fit_sprite(spr, max_w, max_h, pixel=False):
    s = min(max_w / spr.width, max_h / spr.height)
    nw, nh = max(1, int(round(spr.width * s))), max(1, int(round(spr.height * s)))
    return spr.resize((nw, nh), Image.NEAREST if pixel else Image.LANCZOS)

def draw_brick(img, x, y, w, h, era, kind):
    # Brick hit box is 115x56 centered at (x, y). Oil, gas and coal differ by shape/pattern, not only colour.
    x0, y0 = int(x - w // 2), int(y - h // 2)
    ov = Image.new('RGBA', (w + 16, h + 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov); ox, oy = 8, 8
    if era == 'ny':
        bk, wh = (5, 5, 5, 255), (244, 247, 243, 255); n = 6
        poly = [(ox+n, oy), (ox+w-n, oy), (ox+w-n, oy+n), (ox+w, oy+n), (ox+w, oy+h-n), (ox+w-n, oy+h-n),
                (ox+w-n, oy+h), (ox+n, oy+h), (ox+n, oy+h-n), (ox, oy+h-n), (ox, oy+n), (ox+n, oy+n)]
        d.polygon(poly, fill=bk, outline=wh)
        for py in range(oy + 4, oy + h - 4, 4):
            for px in range(ox + 4, ox + w - 4, 4):
                if kind == 'coal':
                    if (px + py) % 16 == 0: d.rectangle([px, py, px+2, py+2], fill=wh)
                elif kind == 'gas':
                    if (py - oy) in (14, 18, 34, 38) or ((px + py) % 8 == 0 and 20 < py - oy < 34):
                        d.rectangle([px, py, px+2, py+2], fill=wh)
                else:
                    if ((px // 4 + py // 4) % 2 == 0 and py - oy < 22) or (py - oy > 36 and (px - ox) % 16 < 8):
                        d.rectangle([px, py, px+2, py+2], fill=wh)
        if kind == 'coal':
            d.line([(ox+16, oy+44), (ox+46, oy+24), (ox+72, oy+32), (ox+98, oy+10)], fill=wh, width=3)
            d.line([(ox+46, oy+24), (ox+38, oy+8)], fill=wh, width=3)
        elif kind == 'gas':
            d.rectangle([ox+46, oy+16, ox+68, oy+38], fill=bk, outline=wh, width=3)
        else:
            d.line([(ox+10, oy+28), (ox+w-10, oy+28)], fill=wh, width=3)
    elif era == 'niagara':
        cols = {'coal': ((34, 38, 52), (56, 62, 82), (224, 134, 42)),
                'gas': ((46, 56, 108), (88, 92, 168), (226, 220, 198)),
                'oil': ((92, 42, 54), (138, 62, 72), (24, 18, 28))}
        base, hi, acc = cols[kind]; bk = (8, 12, 18); st = 6
        poly = [(ox+st, oy), (ox+w-st, oy), (ox+w-st, oy+st), (ox+w, oy+st), (ox+w, oy+h-st),
                (ox+w-st, oy+h-st), (ox+w-st, oy+h), (ox+st, oy+h), (ox+st, oy+h-st), (ox, oy+h-st), (ox, oy+st), (ox+st, oy+st)]
        d.polygon(poly, fill=base, outline=bk)
        d.rectangle([ox+st, oy+4, ox+w-st, oy+10], fill=hi)
        if kind == 'coal':
            d.line([(ox+16, oy+44), (ox+46, oy+26), (ox+70, oy+34), (ox+98, oy+12)], fill=acc, width=4)
            d.line([(ox+46, oy+26), (ox+38, oy+10)], fill=bk, width=4)
        elif kind == 'gas':
            for gx in (ox+28, ox+w-28): d.line([(gx, oy+6), (gx, oy+h-6)], fill=bk, width=4)
            d.rectangle([ox+48, oy+20, ox+66, oy+36], fill=acc, outline=bk, width=3)
        else:
            d.line([(ox+8, oy+20), (ox+w-8, oy+20)], fill=bk, width=4)
            d.line([(ox+8, oy+38), (ox+w-8, oy+38)], fill=bk, width=4)
            for dx in (24, 58, 88): d.rectangle([ox+dx, oy+38, ox+dx+8, oy+50], fill=acc)
        d.line(poly + [poly[0]], fill=bk, width=4)
    elif era == 'denmark':
        cols = {'coal': ((34, 40, 50), (68, 76, 92), (236, 118, 36)),
                'gas': ((50, 82, 114), (96, 136, 174), (218, 232, 244)),
                'oil': ((126, 62, 42), (170, 92, 62), (24, 22, 28))}
        base, hi, acc = cols[kind]; bk = (14, 20, 32); ch = 12
        poly = [(ox+ch, oy), (ox+w-ch, oy), (ox+w, oy+ch), (ox+w, oy+h), (ox, oy+h), (ox, oy+ch)]
        d.polygon(poly, fill=base)
        d.polygon([(ox+ch, oy), (ox+w-ch, oy), (ox+w-4, oy+10), (ox+4, oy+10)], fill=hi)
        d.rectangle([ox+2, oy+h-9, ox+w-2, oy+h-2], fill=(max(0, base[0]-22), max(0, base[1]-22), max(0, base[2]-22)))
        if kind == 'coal':
            d.line([(ox+18, oy+44), (ox+50, oy+26), (ox+76, oy+34), (ox+98, oy+14)], fill=acc, width=3)
            d.line([(ox+50, oy+26), (ox+40, oy+10)], fill=bk, width=3)
        elif kind == 'gas':
            d.rectangle([ox+24, oy+4, ox+32, oy+h-4], fill=hi, outline=bk, width=2)
            d.rectangle([ox+w-32, oy+4, ox+w-24, oy+h-4], fill=hi, outline=bk, width=2)
            d.ellipse([ox+49, oy+19, ox+65, oy+35], fill=acc, outline=bk, width=2)
        else:
            d.line([(ox+4, oy+22), (ox+w-4, oy+22)], fill=bk, width=3)
            d.line([(ox+4, oy+36), (ox+w-4, oy+36)], fill=bk, width=3)
            d.ellipse([ox+48, oy+24, ox+66, oy+42], fill=acc)
        d.line(poly + [poly[0]], fill=bk, width=3)
    elif era == 'europe':
        cols = {'coal': ((52, 58, 68), (82, 88, 100), (218, 108, 42)),
                'gas': ((72, 108, 124), (110, 148, 166), (224, 238, 244)),
                'oil': ((158, 68, 52), (196, 98, 76), (34, 26, 30))}
        base, hi, acc = cols[kind]; ink = (18, 22, 30)
        d.rounded_rectangle([ox, oy, ox+w, oy+h], radius=24, fill=base, outline=ink, width=5)
        d.rounded_rectangle([ox+8, oy+6, ox+w-8, oy+18], radius=8, fill=hi)
        if kind == 'coal':
            d.line([(ox+22, oy+42), (ox+52, oy+26), (ox+78, oy+34), (ox+94, oy+16)], fill=ink, width=5)
            d.line([(ox+22, oy+42), (ox+52, oy+26), (ox+78, oy+34), (ox+94, oy+16)], fill=acc, width=2)
        elif kind == 'gas':
            for gx in (ox+32, ox+w-32): d.line([(gx, oy+4), (gx, oy+h-4)], fill=ink, width=5)
            d.ellipse([ox+49, oy+20, ox+65, oy+36], fill=acc, outline=ink, width=3)
        else:
            d.line([(ox+14, oy+28), (ox+w-14, oy+28)], fill=ink, width=5)
            d.polygon([(ox+57, oy+18), (ox+66, oy+36), (ox+48, oy+36)], fill=acc, outline=ink)
    elif era == 'vietnam':
        cols = {'coal': ((34, 38, 48), (64, 70, 86), (242, 142, 38)),
                'gas': ((52, 74, 106), (86, 118, 156), (210, 232, 246)),
                'oil': ((126, 36, 40), (168, 58, 58), (22, 18, 26))}
        base, hi, acc = cols[kind]; ink = (15, 18, 28); pt = 14
        poly = [(ox+pt, oy), (ox+w-pt, oy), (ox+w, oy+h//2), (ox+w-pt, oy+h), (ox+pt, oy+h), (ox, oy+h//2)]
        d.polygon(poly, fill=base, outline=ink)
        d.polygon([(ox+pt+4, oy+4), (ox+w-pt-4, oy+4), (ox+w-16, oy+15), (ox+16, oy+15)], fill=hi)
        if kind == 'coal':
            d.line([(ox+22, oy+42), (ox+50, oy+26), (ox+74, oy+34), (ox+94, oy+14)], fill=acc, width=3)
            d.line([(ox+50, oy+26), (ox+42, oy+10)], fill=ink, width=3)
        elif kind == 'gas':
            for gx in (ox+38, ox+w-38): d.rectangle([gx-4, oy+14, gx+4, oy+h-14], fill=acc, outline=ink, width=2)
        else:
            d.line([(ox+22, oy+22), (ox+w-22, oy+22)], fill=ink, width=3)
            d.line([(ox+22, oy+36), (ox+w-22, oy+36)], fill=ink, width=3)
            d.polygon([(ox+34, oy+8), (ox+46, oy+8), (ox+32, oy+h-8), (ox+20, oy+h-8)], fill=(255, 220, 180, 90))
        d.line(poly + [poly[0]], fill=(235, 225, 200, 120), width=2)
    else:  # asia ink-wash rough torn-edge slab
        cols = {'coal': ((28, 30, 36), (54, 58, 66), (228, 88, 36)),
                'gas': ((58, 68, 76), (92, 104, 114), (218, 210, 192)),
                'oil': ((88, 42, 34), (124, 62, 48), (18, 14, 16))}
        base, hi, acc = cols[kind]; ink = (10, 12, 16)
        poly = [(ox+6, oy+3), (ox+w//2, oy), (ox+w-5, oy+4), (ox+w, oy+h//2-4), (ox+w-3, oy+h-2),
                (ox+w//2+6, oy+h), (ox+4, oy+h-3), (ox, oy+h//2+3)]
        d.polygon(poly, fill=base, outline=ink)
        d.line([(ox+10, oy+8), (ox+w-14, oy+7)], fill=hi, width=5)
        if kind == 'coal':
            d.line([(ox+18, oy+44), (ox+50, oy+26), (ox+74, oy+34), (ox+96, oy+14)], fill=acc, width=4)
            d.line([(ox+50, oy+26), (ox+40, oy+10)], fill=ink, width=4)
        elif kind == 'gas':
            for gx in (ox+34, ox+w-34): d.ellipse([gx-10, oy+18, gx+10, oy+38], outline=acc, width=3)
        else:
            d.line([(ox+10, oy+24), (ox+w-10, oy+26)], fill=ink, width=4)
            for dx in (26, 56, 84): d.line([(ox+dx, oy+26), (ox+dx+2, oy+46)], fill=acc, width=5)
        d.line(poly + [poly[0]], fill=(224, 212, 190, 150), width=2)
    img.alpha_composite(ov, (x0 - ox, y0 - oy))

def draw_twist(img, sc, era):
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    bx, by = sc['ball']['x'], sc['ball']['y']
    if era == 'niagara':
        pts = [(bx + int(math.sin(t * 0.22) * 110), by - t * 14) for t in range(1, 28)]
        for i in range(0, len(pts) - 1, 2):
            p0, p1 = pts[i], pts[i + 1]
            d.line([p0, p1], fill=(165, 130, 240, 175), width=6)
            d.rectangle([p1[0]-4, p1[1]-4, p1[0]+4, p1[1]+4], fill=(235, 200, 90, 165))
    elif era == 'denmark':
        for gy, amp in [(1050, 26), (1240, 32), (1410, 22)]:
            pts = [(x, gy + int(math.sin(x * 0.012) * amp)) for x in range(80, 1000, 36)]
            d.line(pts, fill=(175, 225, 250, 105), width=4)
        arc = [(bx - int(t * 14 + t * t * 0.6), by - t * 14) for t in range(1, 18)]
        for i in range(0, len(arc) - 1, 2):
            d.line([arc[i], arc[i + 1]], fill=(210, 240, 255, 165), width=5)
    elif era == 'europe':
        for px, py in ((112, 1150), (968, 1150)):
            d.ellipse([px-46, py-74, px+46, py+74], fill=(42, 116, 198, 95), outline=(18, 26, 40, 200), width=6)
            d.ellipse([px-30, py-52, px+30, py+52], fill=(116, 202, 248, 105), outline=(232, 246, 255, 165), width=4)
        for i in range(160, 920, 44):
            y = 1150 - int(math.sin((i - 160) / 760 * math.pi) * 60)
            d.line([(i, y), (i + 20, y)], fill=(230, 244, 255, 115), width=4)
    elif era == 'vietnam':
        for ex in (340, 620, 860):
            d.line([(bx, by), (ex, 740)], fill=(245, 196, 86, 85), width=14)
            d.line([(bx, by), (ex, 740)], fill=(255, 236, 170, 140), width=5)
    elif era == 'asia':
        d.ellipse([360, 175, 720, 355], fill=(215, 68, 28, 38))
        for ang in (-0.45, -0.15, 0.2, 0.5):
            d.line([(540, 235), (540 + int(math.sin(ang) * 280), 520)], fill=(228, 110, 34, 48), width=12)
    img.alpha_composite(ov)

def draw_bat(img, cx, era):
    st = ERA_STYLE[era]; w, h = 230, 36; cy = 1590
    ov = Image.new('RGBA', (w + 40, h + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    ox, oy = 20, 20; rim = st['rim']; fill = st['bat']; inn = st['bat_in']; rw = 6
    if era != 'ny' and era in DARK_BG_ERAS:
        d.rounded_rectangle([ox-rw-4, oy-rw-2, ox+w+rw+4, oy+h+rw+6], radius=14, fill=(4, 8, 14, 155))
    if era in PIXEL_ERAS:
        d.rectangle([ox-rw, oy-rw, ox+w+rw, oy+h+rw], fill=rim)
        d.rectangle([ox, oy, ox+w, oy+h], fill=fill)
        d.rectangle([ox+12, oy+10, ox+w-12, oy+h-10], fill=inn)
        d.rectangle([ox+4, oy+4, ox+w-4, oy+9], fill=(255, 255, 255) if era != 'ny' else rim)
    else:
        r = 18 if era == 'europe' else 10
        d.rounded_rectangle([ox-rw, oy-rw, ox+w+rw, oy+h+rw], radius=r+4, fill=rim)
        d.rounded_rectangle([ox, oy, ox+w, oy+h], radius=r, fill=fill)
        d.rounded_rectangle([ox+14, oy+10, ox+w-14, oy+h-10], radius=max(4, r-6), fill=inn)
        d.rounded_rectangle([ox+14, oy+4, ox+w-14, oy+11], radius=4, fill=(255, 255, 255, 210))
    img.alpha_composite(ov, (int(cx - w // 2 - ox), int(cy - h // 2 - oy)))

def draw_balls(img, sc, era):
    st = ERA_STYLE[era]; ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    for i, (tx, ty) in enumerate(sc['ball']['trail']):
        r = 8 + i * 4
        if era == 'ny':  # Pure 1-bit stippled trail
            step = 6 - i
            for py in range(ty - r, ty + r + 1, step):
                for px in range(tx - r, tx + r + 1, step):
                    if (px - tx) ** 2 + (py - ty) ** 2 <= r * r:
                        d.rectangle([px, py, px + 2, py + 2], fill=(244, 247, 243, 255))
        else:
            d.ellipse([tx-r, ty-r, tx+r, ty+r], fill=st['trail'] + (85 + i * 50,))
    all_balls = [(sc['ball']['x'], sc['ball']['y'])] + [tuple(b) for b in sc.get('extraBalls', [])]
    rim = st['rim']; r = 20; rw = 4
    for bx, by in all_balls:
        if era != 'ny' and era in DARK_BG_ERAS:
            d.ellipse([bx-r-rw-4, by-r-rw-4, bx+r+rw+4, by+r+rw+4], fill=(4, 8, 14, 150))
        elif era not in DARK_BG_ERAS:
            d.ellipse([bx-r-rw-2, by-r-rw-2, bx+r+rw+2, by+r+rw+2], fill=(255, 255, 255, 110))
        d.ellipse([bx-r-rw, by-r-rw, bx+r+rw, by+r+rw], fill=rim + (255,))
        d.ellipse([bx-r, by-r, bx+r, by+r], fill=(255, 255, 255, 255))
    img.alpha_composite(ov)

def draw_hud(img, sc, era):
    st = ERA_STYLE[era]; d = ImageDraw.Draw(img)
    font_path = os.path.join('C:/Windows/Fonts', st['font'])
    f_score = ImageFont.truetype(font_path, 48 if era not in PIXEL_ERAS else 44)
    f_pct = ImageFont.truetype(font_path, 34)
    score_txt = f"{sc['score']:,}"
    out_c = (8, 10, 16) if st['hud'][0] > 180 else (244, 247, 243)
    for dx, dy in [(-3,0),(3,0),(0,-3),(0,3),(-2,-2),(2,2),(-2,2),(2,-2)]:
        d.text((32 + dx, 64 + dy), score_txt, font=f_score, fill=out_c, anchor='ls')
    d.text((32, 64), score_txt, font=f_score, fill=st['hud'], anchor='ls')
    bx0, by0, bx1, by1 = 290, 36, 790, 60
    d.rectangle([bx0-4, by0-4, bx1+4, by1+4], fill=out_c)
    d.rectangle([bx0-2, by0-2, bx1+2, by1+2], fill=st['hud'])
    d.rectangle([bx0, by0, bx1, by1], fill=st['bar_bg'])
    fw = int((bx1 - bx0) * sc['cleanShare'] / 100.0)
    if fw > 0: d.rectangle([bx0, by0, bx0 + fw, by1], fill=st['bar_fg'])
    pct_txt = f"{sc['cleanShare']}%"
    for dx, dy in [(-3,0),(3,0),(0,-3),(0,3),(-2,-2),(2,2),(-2,2),(2,-2)]:
        d.text((bx1 + 14 + dx, 62 + dy), pct_txt, font=f_pct, fill=out_c, anchor='ls')
    d.text((bx1 + 14, 62), pct_txt, font=f_pct, fill=st['hud'], anchor='ls')
    r = 15; gap = 42
    for i in range(sc['lives']):
        cx = 1048 - r - (sc['lives'] - 1 - i) * gap; cy = 48
        d.ellipse([cx-r-3, cy-r-3, cx+r+3, cy+r+3], fill=out_c)
        d.ellipse([cx-r, cy-r, cx+r, cy+r], fill=st['bat'])
        d.ellipse([cx-r+5, cy-r+5, cx+r-5, cy+r-5], fill=(255, 255, 255))

def render_scene(sc, era, draw_overlay=True):
    img = load_bg(era)
    sp = load_sprites(era); pixel = era in PIXEL_ERAS; rim = ERA_STYLE[era]['rim']
    draw_twist(img, sc, era)
    for row in sc['rows']:
        for col in range(8):
            if col in row['missing']: continue
            draw_brick(img, 31 + 57.5 + col * 129, row['y'], 115, 56, era, row['type'])
    for en in sc['enemies']:
        s = fit_sprite(sp[en['id']], en['w'], 155, pixel=pixel)
        if en['id'] in DARK_ENEMIES:
            ol_col = (244, 247, 243) if era != 'niagara' else (248, 244, 227)
            en_w = 4 if era == 'denmark' else (3 if era in DARK_BG_ERAS else 2)
            s = outline_sprite(s, en_w, ol_col, pixel=pixel)
        img.alpha_composite(s, (int(en['x'] - s.width // 2), int(en['y'] - s.height // 2)))
    for dr in sc['drops']:
        s = fit_sprite(sp[DROP_MAP[dr['id']]], 110, 110, pixel=pixel)
        rw = 4 if era in ('ny', 'denmark') else (5 if era == 'asia' else 6)
        s = outline_sprite(s, rw, rim, pixel=pixel, shadow=(era in ('niagara', 'vietnam', 'asia')))
        img.alpha_composite(s, (int(dr['x'] - s.width // 2), int(dr['y'] - s.height // 2)))
    if draw_overlay:
        draw_bat(img, sc['bat']['x'], era)
        draw_balls(img, sc, era)
    draw_hud(img, sc, era)
    return img

def render_tear(sc):
    ny = render_scene(sc, 'ny', draw_overlay=False)
    ni = render_scene(sc, 'niagara', draw_overlay=False)
    jag = [(710, 0), (665, 145), (725, 275), (620, 430), (685, 570), (575, 745), (645, 885),
           (515, 1060), (585, 1190), (455, 1365), (510, 1500), (375, 1680), (425, 1800), (285, 1920)]
    mask = Image.new('L', (W, H), 0); md = ImageDraw.Draw(mask)
    md.polygon(jag + [(W, H), (W, 0)], fill=255)
    comp = Image.composite(ni, ny, mask)
    d = ImageDraw.Draw(comp)
    d.line(jag, fill=(139, 92, 246, 255), width=18)
    d.line(jag, fill=(255, 255, 255, 255), width=8)
    draw_bat(comp, sc['bat']['x'], 'niagara')
    draw_balls(comp, sc, 'niagara')
    return comp

def build_sheet(paths):
    tw, th = 270, 480; sw, sh = 120, 213; gap = 16; pad = 20
    cw = pad * 2 + 7 * tw + 6 * gap; ch = pad * 3 + th + sh
    sheet = Image.new('RGB', (cw, ch), (18, 20, 26))
    for i, p in enumerate(paths):
        im = Image.open(p).convert('RGB')
        x = pad + i * (tw + gap)
        sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, pad))
        sheet.paste(im.resize((sw, sh), Image.LANCZOS), (x + (tw - sw) // 2, pad * 2 + th))
    sheet.save(os.path.join(OUT, '0-all-seven.png'))

def build_120_check(paths):
    os.makedirs('_look/mock/_check120', exist_ok=True)
    for p in paths:
        im = Image.open(p).convert('RGB')
        im.resize((120, 213), Image.LANCZOS).resize((480, 852), Image.NEAREST).save(
            os.path.join('_look/mock/_check120', os.path.basename(p)))

def main():
    os.makedirs(OUT, exist_ok=True)
    scenes = json.load(open('_look/scenes.json', encoding='utf-8'))
    paths = []
    for sc in scenes:
        k = sc['key']
        im = render_tear(sc) if k == 'tear' else render_scene(sc, k)
        out_p = os.path.join(OUT, FILES[k])
        im.convert('RGB').save(out_p)
        paths.append(out_p)
    build_sheet(paths)
    build_120_check(paths)
    print(f'Rendered {len(paths)} mock-ups + 0-all-seven.png')

if __name__ == '__main__':
    main()
