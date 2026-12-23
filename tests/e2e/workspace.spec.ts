import { readFile } from "node:fs/promises"
import { expect, test, type Page, type TestInfo } from "@playwright/test"
import { browserImport, fixtureSha, fixtureSubject, selected } from "../fixtures/synthetic"

const storageKey = "devrecall.workspace"
const localNote = 'Checked the <sample> & "draft" controls.'
const editedNote = "Recorded the fictional accessibility review."
const saved = "Saved on this device."

function reportBuilder(page: Page) {
  return page.locator("form").filter({ has: page.getByRole("button", { name: "Generate draft" }) })
}

async function openView(page: Page, name: string) {
  await page.getByRole("navigation", { name: "Workspace" }).getByRole("button", { name, exact: true }).click()
}

async function addNote(page: Page, project: string, text: string, category = "testing", minutes?: string) {
  await page.getByRole("button", { name: "Add note", exact: true }).click()
  const editor = page.getByRole("dialog")
  await editor.getByLabel("Project").selectOption(project)
  await editor.getByLabel("Category").selectOption(category)
  await editor.getByRole("textbox", { name: "Note", exact: true }).fill(text)
  if (minutes) await editor.getByLabel("Minutes (optional)").fill(minutes)
  await editor.getByRole("button", { name: "Save note" }).click()
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
}

async function selectPublicProject(page: Page, name = selected.repo) {
  await page.getByRole("button", { name: "Use public repositories" }).click()
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
  await addPublicProject(page, name)
  await page.getByLabel("GitHub author").fill(selected.author)
  await page.getByLabel("Start date").fill(selected.start)
  await page.getByLabel("End date").fill(selected.end)
  await page.getByLabel("Timezone", { exact: true }).fill(selected.timeZone)
  await page.getByRole("button", { name: "Save scope" }).click()
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
}

async function addPublicProject(page: Page, name: string) {
  await page.getByLabel("Owner", { exact: true }).fill(selected.owner)
  await page.getByLabel("Repository", { exact: true }).fill(name)
  await page.getByLabel("Branch", { exact: true }).fill(selected.branch)
  await page.getByRole("checkbox", { name: /public, non-employer/ }).check()
  await page.getByRole("button", { name: "Add repository" }).click()
  await expect(page.getByText(`${selected.owner}/${name}`, { exact: true })).toBeVisible()
}

