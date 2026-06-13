"""
Capture Shate2na screenshots (light + dark) and a mobile dark-mode demo video.
Run from repo root with the backend venv's python (Playwright installed there):
    backend/.venv/Scripts/python.exe capture.py
Requires backend (:8000) and frontend dev server (:5173) running.
"""
import os, sys, time, pathlib
from playwright.sync_api import sync_playwright

BASE = "http://localhost:5173"
ROOT = pathlib.Path(__file__).parent
SHOTS = ROOT / "docs" / "screenshots"
VIDDIR = ROOT / "docs" / "_video_raw"
SHOTS.mkdir(parents=True, exist_ok=True)
VIDDIR.mkdir(parents=True, exist_ok=True)

VW, VH = 390, 844  # iPhone-ish portrait

def set_theme_lang(ctx, theme, lang):
    ctx.add_init_script(f"""
      try {{
        localStorage.setItem('shate2na-theme', '{theme}');
        localStorage.setItem('shate2na-lang', '{lang}');
      }} catch (e) {{}}
    """)

def wait_settled(page, ms=900):
    try:
        page.wait_for_load_state("networkidle", timeout=8000)
    except Exception:
        pass
    page.wait_for_timeout(ms)

def first_beach_href(page):
    return page.eval_on_selector_all(
        "a[href^='/beaches/']",
        "els => { for (const e of els){ const h=e.getAttribute('href'); if(/^\\/beaches\\/[0-9a-f-]+$/.test(h)) return h; } return null; }",
    )

# ---------------- screenshots ----------------
def screenshots(browser, theme):
    ctx = browser.new_context(viewport={"width": VW, "height": VH},
                              device_scale_factor=2, is_mobile=True, has_touch=True)
    set_theme_lang(ctx, theme, "en")
    page = ctx.new_page()
    suffix = theme

    # Home
    page.goto(BASE + "/", wait_until="domcontentloaded"); wait_settled(page, 1200)
    page.screenshot(path=str(SHOTS / f"home-{suffix}.png"))

    # Beach list
    page.goto(BASE + "/beaches", wait_until="domcontentloaded"); wait_settled(page, 1200)
    page.screenshot(path=str(SHOTS / f"list-{suffix}.png"))

    # Beach detail (first beach)
    href = first_beach_href(page)
    if href:
        page.goto(BASE + href, wait_until="domcontentloaded"); wait_settled(page, 1300)
        page.screenshot(path=str(SHOTS / f"detail-{suffix}.png"))
        # Submit review form
        page.goto(BASE + href + "/review", wait_until="domcontentloaded"); wait_settled(page, 1100)
        page.screenshot(path=str(SHOTS / f"review-{suffix}.png"))

    # Map
    page.goto(BASE + "/map", wait_until="domcontentloaded"); wait_settled(page, 2200)
    page.screenshot(path=str(SHOTS / f"map-{suffix}.png"))

    # Arabic / RTL home (only once, dark)
    if theme == "dark":
        ctx2 = browser.new_context(viewport={"width": VW, "height": VH},
                                   device_scale_factor=2, is_mobile=True, has_touch=True)
        set_theme_lang(ctx2, "dark", "ar")
        p2 = ctx2.new_page()
        p2.goto(BASE + "/beaches", wait_until="domcontentloaded"); wait_settled(p2, 1200)
        p2.screenshot(path=str(SHOTS / "list-ar-dark.png"))
        ctx2.close()

    ctx.close()
    print(f"  screenshots ({theme}) done")

