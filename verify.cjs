const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const output = path.join(__dirname, "screenshots");
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath:
      process.env.CHROME_PATH ||
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1736, height: 1034 },
      deviceScaleFactor: 1,
    });
    const issues = [];
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") issues.push(m.text());
    });
    p.on("response", (res) => {
      if (res.status() >= 400) issues.push(res.url() + " " + res.status());
    });
    p.setDefaultTimeout(20000);
    const site = new URL(process.env.PROTOTYPE_URL || "http://127.0.0.1:4187/");
    const root = new URL("./", site);
    p.on("requestfailed", req => issues.push(req.url() + " " + req.failure()?.errorText));
    p.on("request", req => {
      const url = new URL(req.url());
      if (url.protocol.startsWith("http") && !url.href.startsWith(root.href)) {
        issues.push("Unexpected request outside the prototype: " + url.href);
      }
    });
    const response = await p.goto(site.href);
    assert.equal(response.status(), 200);
    await p.evaluate(() => document.fonts.ready);
    assert(await p.evaluate(() => [...document.fonts].filter(font => font.family === "Lato")
      .length === 2 && [...document.fonts].every(font => font.status === "loaded")));
    assert(await p.locator("img").evaluateAll(imgs => imgs.every(img => img.complete && img.naturalWidth > 0)));
    const button = (name) => p.getByRole("button", { name, exact: true });
    const scenarios = p.locator("aside fieldset").first().locator("button[aria-pressed]");
    const variants = p.locator("aside fieldset").last().locator("button[aria-pressed]");
    const combo = p.getByRole("combobox", { name: "Регион" });
    const shot = async (name) => {
      await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      await p.screenshot({path: path.join(output,name+".png"), fullPage:false, animations:"disabled"});
    };
    async function point(index, count, combined = true) {
      const svg = p.locator(".plot svg");
      await svg.scrollIntoViewIfNeeded();
      const b = await svg.boundingBox();
      const x = combined
        ? 44 + (976 * (index + 0.5)) / count
        : 44 + (996 * index) / (count - 1);
      await svg.hover({
        position: { x: (b.width * x) / 1064, y: b.height * 0.5 },
      });
      return p.locator(".charttip").innerText();
    }
    const expected = [
      [10, 94, 15],
      [10, 82, 0],
      [0, 82, 0],
      [0, 94, 5],
      [20, 94, 20],
    ];
    const viewport = (height) => p.setViewportSize({ width: 1736, height });
    async function cleanShot(name) {
      await p.mouse.move(0, 0);
      await p.evaluate(() => window.scrollTo(0, 0));
      await shot(name);
    }
    async function checkReferences() {
      assert.equal(await p.locator("aside button[aria-pressed]").count(), 7);
      assert.equal(await p.locator("aside .panel-info").count(), 7);
      assert.equal(await p.getByText("Как повысить полноту контента", {exact:true}).count(),0);
      assert.equal(await button("Неделя").count(),0);
      assert(await p.locator("aside").isVisible());
    }
    async function checkHelpOverlay(dismiss) {
      const trigger = button("Как работает скидка");
      // Keep the trigger visible while opening from a scrolled page.
      await p.evaluate(() => window.scrollTo(0, 80));
      const readState = () => p.evaluate(() => ({
        url: location.href,
        scroll: window.scrollY,
        region: document.querySelector("input[role=combobox]")?.value,
        choices: Array.from(document.querySelectorAll('aside [aria-pressed=true]'), el => el.textContent),
        dates: Array.from(document.querySelectorAll(".date"), el => el.textContent),
      }));
      const before = await readState();
      assert.equal(before.scroll, 80);
      const source = await trigger.elementHandle();
      await trigger.click();
      const dialog = p.getByRole("dialog", { name: "Как работает скидка" });
      assert(await dialog.evaluate(el => el.matches(":modal")));
      assert.equal(await dialog.evaluate(el => getComputedStyle(el, "::backdrop").backgroundColor), "rgba(0, 0, 0, 0.3)");
      assert(await source.evaluate(el => el.isConnected));
      assert.deepEqual(await readState(), before);
      if (dismiss === "Escape") await p.keyboard.press("Escape");
      else await dialog.getByRole("button", { name: dismiss, exact: true }).click();
      await dialog.waitFor({state: "detached"});
      assert.deepEqual(await readState(), before);
      await source.dispose();
    }
    async function checkPanel() {
      const choices = p.locator("aside button[aria-pressed]");
      const infos = p.locator("aside .panel-info");
      const tip = p.getByRole("tooltip");
      const hints = ["Условие выполняется", "Полнота ниже порога", "Скидки нет, ниже 90%",
        "Скидки нет, от 90%", "Максимальная скидка", "Раздельные блоки", "Объединённый график"];
      const geometry = () => p.locator("aside, aside fieldset, aside button").evaluateAll(els =>
        els.map(el => el.getBoundingClientRect().toJSON()));
      const state = () => choices.evaluateAll(els => els.map(el => el.getAttribute("aria-pressed")));
      assert.deepEqual(await choices.allTextContents(), Array.from("ABCDEAB"));
      assert.equal(await tip.count(), 0);
      const before = await state();
      for (const [i, text] of hints.entries()) {
        const choice = choices.nth(i), info = infos.nth(i);
        const colors = await choice.evaluate(el => {
          const chip = getComputedStyle(el, "::before");
          return [chip.backgroundColor, chip.borderColor];
        });
        assert.deepEqual(colors, before[i] === "true"
          ? ["rgb(230, 240, 255)", "rgb(54, 134, 255)"]
          : ["rgb(255, 255, 255)", "rgb(208, 216, 233)"]);
        await choice.hover({ position: { x: 8, y: 14 } });
        assert.equal(await tip.count(), 0);
        const layout = await geometry();
        await info.hover();
        assert.equal(await tip.innerText(), text);
        await info.click();
        assert.deepEqual(await geometry(), layout);
        assert(await tip.evaluate(el => {
          const r = el.getBoundingClientRect();
          return r.left >= 0 && r.top >= 0 && r.right <= document.documentElement.clientWidth &&
            r.bottom <= innerHeight && getComputedStyle(el).position === "fixed";
        }));
        assert.deepEqual(await info.locator("img").evaluate(el =>
          [el.naturalWidth, el.clientWidth, el.clientHeight]), [16, 16, 16]);
        await choice.hover({ position: { x: 8, y: 14 } });
        assert.equal(await tip.count(), 0);
        await choice.focus();
        await p.keyboard.press("Tab");
        assert.equal(await tip.innerText(), text);
        assert.equal(await info.getAttribute("aria-describedby"), await tip.getAttribute("id"));
        await p.keyboard.press("Enter");
        await p.keyboard.press("Space");
        assert.deepEqual(await state(), before);
        assert.equal(await combo.inputValue(), "Тамбовская область");
        await infos.nth((i + 1) % hints.length).hover();
        assert.equal(await tip.innerText(), hints[(i + 1) % hints.length]);
        await p.mouse.move(0, 0);
      }
      await choices.first().focus();
    }
    await p.locator("aside .panel-option").nth(1).click({ position: { x: 54, y: 14 } });
    assert.equal(await scenarios.nth(1).getAttribute("aria-pressed"), "true");
    for (const [i, values] of expected.entries()) {
      await viewport(1034);
      await variants.first().click();
      await scenarios.nth(i).click();
      await checkReferences();
      assert.equal(await p.locator(".layout").evaluate(el => getComputedStyle(el).clipPath), "none");
      assert.equal(await p.locator(".widget").evaluate(el => getComputedStyle(el).borderTopLeftRadius), "16px");
      const field = p.locator(".calls-input");
      const box = await field.boundingBox();
      const number = await p.locator(".row strong").boundingBox();
      const card = await field.locator("xpath=ancestor::article").boundingBox();
      assert.equal(box.width, 156);
      assert.equal(box.height, 36);
      assert.equal(box.y, number.y);
      assert.equal(box.x - (number.x + number.width), 8);
      assert(box.x + box.width <= card.x + card.width - 16);
      assert.deepEqual(await field.locator("img").evaluate(el => [el.clientWidth,el.clientHeight]),[16,16]);
      await cleanShot(i ? "home-" + (i+1) : "home");
      await button("О скидке").hover();
      assert(await p.locator(".info [role=tooltip]").isVisible());
      await p.mouse.move(0,0);
      assert.equal(
        await p.locator(".widget strong").textContent(),
        values[0] + "%",
      );
      assert(
        (await p.locator(".progress").innerText()).includes(values[1] + "%"),
      );
      await button("Проверить полноту контента").click();
      let historyRows;
      for (const variant of [0, 1]) {
        await viewport(variant ? 1140 : 1580);
        await variants.nth(variant).click();
        await checkReferences();
        const back = button("К списку регионов");
        assert((await back.boundingBox()).y < (await combo.boundingBox()).y);
        await cleanShot("detail-" + (variant ? "b" : "a") + (i ? "-" + (i+1) : ""));
        await back.click();
        assert(await p.locator(".region-list").isVisible());
        assert.equal(await scenarios.nth(i).getAttribute("aria-pressed"),"true");
        assert.equal(await variants.nth(variant).getAttribute("aria-pressed"),"true");
        await button("Подробнее — Москва").click();
        assert.deepEqual(
          await p.locator(".metrics strong").allTextContents(),
          values.map((v) => v + "%"),
        );
        assert.equal(await combo.inputValue(), "Москва");
        if (variant === 0) {
          assert.equal(await p.locator("tbody tr").count(), 7);
          historyRows = await p.locator("tbody tr").evaluateAll(rows =>
            rows.map(row => Array.from(row.cells,cell => cell.textContent)).reverse()
          );
          const oct = p.locator("tbody tr").first().locator("td");
          assert.equal(await oct.nth(3).textContent(), values[0] + "%");
          const octoberTip = await point(10, 31, false);
          assert(octoberTip.includes("11 окт. 2026"));
          assert(octoberTip.includes((i === 2 || i === 3 ? 79 : 95) + "%"));
          if (!i) await shot("detail-a-october");
          await button("Месяц").click();
          await p.locator(".plot svg").hover();
          assert(
            (await p.locator(".charttip").innerText()).includes(
              (i === 2 || i === 3 ? 80 : 96) + "%",
            ),
          );

          await button("День").click();
        } else {
          assert.equal(await p.locator("tbody").count(), 0);
          assert.equal(
            await p.locator("[data-series=discount] rect").count(),
            7,
          );
          for (let month = 0; month < 7; month++) {
            const tip = await point(month, 7);
            assert(tip.includes(historyRows[month][0] + " 2026"));
            const valuesInTip = await p.locator(".charttip div b").allTextContents();
            assert.deepEqual(valuesInTip, [month ? historyRows[month-1][3] : "0%", historyRows[month][1]]);
            assert.equal(await p.locator(".charttip .badge").innerText(), historyRows[month][2]);
          }
          const aug = await point(4, 7);
          assert(aug.includes("Август 2026"));
          assert(aug.includes(i === 4 ? "95%" : "84%"));
          assert(aug.includes("20%"));
          if (!i) await shot("detail-b-august");
          const dates = await p.locator(".date").allTextContents();
          const line = await p.locator(".plot path").getAttribute("d");
          await button("Показать скидку").click();
          assert.equal(
            await p
              .locator(
                "[data-series=discount], .discount-legend, .axis-titles span+span",
              )
              .count(),
            0,
          );
          const hiddenTip = await point(4, 7);
          assert(!hiddenTip.includes("Действующая скидка"));
          assert.equal(await p.locator(".charttip .badge").innerText(), historyRows[4][2]);
          assert.equal(await p.locator(".plot path").getAttribute("d"), line);
          if (!i) await shot("discount-hidden");
          await button("Показать скидку").click();
          assert.equal(
            await p
              .locator(
                "[data-series=discount], .discount-legend, .axis-titles span+span",
              )
              .count(),
            3,
          );
          assert.equal(await p.locator(".plot path").getAttribute("d"),line);
          assert.deepEqual(await p.locator(".date").allTextContents(),dates);
          assert((await point(4,7)).includes("Действующая скидка"));
          assert.equal(await p.locator("[data-series=discount] text").count(),5);
          await button("День").click();
          assert.equal(
            await p.locator("[data-series=discount] rect").count(),
            214,
          );
          const day = await point(127, 214);
          assert.equal(await p.locator(".charttip .badge").count(), 0);
          assert(day.includes("6 авг. 2026"));
          assert(day.includes("20%"));
          await p.locator("h2").first().hover();
          assert.equal(await p.locator(".charttip").count(), 0);
          await button("Месяц").click();
        }
      }
      await button("Главная").click();
    }
    await scenarios.first().click();
    await variants.first().click();
    await button("О скидке").hover();
    assert(await p.locator(".info [role=tooltip]").isVisible());
    await combo.click();
    await combo.fill("Тамб");
    await p.getByRole("option", { name: "Тамбовская область" }).click();
    assert.equal(await p.locator(".widget strong").textContent(), "20%");
    for (const width of [1736, 1180, 390]) {
      await p.setViewportSize({ width, height: 900 });
      await checkPanel();
    }
    await viewport(1034);
    await button("Полнота контента Новое").click();
    await viewport(1030);
    await p.locator(".region-list img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
    await p.reload();
    await p.evaluate(() => document.fonts.ready);
    await cleanShot("regions");
    await button("Как работает скидка").click();
    assert(await p.locator("dialog").isVisible());
    await button("Закрыть").click();
    assert.equal(await p.locator("dialog").count(), 0);
    const names = await p.locator("tbody th").allTextContents();
    assert.equal(names.length, 7);
    const current = [94, 82, 76, 93, 98, 90, 87],
      discount = [10, 5, 0, 0, 20, 15, 20];
    for (const [i, r] of names.entries()) {
      const row = p.locator("tbody tr").nth(i);
      assert.equal(
        await row.locator("td").first().textContent(),
        current[i] + "%",
      );
      assert.equal(
        await row.locator("td").nth(2).textContent(),
        discount[i] + "%",
      );
      await button("Подробнее — " + r).click();
      assert.equal(await combo.inputValue(), r);
      await variants.nth(i % 2).click();
      assert.equal(await combo.inputValue(), r);
      assert.equal(
        await p.locator(".metrics strong").first().textContent(),
        discount[i] + "%",
      );
      assert.equal(
        await p.locator(".metrics strong").nth(1).textContent(),
        current[i] + "%",
      );
      await button("К списку регионов").click();
    }
    await button("Подробнее — Москва").click();
    await variants.nth(1).click();
    await button("Начало периода").click();
    await button("Следующий месяц").click();
    await button("01.05.2026").click();
    assert.equal(await p.locator("[data-series=discount] rect").count(), 6);
    await button("Конец периода").click();
    await button("Следующий месяц").click();
    await button("17.11.2026").click();
    const chosenDates = await p.locator(".date").allTextContents();
    const chosenLine = await p.locator(".plot path").getAttribute("d");
    await button("Показать скидку").click();
    await button("Показать скидку").click();
    assert.deepEqual(await p.locator(".date").allTextContents(),chosenDates);
    assert.equal(await p.locator(".plot path").getAttribute("d"),chosenLine);
    const nov = await point(6, 7);
    assert(nov.includes("94%") && nov.includes("10%"));
    await combo.click();
    await p.getByRole("option", { name: "Свердловская область" }).click();
    await variants.first().click();
    assert.equal(await combo.inputValue(), "Свердловская область");
    assert(
      (await p.locator(".metrics .badge").textContent()).includes("Хватает"),
    );
    await viewport(1142);
    await button("Как работает скидка").click();
    assert((await p.locator("dialog").innerText()).includes("забронированные"));
    await shot("help");
    await button("Понятно").click();
    await button("Как работает скидка").click();
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("dialog").count(), 0);
    await button("Начало периода").click();
    await button("02.10.2026").click();
    await button("Конец периода").click();
    await button("11.10.2026").click();
    const rangeDates = await p.locator(".date").allTextContents();
    await button("Месяц").click();
    assert((await point(0, 1)).includes("Октябрь 2026"));
    assert.deepEqual(await p.locator(".date").allTextContents(),rangeDates);
    await button("К списку регионов").click();
    await button("Начало периода").click();
    await button("03.11.2026").click();
    assert(await p.getByRole("heading",{name:"Средняя полнота за период"}).isVisible());
    await button("Главная").click();
    await scenarios.first().click();
    await checkReferences();
    await p.setViewportSize({ width: 1440, height: 900 });
    await shot("home-1440");
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    await viewport(740);
    await scenarios.nth(3).click();
    await variants.last().click();
    await combo.click();
    await p.getByRole("option", {name: "Тамбовская область"}).click();
    await button("Полнота контента Новое").click();
    await checkHelpOverlay("Закрыть");
    await button("Главная").click();
    assert.equal(await combo.inputValue(), "Тамбовская область");
    await button("Проверить полноту контента").click();
    await checkHelpOverlay("Понятно");
    await variants.first().click();
    await checkHelpOverlay("Escape");
    await p.locator(".product img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
    await p.reload();
    assert.equal(new URL(p.url()).hash, "#detail");
    assert(await p.locator(".summary").isVisible());
    assert.deepEqual(issues, []);
    console.log(
      "PASS: 5 scenarios × A/B; all monthly points, August billing, day/month period, all discount layers, regional list and 7 detail pages, region persistence, help, panel, aligned calls input; 20 Figma viewports; console.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