async function capture(page: Page, info: TestInfo, name: string) {
  const path = info.outputPath(name + ".png")
  await page.screenshot({ path })
  await info.attach(name, { path, contentType: "image/png" })
}

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/*", route => {
    const url = new URL(route.request().url())
    return url.origin === new URL(baseURL!).origin ? route.continue() : route.abort()
  })
})

test("keyboard and offline demo workflow at 360 px", async ({ page, context }, info) => {
  await page.setViewportSize({ width: 360, height: 860 })
  const requests: string[] = []
  page.on("request", request => requests.push(request.url()))
  await page.goto("/", { waitUntil: "networkidle" })
  await expect(page.getByRole("heading", { name: "Activity timeline" })).toBeVisible()
  await context.setOffline(true)

  await page.keyboard.press("Tab")
  const brand = page.getByRole("button", { name: /DevRecall/ })
  await expect(brand).toBeFocused()
  expect(await brand.evaluate(element => getComputedStyle(element).outlineStyle)).toBe("solid")
  await page.keyboard.press("Tab")
  await expect(page.getByRole("button", { name: "Timeline", exact: true })).toBeFocused()

  await page.getByRole("textbox", { name: "Search activity" }).fill("keyboard")
  await page.getByLabel("Filter project").selectOption("lantern")
  await page.getByLabel("Filter category").selectOption("feature")
  await page.getByLabel("Filter by date").fill("2026-06-12")
  await expect(page.getByText("1 entries", { exact: true })).toBeVisible()
  await expect(page.getByText("feat(search): add keyboard shortcuts to the search panel")).toBeVisible()
  await page.getByRole("button", { name: "Demo source" }).click()
  await expect(page.getByRole("region", { name: "Demo source" })).toContainText("demo-01")
  await page.getByRole("button", { name: "Close" }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  await capture(page, info, "04-mobile")

  await addNote(page, "lantern", localNote, "meeting")
  await openView(page, "Reports")
  await reportBuilder(page).getByRole("combobox").first().selectOption("Daily standup")
  await page.getByLabel("Reporting date").fill("2026-06-12")
  await page.getByRole("button", { name: "Generate draft" }).click()
  await expect(page.getByRole("heading", { name: "Daily standup" })).toBeVisible()
  const event = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download MD" }).click()
  const download = await event
  expect(download.suggestedFilename()).toBe("devrecall-2026-06-12.md")
  expect(await readFile(await download.path(), "utf8")).toContain("Demo fixture demo")
  expect(requests.filter(url => !url.startsWith("http://127.0.0.1:3144/"))).toEqual([])
  expect(requests.filter(url => url.includes("/api/activity"))).toEqual([])
})

test("local notes survive reload, edit, delete and clear", async ({ page }) => {
  await page.goto("/")
  await addNote(page, "lantern", localNote, "testing", "45")
  await addNote(page, "fieldnotes", "Fictional team meeting.", "meeting")
  await page.reload()
  const original = page.locator(".activity-row").filter({ hasText: localNote })
  await expect(original).toContainText("45 min · user-entered")
  await expect(original.locator("sample")).toHaveCount(0)
  await expect(page.getByText("Fictional team meeting.", { exact: true })).toBeVisible()
  await original.getByRole("button", { name: "Local note" }).click()
  await page.getByRole("dialog").getByRole("textbox", { name: "Note", exact: true }).fill(editedNote)
  await page.getByRole("dialog").getByRole("button", { name: "Save note" }).click()
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
  await page.locator(".activity-row").filter({ hasText: "Fictional team meeting." }).getByRole("button", { name: "Local note" }).click()
  page.once("dialog", dialog => dialog.accept())
  await page.getByRole("dialog").getByRole("button", { name: "Delete note" }).click()
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
  await page.reload()
  await expect(page.getByText(editedNote, { exact: true })).toBeVisible()
  await expect(page.getByText("Fictional team meeting.", { exact: true })).toHaveCount(0)

  await openView(page, "Settings")
  await page.getByLabel("Theme").selectOption("dark")
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
  await page.reload()
  await expect(page.getByRole("button", { name: "Light mode" })).toBeVisible()
  await openView(page, "Settings")
  page.once("dialog", dialog => dialog.accept())
  await page.getByRole("button", { name: "Clear local data" }).click()
  await expect(page.getByRole("status")).toHaveText("Local data cleared.")
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull()
  await page.reload()
  await expect(page.getByText(editedNote, { exact: true })).toHaveCount(0)
})

test("edits survive reload and canceled regeneration, and all downloads match preview", async ({ page, context }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/", { waitUntil: "networkidle" })
  await openView(page, "Reports")
  await page.getByRole("button", { name: "Generate draft" }).click()
  const entry = page.locator(".entry").filter({ has: page.getByRole("button", { name: "Demo source" }) }).first()
  await entry.getByRole("textbox").fill('Reviewed wording, "quoted"\nand continued.')
  await entry.getByRole("button", { name: "Save edit" }).click()
  await expect(entry).toContainText("User-edited")
  await expect(entry).toContainText("Original")
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
  await page.reload()
  await openView(page, "Reports")
  await expect(entry.getByRole("textbox")).toHaveValue('Reviewed wording, "quoted"\nand continued.')
  page.once("dialog", dialog => dialog.dismiss())
  await page.getByRole("button", { name: "Generate draft" }).click()
  await expect(entry.getByRole("textbox")).toHaveValue('Reviewed wording, "quoted"\nand continued.')

  const fileFormat = page.locator(".preview-label select")
  const preview = page.locator(".preview")
  for (const format of ["md", "txt", "csv"]) {
    await fileFormat.selectOption(format)
    const expected = await preview.textContent()
    const downloaded = page.waitForEvent("download")
    await page.getByRole("button", { name: `Download ${format.toUpperCase()}` }).click()
    const file = await downloaded
    expect(await readFile(await file.path(), "utf8")).toBe(expected)
  }
  await fileFormat.selectOption("txt")
  await page.getByRole("button", { name: "Copy plain text" }).click()
  await expect(page.getByRole("status")).toHaveText("Report copied.")
  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  expect(clipboard.replaceAll("\r\n", "\n")).toBe(await preview.textContent())
  await capture(page, info, "04-reviewed-report")
})

test("malformed stored state preserves recovery instructions and allows reset", async ({ page }) => {
  await page.addInitScript(key => localStorage.setItem(key, '{"version":99}'), storageKey)
  await page.goto("/")
  await expect(page.getByRole("status")).toContainText("Saved data could not be read")
  await expect(page.getByRole("heading", { name: "Activity timeline" })).toBeVisible()
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe('{"version":99}')
  await openView(page, "Settings")
  page.once("dialog", dialog => dialog.accept())
  await page.getByRole("button", { name: "Clear local data" }).click()
  await expect(page.getByRole("status")).toHaveText("Local data cleared.")
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull()
})

test("public imports show loading, partial coverage, safe sources and distinct shared SHAs", async ({ page }, info) => {
  await page.goto("/")
  await selectPublicProject(page)
  await addPublicProject(page, "lantern-fork")
  await openView(page, "Timeline")
  await addNote(page, "fictional-lab/lantern", localNote, "testing", "45")
  await openView(page, "Reports")
  await reportBuilder(page).getByRole("combobox").first().selectOption("Daily standup")
  await page.getByRole("button", { name: "Generate draft" }).click()
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
  const noteEntry = page.locator(".entry").filter({ has: page.getByRole("button", { name: "Local note", exact: true }) })
  await noteEntry.getByRole("textbox").fill(editedNote)
  await noteEntry.getByRole("button", { name: "Save edit" }).click()
  await expect(noteEntry).toContainText("User-edited")
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()

  const payloads: Record<string, unknown>[] = []
  let allowFirst = () => {}
  const holdFirst = new Promise<void>(resolve => { allowFirst = resolve })
  await page.route("**/api/activity", async route => {
    const payload = route.request().postDataJSON()
    payloads.push(payload)
    if (payloads.length === 1) await holdFirst
    const data = browserImport(payload.repo, payload.repo === "lantern" ? 41 : 42)
    await route.fulfill({ json: data })
  })
  await openView(page, "Projects")
  await page.getByRole("button", { name: "Import saved scope" }).click()
  await expect(page.getByRole("status")).toContainText("Importing public commit metadata")
  await expect(page.getByRole("button", { name: "Cancel import" })).toBeVisible()
  allowFirst()
  await expect(page.getByRole("status")).toContainText("Import finished")
  expect(payloads.map(payload => payload.repo)).toEqual(["lantern", "lantern-fork"])
  expect(payloads.every(payload => payload.branch === selected.branch && payload.author === selected.author)).toBe(true)
  const forwarded = JSON.stringify(payloads)
  expect(forwarded).not.toContain("Checked the")
  expect(forwarded).not.toContain(editedNote)
  await openView(page, "Timeline")
  await expect(page.getByText(fixtureSubject, { exact: true })).toHaveCount(2)
  await expect(page.locator(".activity-row draft")).toHaveCount(0)
  const gitLinks = page.getByRole("link", { name: /Commit / })
  await expect(gitLinks).toHaveCount(2)
  expect((await gitLinks.evaluateAll(links => links.map(link => link.getAttribute("href")))).sort()).toEqual([
    `https://github.com/fictional-lab/lantern-fork/commit/${fixtureSha(1)}`,
    `https://github.com/fictional-lab/lantern/commit/${fixtureSha(1)}`,
  ])
  await expect(page.getByText("partial · page limit", { exact: false })).toHaveCount(2)
  await capture(page, info, "04-partial-import")

  await openView(page, "Reports")
  page.once("dialog", dialog => dialog.accept())
  await page.getByRole("button", { name: "Generate draft" }).click()
  await expect(page.locator(".preview")).toContainText("partial · page limit")
  await page.locator(".preview-label select").selectOption("txt")
  await expect(page.locator(".preview")).toContainText("45 min (user-entered)")
})

