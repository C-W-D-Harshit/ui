import { Command, Component, Mount, Renderer, UiSchema } from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import { createConfirm } from "@ui-sdk/core/dialog"
import "@ui-sdk/web/alert-dialog"
import "@ui-sdk/web/dialog"
import { Effect, Layer, Option, Schema } from "effect"
import {
  alertDialogFixture,
  alertDialogOptions,
  dialogContentOptions,
  dialogFixture,
  dialogOptions,
  dialogParts,
} from "tests/fixtures/dialog.ts"
import { exposeDialogFixture, recordOpenChange } from "./shared"

const OpenChange = Schema.Struct({
  value: Schema.Boolean,
  reason: Schema.String,
  returnValue: Schema.optional(Schema.String),
})

const Dialog = Html.customElement({
  tag: "ui-dialog",
  events: { openchange: OpenChange },
})
const DialogTrigger = Html.customElement({ tag: "ui-dialog-trigger" })
const DialogBackdrop = Html.customElement({ tag: "ui-dialog-backdrop" })
const DialogContent = Html.customElement({ tag: "ui-dialog-content" })
const DialogTitle = Html.customElement({ tag: "ui-dialog-title" })
const DialogDescription = Html.customElement({ tag: "ui-dialog-description" })
const DialogClose = Html.customElement({ tag: "ui-dialog-close" })
const DialogShortcut = Html.customElement({ tag: "ui-dialog-shortcut" })
const AlertDialog = Html.customElement({ tag: "ui-alert-dialog" })
const AlertDialogTrigger = Html.customElement({
  tag: "ui-alert-dialog-trigger",
})
const AlertDialogBackdrop = Html.customElement({
  tag: "ui-alert-dialog-backdrop",
})
const AlertDialogContent = Html.customElement({
  tag: "ui-alert-dialog-content",
})
const AlertDialogTitle = Html.customElement({ tag: "ui-alert-dialog-title" })
const AlertDialogDescription = Html.customElement({
  tag: "ui-alert-dialog-description",
})
const AlertDialogClose = Html.customElement({ tag: "ui-alert-dialog-close" })

const ProfileDialog = Html.ref("ProfileDialog", "ui-dialog")

const OpenProfileDialog = Command.make("OpenProfileDialog", {}, () =>
  Effect.gen(function* () {
    const refs = yield* Renderer.Refs
    const dialog = yield* refs.lookup(ProfileDialog)
    Option.map(dialog, (element) => element.api.open())
    return Component.noop
  })
)

const DialogFixtureMessage = UiSchema.TaggedEnum({
  ClosedDialog: { returnValue: Schema.optional(Schema.String) },
  ClickedSave: {},
  ClickedDelete: {},
  ClickedRemoveTrigger: {},
  ClickedController: {},
})

