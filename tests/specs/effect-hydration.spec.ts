import { expect, lastAction, tabNamed, test } from "../fixtures"

// Effect UI renders the elements on the server, then adopts that HTML in the
// browser. The elements are defined once it has, so its adoption doesn't
// clear the attributes they write.

test("elements defined after Effect UI adopts its server HTML work", async ({
  page,
  open,
}) => {
  const errors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      errors.push(message.text())
    }
  })
  page.on("pageerror", (error) => errors.push(error.message))
  await open("effect-hydration")
  await expect(tabNamed(page, "Password")).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await tabNamed(page, "Account").click()
  await expect(tabNamed(page, "Account")).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await expect(page.getByRole("tabpanel")).toHaveText("Account settings")
  await page.getByRole("button", { name: "File" }).focus()
  await page.keyboard.press("ArrowDown")
  await expect(page.getByRole("menuitem", { name: "New file" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect.poll(() => lastAction(page)).toBe("new")
  expect(errors).toEqual([])
})