test("shows unavailable and empty coverage separately", async ({ page }) => {
  await page.goto("/")
  await selectPublicProject(page)
  await page.route("**/api/activity", route => route.fulfill({ status: 404, json: { code: "repository_unavailable" } }))
  await page.getByRole("button", { name: "Import saved scope" }).click()
  await expect(page.getByText(/unavailable · Repository unavailable/)).toBeVisible()

  await page.unroute("**/api/activity")
  const result = browserImport()
  result.activity = []
  result.coverage = { state: "complete", reasons: [], pages: 1, matched: 0, unmatched: 0, invalid: 0 }
  await page.route("**/api/activity", route => route.fulfill({ json: result }))
  await page.getByRole("button", { name: "Import saved scope" }).click()
  await expect(page.getByRole("status")).toContainText("Import finished")
  await expect(page.getByText(/feature\/export · complete/)).toBeVisible()
  await openView(page, "Timeline")
  await expect(page.getByText("0 entries", { exact: true })).toBeVisible()
})

test("inspecting a demo source leaves unsaved report text out of the draft", async ({ page }, info) => {
  await page.goto("/")
  await openView(page, "Reports")
  await page.getByRole("button", { name: "Generate draft" }).click()
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
  const entry = page.locator(".entry").first()
  const pending = "Pending wording for the fictional review."
  const original = await entry.getByRole("textbox").inputValue()
  await entry.getByRole("textbox").fill(pending)
  await entry.getByRole("button", { name: "Demo source" }).click()
  await expect(page.getByRole("region", { name: "Demo source" })).toBeVisible()
  await expect(page.locator(".preview")).not.toContainText(pending)
  await page.reload()
  await openView(page, "Reports")
  await expect(entry.getByRole("textbox")).toBeVisible()
  await capture(page, info, "source-reload")
  await expect(entry.getByRole("textbox")).toHaveValue(original)
})

