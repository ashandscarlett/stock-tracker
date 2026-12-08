import os
from playwright.sync_api import sync_playwright

OUT = "/home/hatch/workspace/stock-tracker/screenshots"
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    # Desktop list
    pg = b.new_page(viewport={"width": 1280, "height": 800})
    pg.goto("http://localhost:3000/", wait_until="networkidle")
    pg.wait_for_timeout(4000)
    pg.screenshot(path=f"{OUT}/board-desktop.png")
    pg.close()
    # Charm 480x480 list
    pg = b.new_page(viewport={"width": 480, "height": 480})
    pg.goto("http://localhost:3000/", wait_until="networkidle")
    pg.wait_for_timeout(4000)
    pg.screenshot(path=f"{OUT}/board-charm.png")
    # Charm detail view: tap the first stock (AAPL)
    try:
        pg.click("button.stock >> nth=0", timeout=8000)
        pg.wait_for_timeout(1200)
        pg.screenshot(path=f"{OUT}/board-charm-detail.png")
    except Exception as e:
        print("detail shot skipped:", e)
    pg.close()
    b.close()
print("done:", sorted(os.listdir(OUT)))
