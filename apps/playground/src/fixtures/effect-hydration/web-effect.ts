import { UiSchema } from "@effect/ui"
import { Html, HtmlHydrate, HtmlServer } from "@effect/ui/html"
import { Effect, Schema } from "effect"

const Tabs = Html.customElement({
  tag: "ui-tabs",
  events: {
    valuechange: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  },
})
const TabsList = Html.customElement({ tag: "ui-tabs-list" })
const TabsTab = Html.customElement({ tag: "ui-tabs-tab" })
const TabsPanel = Html.customElement({ tag: "ui-tabs-panel" })
const Menu = Html.customElement({
  tag: "ui-menu",
  events: { action: Schema.Struct({ value: Schema.String }) },
})
const MenuTrigger = Html.customElement({ tag: "ui-menu-trigger" })
const MenuContent = Html.customElement({ tag: "ui-menu-content" })
const MenuItem = Html.customElement({ tag: "ui-menu-item" })

const HydrationFixtureMessage = UiSchema.TaggedEnum({
  PickedTab: { value: Schema.NullOr(Schema.String) },
  RanItem: { value: Schema.String },
})

const HydrationFixture = Html.component({
  name: "HydrationFixture",
  model: Schema.Struct({
    tab: Schema.NullOr(Schema.String),
    lastAction: Schema.String,
  }),
  message: HydrationFixtureMessage,
}).make({
  init: () => ({ tab: "password", lastAction: "" }),
  update: {
    PickedTab: ($, { value }) => $.evolve({ tab: () => value }),
    RanItem: ($, { value }) => $.evolve({ lastAction: () => value }),
  },
  view: (h, model) =>
    h.div.class("fixture").children(
      h.button("Before"),
      Tabs(h)
        .attr("default-value", "password")
        .prop("value", model.tab)
        .on(
          "valuechange",
          ({ value }) => HydrationFixtureMessage.PickedTab({ value }),
          { preventDefault: true }
        )
        .children(
          TabsList(h)
            .attr("aria-label", "Settings")
            .children(
              TabsTab(h).attr("value", "account").children(h.button("Account")),
              TabsTab(h)
                .attr("value", "password")
                .children(h.button("Password"))
            ),
          TabsPanel(h).attr("value", "account").children("Account settings"),
          TabsPanel(h).attr("value", "password").children("Password settings")
        ),
      Menu(h)
        .on("action", ({ value }) => HydrationFixtureMessage.RanItem({ value }))
        .children(
          MenuTrigger(h).children(h.button("File")),
          MenuContent(h).children(
            MenuItem(h).attr("value", "new").children("New file")
          )
        ),
      h.output
        .attr("role", "status")
        .attr("aria-label", "Last action")
        .children(model.lastAction)
    ),
})

async function mount(root: HTMLElement) {
  const { html, state } = await Effect.runPromise(
    HtmlServer.renderToHtml(HydrationFixture, {})
  )
  root.innerHTML = html
  Effect.gen(function* () {
    const app = yield* HtmlHydrate.hydrateEffect(
      HydrationFixture,
      {},
      root,
      state
    )
    yield* app.adopted
    yield* Effect.promise(() =>
      Promise.all([import("@ui-sdk/web/tabs"), import("@ui-sdk/web/menu")])
    )
    return yield* Effect.never
  }).pipe(Effect.scoped, Effect.runFork)
}

export { mount }