test("inspecting a local note keeps the saved edit and the pending text separate", async ({ page }) => {
  await page.goto("/")
  await openView(page, "Reports")
  await page.getByRole("button", { name: "Generate draft" }).click()
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
  const entry = page.locator(".entry").filter({ has: page.getByRole("button", { name: "Local note" }) }).first()
  const text = entry.getByRole("textbox")
  await text.fill("Saved wording")
  await entry.getByRole("button", { name: "Save edit" }).click()
  await expect(page.locator(".preview")).toContainText("Saved wording")
  await text.fill("Still reviewing")
  await entry.getByRole("button", { name: "Local note" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click()
  await expect(text).toHaveValue("Still reviewing")
  await expect(page.locator(".preview")).toContainText("Saved wording")
  await page.reload()
  await openView(page, "Reports")
  await expect(text).toHaveValue("Saved wording")
})

test("failed import coverage belongs to the requesting author only", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 1000 })
  await page.goto("/")
  await selectPublicProject(page)
  await page.route("**/api/activity", route => route.fulfill({ status: 504, json: { code: "timeout" } }))
  await page.getByRole("button", { name: "Import saved scope" }).click()
  await expect(page.getByText(/unavailable · The import timed out/)).toBeVisible()
  await page.getByLabel("GitHub author").fill("another-writer")
  await page.getByRole("button", { name: "Save scope" }).click()
  await expect(page.getByRole("status").filter({ hasText: saved })).toBeVisible()
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).public.author, storageKey)).toBe("another-writer")
  await capture(page, info, "author-change")
  await expect(page.getByText(/unqueried · import this scope/)).toBeVisible()
  await openView(page, "Timeline")
  await expect(page.locator(".coverage")).toContainText("unqueried")
  await openView(page, "Reports")
  await reportBuilder(page).getByRole("combobox").first().selectOption("Daily standup")
  await page.getByRole("button", { name: "Generate draft" }).click()
  await expect(page.locator(".preview")).toContainText("unqueried")
  await expect(page.locator(".preview")).not.toContainText("timed out")
})

