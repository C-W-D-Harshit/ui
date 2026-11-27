import { Command, Component, Renderer, UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import "@ui-sdk/web/menu"
import { Effect, Layer, Option, Schema } from "effect"
import { menuOptions } from "tests/fixtures/page.ts"

const Menu = Html.customElement({
  tag: "ui-menu",
  events: {
    openchange: Schema.Struct({ value: Schema.Boolean }),
    action: Schema.Struct({ value: Schema.String }),
  },
})
const MenuTrigger = Html.customElement({ tag: "ui-menu-trigger" })
const MenuContent = Html.customElement({ tag: "ui-menu-content" })
const MenuItem = Html.customElement({ tag: "ui-menu-item" })
const MenuSeparator = Html.customElement({ tag: "ui-menu-separator" })
const MenuGroup = Html.customElement({ tag: "ui-menu-group" })
const MenuGroupLabel = Html.customElement({ tag: "ui-menu-group-label" })
const MenuCheckboxItem = Html.customElement({
  tag: "ui-menu-checkbox-item",
  events: { checkedchange: Schema.Struct({ value: Schema.Boolean }) },
})
const MenuRadioGroup = Html.customElement({
  tag: "ui-menu-radio-group",
  events: { valuechange: Schema.Struct({ value: Schema.String }) },
})
const MenuRadioItem = Html.customElement({ tag: "ui-menu-radio-item" })
const MenuSub = Html.customElement({ tag: "ui-menu-sub" })
const MenuSubTrigger = Html.customElement({ tag: "ui-menu-sub-trigger" })
const MenuSubContent = Html.customElement({ tag: "ui-menu-sub-content" })

const FileMenu = Html.ref("FileMenu", "ui-menu")

const OpenFileMenu = Command.make("OpenFileMenu", {}, () =>
  Effect.gen(function* () {
    const refs = yield* Renderer.Refs
    const menu = yield* refs.lookup(FileMenu)
    Option.map(menu, (element) => element.api.open({ focus: "first" }))
    return Component.noop
  })
)

const MenuFixtureMessage = UiSchema.TaggedEnum({
  ToggledMenu: { open: Schema.Boolean },
  RanItem: { value: Schema.String },
  ToggledView: { item: Schema.String, checked: Schema.Boolean },
  PickedSort: { value: Schema.String },
  ClickedController: {},
})

function mount(root: HTMLElement) {
  const options = menuOptions()

  const MenuFixture = Html.component({
    name: "MenuFixture",
    model: Schema.Struct({
      open: Schema.Boolean,
      view: Schema.Record(Schema.String, Schema.Boolean),
      sort: Schema.String,
      lastAction: Schema.String,
    }),
    message: MenuFixtureMessage,
  }).make({
    init: () => ({
      open: options.defaultOpen === true,
      view: { sidebar: true, statusbar: false },
      sort: "name",
      lastAction: "",
    }),
    update: {
      ToggledMenu: ($, { open }) => $.evolve({ open: () => open }),
      RanItem: ($, { value }) => $.evolve({ lastAction: () => value }),
      ToggledView: ($, { item, checked }) =>
        $.evolve({ view: (view) => ({ ...view, [item]: checked }) }),
      PickedSort: ($, { value }) => $.evolve({ sort: () => value }),
      ClickedController: ($) => $.run(OpenFileMenu.make()),
    },
    view: (h, model) => {
      const item = (value: string, label: string) =>
        MenuItem(h)
          .key(value)
          .class("item")
          .attr("value", value)
          .children(label)
      const checkboxItem = (value: string, label: string) =>
        MenuCheckboxItem(h)
          .key(value)
          .class("item")
          .attr("value", value)
          .prop("checked", model.view[value] === true)
          .on(
            "checkedchange",
            ({ value: checked }) =>
              MenuFixtureMessage.ToggledView({ item: value, checked }),
            { preventDefault: true }
          )
          .children(label)
      const radioItem = (value: string, label: string) =>
        MenuRadioItem(h)
          .key(value)
          .class("item")
          .attr("value", value)
          .children(label)

      return h.div.class("fixture").children(
        h.button("Before"),
        Menu(h)
          .ref(FileMenu)
          .attrs({
            modal:
              options.modal === undefined ? undefined : String(options.modal),
            presentation: options.presentation,
          })
          .prop("open", model.open)
          .on("openchange", ({ value }) =>
            MenuFixtureMessage.ToggledMenu({ open: value })
          )
          .on("action", ({ value }) => MenuFixtureMessage.RanItem({ value }))
          .children(
            MenuTrigger(h).children(h.button("File")),
            MenuContent(h)
              .class("popup")
              .children(
                item("new", "New file").attr("shortcut", "mod+n"),
                item("open", "Open…").attr("shortcut", "mod+o"),
                item("save", "Save").attr("disabled", ""),
                MenuSeparator(h).class("separator"),
                MenuGroup(h).children(
                  MenuGroupLabel(h).class("label").children("View"),
                  checkboxItem("sidebar", "Show sidebar"),
                  checkboxItem("statusbar", "Show status bar")
                ),
                MenuSeparator(h).class("separator"),
                MenuRadioGroup(h)
                  .prop("value", model.sort)
                  .on(
                    "valuechange",
                    ({ value }) => MenuFixtureMessage.PickedSort({ value }),
                    { preventDefault: true }
                  )
                  .children(
                    MenuGroupLabel(h).class("label").children("Sort by"),
                    radioItem("name", "Name"),
                    radioItem("date", "Date"),
                    radioItem("size", "Size")
                  ),
                MenuSeparator(h).class("separator"),
                MenuSub(h).children(
                  MenuSubTrigger(h).class("item").children("Share"),
                  MenuSubContent(h)
                    .class("popup")
                    .children(
                      item("email", "Email"),
                      item("link", "Copy link"),
                      MenuSub(h).children(
                        MenuSubTrigger(h).class("item").children("More"),
                        MenuSubContent(h)
                          .class("popup")
                          .children(item("embed", "Embed"))
                      )
                    )
                ),
                item("delete", "Delete")
              )
          ),
        h.button("After"),
        h.output
          .attr("role", "status")
          .attr("aria-label", "Last action")
          .children(model.lastAction),
        h.button
          .id("controller")
          .on("click", MenuFixtureMessage.ClickedController())
          .children("Open with controller")
      )
    },
  })

  Layer.launch(BrowserHost.mount(MenuFixture, {}, root)).pipe(Effect.runFork)
}

export { mount }
