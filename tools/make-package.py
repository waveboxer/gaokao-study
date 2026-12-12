#!/usr/bin/env python3
"""把 APK + 两份题库 PDF + 使用说明打成一个 ZIP 安装包。

用法: python tools/make-package.py
版本号自动读取 package.json，输出在项目根目录。
"""
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VERSION = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]

FILES = [
    ROOT / f"高中理科自学助手-v{VERSION}.apk",
    ROOT / "exports" / "高中理科刷题题库-学生版.pdf",
    ROOT / "exports" / "高中理科刷题题库-答案解析版.pdf",
    ROOT / "exports" / "安装与使用说明.txt",
]

missing = [str(p) for p in FILES if not p.exists()]
if missing:
    raise SystemExit("缺少文件: " + ", ".join(missing))

out = ROOT / f"高中理科自学助手-安装包-v{VERSION}.zip"
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in FILES:
        z.write(p, p.name)  # 全部放在压缩包根目录，解压即用

print(f"已生成: {out.name} ({out.stat().st_size / 1024 / 1024:.2f} MB)")
with zipfile.ZipFile(out) as z:
    for i in z.infolist():
        print(f"  - {i.filename}  {i.file_size / 1024:.0f} KB")
    bad = z.testzip()
    if bad:
        raise SystemExit(f"ZIP 校验失败: {bad}")
print("ZIP 完整性校验通过")