test("network failure applies only to the failed branch, timezone and date range", async ({ page }) => {
  await page.goto("/")
  await selectPublicProject(page)
  await page.route("**/api/activity", route => route.abort())
  const importButton = page.getByRole("button", { name: "Import saved scope" })
  const coverage = page.locator(".project-line")
  await importButton.click()
  await expect(coverage).toContainText("unavailable")

  await page.getByLabel("Branch for lantern").fill("main")
  await page.getByRole("button", { name: "Save branch" }).click()
  await expect(coverage).toContainText("unqueried")
  await importButton.click()
  await expect(coverage).toContainText("unavailable")

  await page.getByLabel("Timezone", { exact: true }).fill("UTC")
  await page.getByRole("button", { name: "Save scope" }).click()
  await expect(coverage).toContainText("unqueried")
  await importButton.click()
  await expect(coverage).toContainText("unavailable")

  await page.getByLabel("End date").fill("2026-03-09")
  await page.getByRole("button", { name: "Save scope" }).click()
  await expect(coverage).toContainText("unqueried")
})

test("R1 clearing data resets both tabs, open editors and private filters", async ({ page, context }, info) => {
  await page.goto("/")
  await openView(page, "Reports")
  await page.getByRole("button", { name: "Generate draft" }).click()
  await expect(page.locator(".status")).toHaveText(saved)
  const entry = page.locator(".entry").first()
  await entry.getByRole("textbox").fill(editedNote)
  await entry.getByRole("button", { name: "Save edit" }).click()
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key), storageKey)).toContain(editedNote)

  const peer = await context.newPage()
  await peer.goto("/")
  await openView(peer, "Reports")
  await peer.locator(".preview-label select").selectOption("txt")
  await expect(peer.locator(".preview")).toContainText(editedNote)
  await peer.getByRole("button", { name: "Local note" }).first().click()
  await peer.getByRole("dialog").getByRole("textbox", { name: "Note", exact: true }).fill("Temporary note")
  await openView(page, "Timeline")
  await page.getByLabel("Search activity").fill("Private filter")
  await page.evaluate(() => localStorage.setItem("unrelated", "keep"))
  await openView(page, "Settings")
  page.once("dialog", dialog => dialog.accept())
  await page.getByRole("button", { name: "Clear local data" }).click()
  await expect(page.locator(".status")).toHaveText("Local data cleared.")
  await expect(peer.getByRole("dialog")).toHaveCount(0)
  for (const tab of [page, peer]) {
    await expect(tab.getByLabel("Search activity")).toHaveValue("")
    await expect(tab.locator("body")).not.toContainText(editedNote)
    await openView(tab, "Reports")
    await expect(tab.locator(".entry, .preview")).toHaveCount(0)
    await expect(tab.getByRole("button", { name: /Download|Copy plain text/ })).toHaveCount(0)
    expect(await tab.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull()
    expect(await tab.evaluate(() => localStorage.getItem("unrelated"))).toBe("keep")
  }
  await capture(peer, info, "06-cleared-peer")
})

