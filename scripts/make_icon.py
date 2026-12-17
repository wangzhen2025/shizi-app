import zlib, struct, os, math

def png_write(path, w, h, rgba):
    raw = b''
    for y in range(h):
        raw += b'\x00' + bytes(rgba[y*w*4:(y+1)*w*4])
    def chunk(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    data = sig + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(data)

def make_icon(size, path):
    """画一个圆角方块 + 汉字「字」的简化字形"""
    px = bytearray(size*size*4)
    bg = (0xD9, 0x53, 0x4F)      # 红色背景
    fg = (0xFF, 0xFF, 0xFF)      # 白色笔画

    r = size * 0.22              # 圆角半径
    cx = cy = size / 2.0

    def in_round_rect(x, y):
        # 圆角矩形判定
        rx = min(x, size - 1 - x)
        ry = min(y, size - 1 - y)
        if rx >= r or ry >= r:
            return 0 <= x < size and 0 <= y < size
        dx = r - rx
        dy = r - ry
        return dx*dx + dy*dy <= r*r

    # 笔画参数（相对尺寸）
    def stroke_mask(x, y):
        # 上点「丶」
        if (x - size*0.50)**2 / (size*0.055)**2 + (y - size*0.235)**2 / (size*0.055)**2 <= 1:
            return True
        # 宝盖头的横
        if size*0.235 <= y <= size*0.285 and size*0.245 <= x <= size*0.755:
            return True
        # 宝盖头左边点
        if size*0.235 <= x <= size*0.300 and size*0.285 <= y <= size*0.375:
            return True
        # 宝盖头右边钩
        if size*0.700 <= x <= size*0.765 and size*0.285 <= y <= size*0.390:
            return True
        # 「子」的横折
        if size*0.300 <= y <= size*0.345 and size*0.300 <= x <= size*0.700:
            return True
        # 「子」的竖钩
        if size*0.475 <= x <= size*0.535 and size*0.345 <= y <= size*0.760:
            return True
        # 「子」底部横
        if size*0.700 <= y <= size*0.750 and size*0.330 <= x <= size*0.560:
            return True
        # 「子」的提
        if size*0.600 <= y <= size*0.660 and size*0.560 <= x <= size*0.700:
            return True
        return False

    for y in range(size):
        for x in range(size):
            i = (y*size + x) * 4
            if in_round_rect(x, y):
                if stroke_mask(x, y):
                    c = fg
                else:
                    c = bg
                px[i:i+4] = bytes([c[0], c[1], c[2], 255])
            else:
                px[i:i+4] = bytes([0, 0, 0, 0])
    png_write(path, size, size, px)
    print(f'  生成 {path}  {size}x{size}')

if __name__ == '__main__':
    # 相对于本脚本：../android/res
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'android', 'res')
    base = os.path.normpath(base)
    sizes = {
        'mipmap-mdpi': 48,
        'mipmap-hdpi': 72,
        'mipmap-xhdpi': 96,
        'mipmap-xxhdpi': 144,
        'mipmap-xxxhdpi': 192,
    }
    for folder, sz in sizes.items():
        d = os.path.join(base, folder)
        os.makedirs(d, exist_ok=True)
        make_icon(sz, os.path.join(d, 'ic_launcher.png'))
    print('图标全部完成')