function mount(root: HTMLElement) {
  const parts = dialogParts()
  const options = dialogOptions()
  const alertOptions = alertDialogOptions()
  const container = options.container ? `#${options.container.id}` : undefined
  const confirm = createConfirm()

  const ExposeDialog = Mount.make(
    "ExposeDialog",
    {},
    (dialog: HTMLElementTagNameMap["ui-dialog"]) =>
      Effect.sync(() => exposeDialogFixture(dialog.api, confirm)).pipe(
        Effect.as(Component.noop)
      )
  )

  const DialogFixture = Html.component({
    name: "DialogFixture",
    model: Schema.Struct({
      lastAction: Schema.String,
      triggerRemoved: Schema.Boolean,
    }),
    message: DialogFixtureMessage,
  }).make({
    init: () => ({ lastAction: "", triggerRemoved: false }),
    update: {
      ClosedDialog: ($, { returnValue }) =>
        returnValue ? $.evolve({ lastAction: () => returnValue }) : $.model,
      ClickedSave: ($) => $.evolve({ lastAction: () => "save" }),
      ClickedDelete: ($) => $.evolve({ lastAction: () => "delete" }),
      ClickedRemoveTrigger: ($) => $.evolve({ triggerRemoved: () => true }),
      ClickedController: ($) => $.run(OpenProfileDialog.make()),
    },
    view: (h, model) => {
      const nested = Dialog(h)
        .id("nested")
        .attr("default-open", parts.nestedOpen ? "" : undefined)
        .on("openchange", ({ value, reason }) => {
          recordOpenChange("nested", value, { reason })
          return undefined
        })
        .children(
          DialogTrigger(h).children(h.button(dialogFixture.nested.trigger)),
          parts.backdrop && DialogBackdrop(h).class("dialog-backdrop"),
          DialogContent(h)
            .class("dialog")
            .children(
              DialogTitle(h)
                .class("title")
                .children(dialogFixture.nested.title),
              DialogClose(h).children(h.button(dialogFixture.nested.close))
            )
        )

      return h.div.class("fixture").children(
        h.button("Before"),
        Dialog(h)
          .id("dialog")
          .ref(ProfileDialog)
          .onMount(ExposeDialog())
          .attrs({
            "default-open": options.defaultOpen ? "" : undefined,
            modal:
              options.modal === undefined ? undefined : String(options.modal),
            "close-on-outside-press":
              options.closeOnOutsidePress === false ? "false" : undefined,
            presentation: options.presentation ?? undefined,
            container,
          })
          .on("openchange", ({ value, reason, returnValue }) => {
            recordOpenChange("dialog", value, { reason })
            return value
              ? undefined
              : DialogFixtureMessage.ClosedDialog({ returnValue })
          })
          .children(
            !model.triggerRemoved &&
              DialogTrigger(h).children(h.button(dialogFixture.trigger)),
            parts.backdrop && DialogBackdrop(h).class("dialog-backdrop"),
            DialogContent(h)
              .class("dialog")
              .attrs(
                Object.fromEntries(
                  Object.entries(dialogContentOptions()).map(
                    ([name, value]) => [
                      name.replace(
                        /[A-Z]/g,
                        (char) => `-${char.toLowerCase()}`
                      ),
                      value === true ? "" : String(value),
                    ]
                  )
                )
              )
              .children(
                parts.title &&
                  DialogTitle(h).class("title").children(dialogFixture.title),
                DialogDescription(h)
                  .class("description")
                  .children(dialogFixture.description),
                h.label
                  .class("field")
                  .children(
                    dialogFixture.field,
                    h.input.attr("value", dialogFixture.defaultValue)
                  ),
                parts.long && h.p.class("long").children(dialogFixture.long),
                h.div
                  .class("actions")
                  .children(
                    h.button
                      .id("save")
                      .on("click", DialogFixtureMessage.ClickedSave())
                      .children(dialogFixture.action),
                    DialogClose(h).children(h.button(dialogFixture.close)),
                    parts.removable &&
                      h.button
                        .id("remove")
                        .on(
                          "click",
                          DialogFixtureMessage.ClickedRemoveTrigger()
                        )
                        .children(dialogFixture.remove)
                  ),
                parts.form &&
                  h.form
                    .attr("method", "dialog")
                    .children(
                      h.button
                        .attr("value", dialogFixture.form.value)
                        .children(dialogFixture.form.label)
                    ),
                parts.nested && nested
              )
          ),
        AlertDialog(h)
          .id("alert")
          .prop("controller", confirm.controller)
          .attrs({
            "default-open": alertOptions.defaultOpen ? "" : undefined,
            container: alertOptions.container
              ? `#${alertOptions.container.id}`
              : undefined,
          })
          .children(
            AlertDialogTrigger(h).children(
              h.button(alertDialogFixture.trigger)
            ),
            parts.backdrop && AlertDialogBackdrop(h).class("dialog-backdrop"),
            AlertDialogContent(h)
              .class("dialog")
              .children(
                AlertDialogTitle(h)
                  .class("title")
                  .children(alertDialogFixture.title),
                AlertDialogDescription(h)
                  .class("description")
                  .children(alertDialogFixture.description),
                h.div
                  .class("actions")
                  .children(
                    AlertDialogClose(h).children(
                      h.button(alertDialogFixture.cancel)
                    ),
                    AlertDialogClose(h)
                      .attr("value", "confirm")
                      .children(
                        h.button
                          .id("delete")
                          .on("click", DialogFixtureMessage.ClickedDelete())
                          .children(alertDialogFixture.action)
                      )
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
          .on("click", DialogFixtureMessage.ClickedController())
          .children("Open with controller"),
        parts.shortcut &&
          DialogTrigger(h)
            .attrs({ for: "dialog", shortcut: dialogFixture.shortcut.keys })
            .children(
              h.button(`${dialogFixture.shortcut.trigger} `, DialogShortcut(h))
            )
      )
    },
  })

  Layer.launch(BrowserHost.mount(DialogFixture, {}, root)).pipe(Effect.runFork)
}

export { mount }