test("R2 timeline and reports require an import covering the requested period", async ({ page }) => {
  await page.goto("/")
  await selectPublicProject(page)
  const result = browserImport()
  result.scope.start = "2026-03-07"
  await page.route("**/api/activity", route => route.fulfill({ json: result }))
  async function setDates(start: string, end: string) {
    await page.getByLabel("Start date").fill(start)
    await page.getByLabel("End date").fill(end)
    await page.getByRole("button", { name: "Save scope" }).click()
    await expect.poll(() => page.evaluate(key => {
      const scope = JSON.parse(localStorage.getItem(key)!).public
      return [scope.start, scope.end]
    }, storageKey)).toEqual([start, end])
  }
  await setDates(result.scope.start, selected.end)
  await page.getByRole("button", { name: "Import saved scope" }).click()
  await expect(page.locator(".status")).toContainText("Import finished")
  await openView(page, "Timeline")
  await expect(page.getByText(fixtureSubject)).toBeVisible()
  await addNote(page, "fictional-lab/lantern", "Fictional scope check")
  await openView(page, "Reports")
  await page.getByRole("button", { name: "Generate draft" }).click()
  await expect(page.locator(".status")).toHaveText(saved)
  const preview = page.locator(".preview")
  for (const format of ["md", "txt", "csv"]) {
    await page.locator(".preview-label select").selectOption(format)
    await expect(preview).toContainText("unqueried")
    await expect(preview).toContainText("Fictional scope check")
    await expect(preview).not.toContainText(fixtureSha(1))
  }
  await openView(page, "Projects")
  await setDates(selected.start, "2026-03-09")
  await openView(page, "Timeline")
  await expect(page.locator(".coverage")).toContainText("unqueried")
  await expect(page.getByText(fixtureSubject)).toHaveCount(0)
  await expect(page.getByText("Fictional scope check")).toBeVisible()

  // A narrower report can still use the original snapshot independently of the timeline.
  await openView(page, "Reports")
  await reportBuilder(page).getByRole("combobox").first().selectOption("Daily standup")
  await page.getByLabel("Reporting date").fill(selected.start)
  page.once("dialog", dialog => dialog.accept())
  await page.getByRole("button", { name: "Generate draft" }).click()
  for (const format of ["md", "txt", "csv"]) {
    await page.locator(".preview-label select").selectOption(format)
    await expect(preview).toContainText("partial · page limit")
    await expect(preview).toContainText(fixtureSha(1))
    await expect(preview).toContainText(result.scope.head!)
  }
})

test("R2 re-adding a removed repository requires a fresh import", async ({ page }) => {
  await page.goto("/")
  await selectPublicProject(page)
  await page.route("**/api/activity", route => route.fulfill({ json: browserImport() }))
  await page.getByRole("button", { name: "Import saved scope" }).click()
  await expect(page.locator(".status")).toContainText("Import finished")
  await expect(page.locator(".project-line")).toContainText("partial")
  page.once("dialog", dialog => dialog.accept())
  await page.getByRole("button", { name: "Remove lantern" }).click()
  await expect(page.locator(".project-line")).toHaveCount(0)
  await addPublicProject(page, selected.repo)
  await expect(page.locator(".project-line")).toContainText("unqueried")
  await openView(page, "Timeline")
  await expect(page.getByText(fixtureSubject)).toHaveCount(0)
})

for (const failure of ["quota", "stale revision"]) {
  test(`R3 failed draft replacement preserves edits after ${failure}`, async ({ page, context }) => {
    await page.goto("/")
    await openView(page, "Reports")
    const generate = page.getByRole("button", { name: "Generate draft" })
    await generate.click()
    await expect(page.locator(".status")).toHaveText(saved)
    await page.locator(".preview-label select").selectOption("txt")
    if (failure === "quota") {
      await page.evaluate(() => {
        const write = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
          if (key === "devrecall.workspace" && !sessionStorage.getItem("allow-save")) {
            throw new DOMException("Fixture quota", "QuotaExceededError")
          }
          write.call(this, key, value)
        }
      })
    } else {
      const peer = await context.newPage()
      await peer.goto("/", { waitUntil: "networkidle" })
      await peer.getByRole("button", { name: "Dark mode" }).click()
      await expect(page.locator(".status")).toContainText("another tab")
    }
    const entry = page.locator(".entry").first()
    await entry.getByRole("textbox").fill(editedNote)
    await entry.getByRole("button", { name: "Save edit" }).click()
    await expect(page.locator(".status")).toContainText("in memory")
    await expect(page.locator(".preview")).toContainText(editedNote)
    page.once("dialog", dialog => dialog.accept())
    await generate.click()
    await expect(page.locator(".status")).toContainText("previous draft")
    await expect(page.locator(".preview")).toContainText(editedNote)
    const download = page.waitForEvent("download")
    await page.getByRole("button", { name: "Download TXT" }).click()
    expect(await readFile(await (await download).path(), "utf8")).toContain(editedNote)
    expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).not.toContain(editedNote)
    if (failure === "quota") {
      await page.evaluate(() => sessionStorage.setItem("allow-save", "yes"))
      page.once("dialog", dialog => dialog.accept())
      await generate.click()
      await expect(page.locator(".status")).toHaveText(saved)
      await expect(page.locator(".preview")).not.toContainText(editedNote)
    }
  })
}
