"""Exercise both languages against one offline document and one project."""
from pathlib import Path
import os
from playwright.sync_api import expect, sync_playwright
from browser import local_app, download, params


def test_languages(browser):
    with local_app(browser, Path("dist")) as page:
        wizard = page.locator("#iw20 .iris-lang")
        header = page.locator("body > header .iris-lang")
        next_button = page.locator("#iwNext")
        name = page.locator('#iw20 [data-w="name"]')
        expect(page.locator("html")).to_have_attribute("lang", "uk")
        expect(wizard).to_have_value("uk")
        expect(next_button).to_have_text("Далі")
        expect(name).to_have_attribute("placeholder", "Назва динаміка")
        name.fill("Мой динамик 12")
        wizard.select_option("ru")
        expect(name).to_have_value("Мой динамик 12")
        expect(name).to_have_attribute("placeholder", "Название динамика")
        expect(next_button).to_have_text("Далее")
        expect(header).to_have_value("ru")
        page.reload()
        page.locator("#start20").click()
        expect(wizard).to_have_value("ru")
        expect(page.locator("html")).to_have_attribute("lang", "ru")
        expect(next_button).to_have_text("Далее")
        page.locator("#iwSample").click()
        page.locator("#results button").click()
        name.fill("Мой динамик 12")
        next_button.click()
        expect(page.locator('[data-kind="vented"]')).to_contain_text("Фазоинвертор")
        wizard.select_option("uk")
        expect(page.locator('[data-kind="vented"]')).to_contain_text("Фазоінвертор")
        page.locator('[data-kind="vented"]').click()
        next_button.click()
        page.locator("#iwSkip").click()
        expect(next_button).to_have_text("Побудувати корпус", timeout=30000)
        page.locator('#iw20 [data-w="fb"]').fill("36")
        expect(next_button).to_have_text("Перерахувати")
        next_button.click()
        expect(next_button).to_have_text("Побудувати корпус", timeout=30000)
        next_button.click()
        expect(page.locator("#keyNow")).to_contain_text("ФІ")
        expect(page.locator("#projectName")).to_have_text("Фазоінвертор · Мой динамик 12")
        before = params(download(page))
        assert before["name"] == "Мой динамик 12"
        header.select_option("ru")
        expect(page.locator("#keyNow")).to_contain_text("ФИ")
        expect(page.locator("#start20")).to_have_text("Новый проект")
        assert params(download(page)) == before
        header.select_option("uk")
        expect(page.locator("#start20")).to_have_text("Новий проєкт")
        assert params(download(page)) == before
        page.locator('[data-menu="3"]').click()
        search = page.locator("#query14")
        for query in ("динамік", "динамик"):
            search.fill(query)
            expect(page.locator("#list14")).to_contain_text("Параметри Тіля")
        search.fill("")
        page.keyboard.press("Escape")
        expect(page.locator("#dialog")).not_to_be_visible()
        for section, label in {
            "speaker": "Параметри Тіля — Смолла",
            "signal": "Підсилювач",
            "analysis": "Моди корпуса",
            "risk": "Хід і потужність",
            "space": "Підлога й опори",
            "finish": "Порівняти розрахунки",
            "box": "Зовнішні розміри",
        }.items():
            page.locator("#go20_" + section).click()
            expect(page.get_by_text(label, exact=True).filter(visible=True).first).to_be_visible()
        page.set_viewport_size({"width": 393, "height": 852})
        expect(header).to_be_in_viewport()
        page.reload()
        expect(header).to_have_value("uk")
        page.locator("#start20").click()
        expect(wizard).to_be_in_viewport()
        page.add_init_script("""Object.defineProperty(window, 'localStorage', {
          get() { throw new DOMException('Storage blocked', 'SecurityError') }
        })""")
        page.reload()
        expect(header).to_have_value("uk")
        if not wizard.is_visible():
            page.locator("#start20").click()
        wizard.select_option("ru")
        expect(next_button).to_have_text("Далее")
        print("PASS: UK / RU, language persistence, wizard, project data and mobile controls")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None)
        test_languages(browser)
        browser.close()
