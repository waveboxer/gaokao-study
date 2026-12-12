#!/usr/bin/env python3
"""生成手机扫码下载二维码（直链 + 仓库页 + 合并说明图）。

用法: python tools/make-qr.py
"""
import json
from pathlib import Path
from urllib.parse import quote

import qrcode
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
VERSION = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
OUT = ROOT / "exports"
OUT.mkdir(exist_ok=True)

REPO = "waveboxer/gaokao-study"
ZIP_NAME = f"高中理科自学助手-安装包-v{VERSION}.zip"
RAW_URL = f"https://raw.githubusercontent.com/{REPO}/main/{quote(ZIP_NAME)}"
REPO_URL = f"https://github.com/{REPO}"


def make_qr(url, filename):
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=3,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white").convert("RGB")
    path = OUT / filename
    img.save(path)
    print(f"{path.name}: {img.size[0]}x{img.size[1]}  -> {url}")
    return img


def font(size):
    for p in (r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\msyhbd.ttc", r"C:\Windows\Fonts\simhei.ttf"):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


left = make_qr(RAW_URL, "二维码-直接下载安装包.png")
right = make_qr(REPO_URL, "二维码-仓库主页.png")

# 合并说明图：一张图发给同学，两个二维码都带上
W, H = 1160, 860
canvas = Image.new("RGB", (W, H), "white")
d = ImageDraw.Draw(canvas)
f_title = font(46)
f_sub = font(26)
f_note = font(22)

d.text((W // 2, 48), f"高中理科自学助手 v{VERSION} · 手机下载", font=f_title, fill=(20, 20, 20), anchor="ma")
d.text((W // 2, 116), "扫码后保存到手机，再用手机浏览器/微信打开安装", font=f_sub, fill=(90, 90, 90), anchor="ma")

size = 420
left = left.resize((size, size), Image.Resampling.LANCZOS)
right = right.resize((size, size), Image.Resampling.LANCZOS)
lx, rx, y = 70, W - 70 - size, 190
canvas.paste(left, (lx, y))
canvas.paste(right, (rx, y))

d.text((lx + size // 2, y + size + 22), "扫码直接下载安装包 ZIP", font=f_sub, fill=(20, 20, 20), anchor="ma")
d.text((rx + size // 2, y + size + 22), "备用：打开仓库页面下载", font=f_sub, fill=(20, 20, 20), anchor="ma")
d.text((W // 2, y + size + 78), "若直链下载失败（网络原因），请扫右侧二维码进入仓库页面下载", font=f_note, fill=(150, 60, 60), anchor="ma")
d.text((W // 2, H - 48), "包含：APK 安装包 + 学生版题库 PDF + 答案解析版 PDF", font=f_note, fill=(110, 110, 110), anchor="ma")

merged = OUT / "手机下载二维码.png"
canvas.save(merged)
print(f"{merged.name}: {W}x{H}")