# ---------------- demo video (dark, mobile) ----------------
def demo_video(browser):
    ctx = browser.new_context(
        viewport={"width": VW, "height": VH}, device_scale_factor=1,
        is_mobile=True, has_touch=True,
        record_video_dir=str(VIDDIR), record_video_size={"width": VW, "height": VH},
    )
    set_theme_lang(ctx, "dark", "en")
    page = ctx.new_page()

    def hold(ms): page.wait_for_timeout(ms)

    # 1. Home
    page.goto(BASE + "/", wait_until="domcontentloaded"); wait_settled(page, 1400); hold(1600)

    # 2. Explore beaches
    try:
        page.click("a[href='/beaches']", timeout=5000)
    except Exception:
        page.goto(BASE + "/beaches", wait_until="domcontentloaded")
    wait_settled(page, 1200); hold(900)
    # gentle scroll through the list
    for _ in range(3):
        page.mouse.wheel(0, 320); hold(650)
    page.mouse.wheel(0, -640); hold(600)

    # 3. Open filter drawer (best-effort), tweak, apply
    try:
        # filter button: a header button that is not a toggle (no ع/EN text, not theme aria)
        fbtn = page.evaluate_handle("""() => {
          const btns = [...document.querySelectorAll('header button, .sticky button, button')];
          for (const b of btns) {
            const t = (b.textContent||'').trim();
            const al = (b.getAttribute('aria-label')||'').toLowerCase();
            if (t==='' && b.querySelector('svg') && !al.includes('theme') && !al.includes('مظهر') && !al.includes('lang')) return b;
          }
          return null;
        }""")
        el = fbtn.as_element()
        if el:
            el.click(); hold(1500)
            # pick a region chip if present, then apply
            try:
                page.get_by_text("South Lebanon", exact=False).first.click(timeout=1500); hold(800)
            except Exception:
                pass
            for label in ["Apply", "تطبيق"]:
                try:
                    page.get_by_role("button", name=label).first.click(timeout=1200); break
                except Exception:
                    continue
            hold(1200)
    except Exception as e:
        print("  (filter step skipped:", e, ")")

    # 4. Beach detail
    href = first_beach_href(page)
    if not href:
        page.goto(BASE + "/beaches", wait_until="domcontentloaded"); wait_settled(page, 1000)
        href = first_beach_href(page)
    if href:
        try:
            page.click(f"a[href='{href}']", timeout=4000)
        except Exception:
            page.goto(BASE + href, wait_until="domcontentloaded")
        wait_settled(page, 1300); hold(1200)
        for _ in range(4):
            page.mouse.wheel(0, 300); hold(700)
        hold(800)

        # 5. Write a review
        try:
            page.click("a[href$='/review']", timeout=4000)
        except Exception:
            page.goto(BASE + href + "/review", wait_until="domcontentloaded")
        wait_settled(page, 1100); hold(900)

        # fill name (React-aware)
        page.evaluate("""() => {
          const set=(el,v)=>{const d=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value');d.set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};
          const n=document.querySelector('#display_name'); if(n) set(n,'Rami from Beirut');
          const c=document.querySelector('#comment'); if(c) set(c,'Crystal-clear water and a gorgeous sunset!');
        }"""); hold(900)
        # tap 5th star, then a crowd button — visibly
        try:
            page.get_by_role("radio", name="5").first.click(timeout=1500); hold(700)
        except Exception:
            page.evaluate("() => { const b=[...document.querySelectorAll('button')]; if(b[4]) b[4].click(); }"); hold(600)
        # crowd: click 'Quiet'
        for label in ["Quiet", "هادي"]:
            try:
                page.get_by_role("button", name=label, exact=True).first.click(timeout=1200); break
            except Exception:
                continue
        hold(1100)
        # submit reliably (scroll to center, then requestSubmit so navbar can't intercept)
        page.evaluate("""() => {
          const f=document.querySelector('form'); if(!f) return;
          const btn=f.querySelector('button[type=submit]'); if(btn) btn.scrollIntoView({block:'center'});
        }"""); hold(500)
        page.evaluate("() => { const f=document.querySelector('form'); if(f) f.requestSubmit(); }")
        wait_settled(page, 1000); hold(2600)  # success screen + confetti

    # 6. Map with clustering + pin tap
    page.goto(BASE + "/map", wait_until="domcontentloaded"); wait_settled(page, 2400); hold(1400)
    try:
        page.click(".leaflet-marker-icon", timeout=3000); hold(2200)  # pin → bottom sheet
    except Exception:
        pass

    # 7. Show bilingual: toggle to Arabic (RTL) on the list
    page.goto(BASE + "/beaches", wait_until="domcontentloaded"); wait_settled(page, 1000); hold(600)
    for label in ["ع"]:
        try:
            page.get_by_role("button", name=label, exact=True).first.click(timeout=1500); break
        except Exception:
            continue
    wait_settled(page, 900); hold(2200)

    page.close()
    vid_path = page.video.path()
    ctx.close()  # finalizes the video file
    print("  demo video raw:", vid_path)
    return vid_path

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        print("capturing dark screenshots...");  screenshots(browser, "dark")
        print("capturing light screenshots..."); screenshots(browser, "light")
        print("recording demo video...");        raw = demo_video(browser)
        browser.close()
    # write the raw video path for the ffmpeg step
    (ROOT / "docs" / "_video_raw_path.txt").write_text(raw, encoding="utf-8")
    print("DONE")

if __name__ == "__main__":
    main()
