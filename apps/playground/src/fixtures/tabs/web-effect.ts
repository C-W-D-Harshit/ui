import { UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import "@ui-sdk/web/tabs"
import { Effect, Layer, Schema } from "effect"
import { indicatorOptions, tabsOptions } from "tests/fixtures/page.ts"
import { tabsFixture } from "tests/fixtures/tabs.ts"

const Tabs = Html.customElement({
  tag: "ui-tabs",
  events: {
    valuechange: Schema.Struct({ value: Schema.NullOr(Schema.String) }),
  },
})
const TabsList = Html.customElement({ tag: "ui-tabs-list" })
const TabsTab = Html.customElement({ tag: "ui-tabs-tab" })
const TabsPanel = Html.customElement({ tag: "ui-tabs-panel" })
const TabsIndicator = Html.customElement({ tag: "ui-tabs-indicator" })

const TabsFixtureMessage = UiSchema.TaggedEnum({
  PickedTab: { value: Schema.NullOr(Schema.String) },
  ClickedShowNotifications: {},
})

function mount(root: HTMLElement) {
  const { cancel, keepMounted, defaultValue, activation, orientation } =
    tabsOptions()

  const TabsFixture = Html.component({
    name: "TabsFixture",
    model: Schema.Struct({
      value: Schema.NullOr(Schema.String),
      lastAction: Schema.String,
    }),
    message: TabsFixtureMessage,
  }).make({
    init: () => ({ value: defaultValue ?? null, lastAction: "" }),
    update: {
      PickedTab: ($, { value }) =>
        value === cancel
          ? $.model
          : $.evolve({ value: () => value, lastAction: () => value ?? "" }),
      ClickedShowNotifications: ($) =>
        $.evolve({ value: () => "notifications" }),
    },
    view: (h, model) => {
      const tabs = Tabs(h)
        .class("tabs")
        .on(
          "valuechange",
          ({ value }) => TabsFixtureMessage.PickedTab({ value }),
          {
            preventDefault: true,
          }
        )
      return h.div.class("fixture").children(
        h.button("Before"),
        (model.value === null ? tabs : tabs.prop("value", model.value))
          .attrs({
            ...(activation && { activation }),
            ...(orientation && { orientation }),
          })
          .children(
            TabsList(h)
              .class("tablist")
              .attr("aria-label", tabsFixture.label)
              .children(
                ...tabsFixture.tabs.map((tab) =>
                  TabsTab(h)
                    .key(tab.value)
                    .attrs({
                      value: tab.value,
                      disabled: tab.disabled ? "" : undefined,
                    })
                    .children(h.button.class("tab").children(tab.label))
                ),
                TabsIndicator(h)
                  .class("indicator")
                  .attr(
                    "follow-hover",
                    indicatorOptions().followHover ? "" : undefined
                  )
              ),
            ...tabsFixture.tabs.map((tab) =>
              TabsPanel(h)
                .key(tab.value)
                .class("panel")
                .attrs({
                  value: tab.value,
                  "keep-mounted": keepMounted ? "" : undefined,
                })
                .children(
                  tab.content,
                  tab.field &&
                    h.label(` ${tab.field} `, h.input.attr("type", "password"))
                )
            )
          ),
        h.button("After"),
        h.output
          .attr("role", "status")
          .attr("aria-label", "Last action")
          .children(model.lastAction),
        h.button
          .id("controller")
          .on("click", TabsFixtureMessage.ClickedShowNotifications())
          .children("Show notifications")
      )
    },
  })

  Layer.launch(BrowserHost.mount(TabsFixture, {}, root)).pipe(Effect.runFork)
}

export { mount }
