import glob, os, sys

try:
    import pypdf
except ImportError:
    print("pypdf belum terpasang. Jalankan: pip install pypdf")
    sys.exit(1)

base = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sources")
for f in sorted(glob.glob(os.path.join(base, "*.pdf"))):
    r = pypdf.PdfReader(f)
    t = r.pages[0].extract_text() or ""
    print("==", os.path.basename(f), "| halaman:", len(r.pages), "| karakter hal.1:", len(t))
    print("  ", " ".join(t.split())[:300])
