import sys, re, time
from playwright.sync_api import sync_playwright

BASE = "http://localhost:5173"
results = []
console_errors = []

def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS" if cond else "FAIL"), "-", name, ("| " + extra) if extra else "")

def remaining(page):
    t = page.locator("text=本轮剩余").inner_text()
    m = re.search(r"(\d+)", t)
    return int(m.group(1)) if m else -1

def card_center(page):
    b = page.locator(".touch-none").first.bounding_box()
    return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2

def flip(page):
    cx, cy = card_center(page)
    page.mouse.click(cx, cy)
    # 等翻面动画完成：背面评分图例出现
    page.get_by_text("拖动卡片评分").first.wait_for(state="visible", timeout=3000)
    page.wait_for_timeout(150)

def drag(page, dx, dy, steps=16):
    cx, cy = card_center(page)
    page.mouse.move(cx, cy)
    page.mouse.down()
    for i in range(1, steps + 1):
        page.mouse.move(cx + dx * i / steps, cy + dy * i / steps, steps=1)
        page.wait_for_timeout(8)
    page.mouse.up()
    page.wait_for_timeout(550)

def drag_and_wait(page, dx, dy):
    r0 = remaining(page)
    drag(page, dx, dy)
    # 轮询等待推进
    for _ in range(12):
        if remaining(page) == r0 - 1:
            break
        page.wait_for_timeout(120)
    return r0, remaining(page)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={"width": 414, "height": 896}, device_scale_factor=2)
    page = ctx.new_page()
    page.on("console", lambda m: console_errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: console_errors.append(f"pageerror: {e}"))

    # ---------- 主页 ----------
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(700)
    check("主页显示四个学科", page.get_by_text("英语语法").count() and page.get_by_text("PyTorch 语法").count())
    check("主页显示开始今日复习", page.get_by_text("开始今日复习").count() > 0)

    # ---------- 复习：翻面前不可评分 ----------
    page.get_by_text("开始今日复习").click()
    page.wait_for_timeout(700)
    before = remaining(page)
    drag(page, 150, 0)  # 未翻面就右拖（距离 >阈值110 但在视口内）
    after = remaining(page)
    check("翻面前拖动不评分（剩余不变）", before == after, f"{before}->{after}")
    check("翻面前仍显示翻面提示", page.get_by_text("点击翻面看答案").count() > 0)

    # ---------- 复习：四个方向各推进一张 ----------
    dirs = [("右滑记住了", 170, 0), ("上滑太简单", 0, -240), ("下滑有点难", 0, 240), ("左滑重来", -170, 0)]
    for label, dx, dy in dirs:
        flip(page)  # 翻面
        r0, r1 = drag_and_wait(page, dx, dy)
        check(f"复习-{label}推进一张", r1 == r0 - 1, f"{r0}->{r1}")

    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(400)

    # ---------- 刷题：答完一整组 + 错题写入 ----------
    page.goto(BASE + "/#/quiz", wait_until="networkidle")
    page.wait_for_timeout(600)

    def answer_current_wrong():
        if page.get_by_text("选择题").count():
            page.get_by_role("button", name=re.compile(r"^D")).first.click()
            page.wait_for_timeout(300)
            ok = page.get_by_text("解析").count() > 0
            page.get_by_role("button", name="下一题").click()
            return ok
        elif page.get_by_text("填空题").count():
            page.get_by_placeholder("输入你的答案…").fill("zzz")
            page.get_by_role("button", name="提交").click()
            page.wait_for_timeout(300)
            ok = page.get_by_text("解析").count() > 0
            page.get_by_role("button", name="下一题").click()
            return ok
        else:
            page.get_by_placeholder("写下你的回答…").fill("x")
            page.get_by_role("button", name="提交").click()
            page.wait_for_timeout(300)
            ok = page.get_by_text("参考答案").count() > 0
            page.get_by_role("button", name="我错了").click()
            return ok

    expl_shown = True
    for _ in range(9):
        if page.get_by_text("本组完成").count():
            break
        if not answer_current_wrong():
            expl_shown = False
        page.wait_for_timeout(250)
    check("每题作答后都显示解析/参考答案", expl_shown)
    page.wait_for_timeout(300)
    check("答完一组显示本组完成", page.get_by_text("本组完成").count() > 0)

    # ---------- 错题集：写入 + 角标 ----------
    page.goto(BASE + "/#/wrong", wait_until="networkidle")
    page.wait_for_timeout(500)
    rows = page.locator("div[role=button]").count()
    check("错题集写入了错题", rows > 0, f"{rows} 行")

    # 快速标记已掌握：点第一行的勾圈
    if rows > 0:
        page.locator("button[aria-label=标记已掌握]").first.click()
        page.wait_for_timeout(400)
        rows2 = page.locator("div[role=button]").count()
        check("快速标记已掌握后该行消失", rows2 == rows - 1, f"{rows}->{rows2}")

    # ---------- 持久化：刷新后错题仍在 ----------
    rows_before_reload = page.locator("div[role=button]").count()
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(800)
    rows_after_reload = page.locator("div[role=button]").count()
    check("刷新后错题持久化（IndexedDB）", rows_after_reload == rows_before_reload, f"{rows_before_reload}->{rows_after_reload}")

    # ---------- 批量删除 ----------
    if page.get_by_role("button", name=re.compile("批量管理")).count():
        page.get_by_role("button", name=re.compile("批量管理")).click()
        page.wait_for_timeout(300)
        page.get_by_role("button", name="全选").click()
        page.wait_for_timeout(200)
        page.get_by_role("button", name=re.compile("删除选中")).click()
        page.wait_for_timeout(500)
        check("批量删除后进入空状态", page.get_by_text("还没有错题").count() > 0)

    # ---------- 学科开关联动 ----------
    page.goto(BASE + "/#/stats", wait_until="networkidle")
    page.wait_for_timeout(600)
    # 关闭“英语语法”
    page.eval_on_selector(".overflow-y-auto", "el => el.scrollTo(0, 600)")
    page.wait_for_timeout(300)
    sw = page.get_by_role("switch").first
    sw.click()
    page.wait_for_timeout(400)
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_timeout(500)
    check("关闭学科后主页不再显示该学科", page.get_by_text("英语语法", exact=True).count() == 0)
    # 恢复
    page.goto(BASE + "/#/stats", wait_until="networkidle")
    page.wait_for_timeout(500)
    page.eval_on_selector(".overflow-y-auto", "el => el.scrollTo(0, 600)")
    page.wait_for_timeout(300)
    page.get_by_role("switch").first.click()
    page.wait_for_timeout(300)

    # ---------- 未配置时测试连接报错 ----------
    page.eval_on_selector(".overflow-y-auto", "el => el.scrollTo(0, el.scrollHeight)")
    page.wait_for_timeout(300)
    page.get_by_role("button", name=re.compile("测试连接")).click()
    page.wait_for_timeout(500)
    check("未填令牌时测试连接给出提示", page.get_by_text(re.compile("填写|失败|owner")).count() > 0)

    browser.close()

passed = sum(1 for _, ok, _ in results if ok)
total = len(results)
lines = [("[PASS]" if ok else "[FAIL]") + " " + name + (" | " + ex if ex else "") for name, ok, ex in results]
lines.append("")
lines.append("console errors: " + ("\n".join(console_errors) if console_errors else "(none)"))
lines.append(f"RESULT: {passed}/{total} passed, {len(console_errors)} console errors")
with open("scripts/e2e-result.txt", "w", encoding="utf-8") as f:
    f.write("\n".join(lines))
print(f"RESULT {passed}/{total} passed, {len(console_errors)} console errors")
sys.exit(0 if passed == total and not console_errors else 1)
