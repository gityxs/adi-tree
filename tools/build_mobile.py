# -*- coding: utf-8 -*-
"""生成单文件版 index-mobile.html：把 index.html 里的 CSS / JS 全部内联，零子资源。

做法（通用，不依赖标记维护）：
  1. 读 index.html
  2. <link rel="stylesheet" href="X">  ->  <style>X 内容</style>
  3. <script src="X"></script>        ->  <script>X 内容</script>
     （mod.js 里的 modFiles 同时改成 []，因为层代码已按原顺序内联，不能再按 URL 去取）
  4. 结构：全读 -> 全算 -> assert 校验 -> 一次性写入

用法：
  python tools/build_mobile.py           生成 / 覆盖 index-mobile.html
  python tools/build_mobile.py --check   只校验「已入库的单文件版」与当前源码是否同步（不改文件，不同步则 exit 1）
                                          gates.ps1 默认跑这个，避免「改了源码忘了重建」还能过门
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "index.html")
OUT = os.path.join(ROOT, "index-mobile.html")
CHECK_ONLY = "--check" in sys.argv[1:]


def read_text(path):
    with io.open(path, "r", encoding="utf-8", newline="") as f:
        return f.read()


html = read_text(SRC)
inlined = []


def read_asset(rel):
    p = os.path.join(ROOT, rel.replace("/", os.sep))
    assert os.path.exists(p), "找不到资源：" + rel
    return read_text(p)


def css_repl(m):
    href = m.group(1)
    css = read_asset(href)
    assert "</style" not in css.lower(), href + " 含 </style，无法内联"
    inlined.append(("css", href))
    return "<style>\n/* ==== %s ==== */\n%s\n</style>" % (href, css)


html = re.sub(
    r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>', css_repl, html
)


def js_repl(m):
    src = m.group(1)
    code = read_asset(src)
    assert "</script" not in code.lower(), src + " 含 </script，无法内联"
    extra = ""
    if src.endswith("js/mod.js"):
        # modFiles 里的层文件（core/ui-text/row1-3/tree）在 index.html 里没有被 <script src> 引用，
        # 是多文件版由 loader 运行时按 URL 加载的。单文件版必须把它们按同样顺序内联在 mod.js 之后，
        # 并把 modFiles 置空（否则 loader 会去请求不存在的文件 / 拿不到 layoutInfo）。
        mf = re.search(r"modFiles:\s*\[([^\]]*)\]", code, re.S)
        assert mf, "mod.js 里找不到 modFiles"
        entries = re.findall(r'"([^"]+)"', mf.group(1))
        assert entries, "modFiles 为空"
        blocks = []
        for rel in entries:
            rel_path = "js/" + rel
            sub = read_asset(rel_path)
            assert "</script" not in sub.lower(), rel_path + " 含 </script，无法内联"
            inlined.append(("js(层)", rel_path))
            blocks.append("<script>\n/* ==== %s ==== */\n%s\n</script>" % (rel_path, sub))
        extra = "\n" + "\n".join(blocks)
        code, n = re.subn(
            r"modFiles:\s*\[[^\]]*\]",
            "modFiles: [],  // 单文件版：层代码已按同样顺序内联在下方",
            code,
            flags=re.S,
        )
        assert n == 1, "mod.js 的 modFiles 替换次数 = %d（应为 1）" % n
    inlined.append(("js", src))
    return "<script>\n/* ==== %s ==== */\n%s\n</script>%s" % (src, code, extra)


html = re.sub(r'<script src="([^"]+)"></script>', js_repl, html)

# ---- 校验 ----
assert "<link" not in html.lower(), "仍有 <link> 残留（应全部内联）"
assert not re.search(r'<script src=', html), "仍有外链 <script src=> 残留"
assert not re.search(r'<script[^>]*src="https?://', html), "仍有外链 <script src=http…>"
assert not re.search(r'<link[^>]*href="https?://', html), "仍有外链 <link href=http…>"
assert "modFiles: []" in html, "单文件版 modFiles 未置空"

version = re.search(r'num:\s*"([\d.]+)"', read_text(os.path.join(ROOT, "js", "mod.js")))
assert version, "读不到 js/mod.js 的 VERSION.num"
ver = version.group(1)
assert ver in html, "单文件版里找不到版本号 " + ver
assert len(inlined) >= 9, "内联资源过少（%d 个）" % len(inlined)

# --check：只比对，不写文件（供 gates.ps1 当门用）
if CHECK_ONLY:
    old = read_text(OUT) if os.path.exists(OUT) else ""
    if old == html:
        print("index-mobile.html 与源码同步（v%s，%d 字符）" % (ver, len(html)))
        sys.exit(0)
    print("index-mobile.html 与源码不同步：请运行 python tools/build_mobile.py 重新生成并提交")
    print("  已入库 %d 字符 / 当前源码应生成 %d 字符" % (len(old), len(html)))
    sys.exit(1)

with io.open(OUT, "w", encoding="utf-8", newline="") as f:
    f.write(html)

print("已生成 index-mobile.html：v%s，内联 %d 个资源（%d CSS + %d JS），%d 字符" % (
    ver,
    len(inlined),
    sum(1 for k, _ in inlined if k == "css"),
    sum(1 for k, _ in inlined if k == "js"),
    len(html),
))
for kind, name in inlined:
    print("  " + kind + "  " + name)
sys.exit(0)
