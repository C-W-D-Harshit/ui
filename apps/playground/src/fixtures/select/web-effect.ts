import {
  Command,
  Component,
  Renderer,
  Subscription,
  UiSchema,
} from "@effect/ui"
import { BrowserHost, Html } from "@effect/ui/html"
import "@ui-sdk/web/select"
import { Effect, Layer, Option, Schema, Stream } from "effect"
import { itemsChangeEvent } from "tests/fixtures/items.ts"
import {
  changedItems,
  longItems,
  selectFixture as f,
  selectOptions,
} from "tests/fixtures/select.ts"

const SelectValue = Schema.Union([
  Schema.NullOr(Schema.String),
  Schema.Array(Schema.String),
])

const Select = Html.customElement({
  tag: "ui-select",
  events: { valuechange: Schema.Struct({ value: SelectValue }) },
})
const SelectLabel = Html.customElement({ tag: "ui-select-label" })
const SelectTrigger = Html.customElement({ tag: "ui-select-trigger" })
const SelectValueText = Html.customElement({ tag: "ui-select-value" })
const SelectClear = Html.customElement({ tag: "ui-select-clear" })
const SelectContent = Html.customElement({ tag: "ui-select-content" })
const SelectInput = Html.customElement({ tag: "ui-select-input" })
const SelectEmpty = Html.customElement({ tag: "ui-select-empty" })
const SelectList = Html.customElement({ tag: "ui-select-list" })
const SelectItem = Html.customElement({ tag: "ui-select-item" })
const SelectItemText = Html.customElement({ tag: "ui-select-item-text" })
const SelectItemIndicator = Html.customElement({
  tag: "ui-select-item-indicator",
})
const SelectGroup = Html.customElement({ tag: "ui-select-group" })
const SelectGroupLabel = Html.customElement({ tag: "ui-select-group-label" })
const SelectSeparator = Html.customElement({ tag: "ui-select-separator" })
const SelectSelectAll = Html.customElement({ tag: "ui-select-select-all" })

const FruitSelect = Html.ref("FruitSelect", "ui-select")

const OpenFruitSelect = Command.make("OpenFruitSelect", {}, () =>
  Effect.gen(function* () {
    const refs = yield* Renderer.Refs
    const select = yield* refs.lookup(FruitSelect)
    Option.map(select, (element) => element.api.open())
    return Component.noop
  })
)

const Item = Schema.Struct({ value: Schema.String, label: Schema.String })

const SelectFixtureMessage = UiSchema.TaggedEnum({
  PickedFruit: { value: SelectValue },
  ChangedItems: { name: Schema.String },
  SubmittedOrder: {
    entries: Schema.Array(Schema.Tuple([Schema.String, Schema.String])),
  },
  ResetOrder: {},
  ClickedController: {},
})

function mount(root: HTMLElement) {
  const {
    fieldset,
    grouped,
    cancel,
    align,
    long,
    container,
    search,
    selectAll,
    recent,
    max,
    ...options
  } = selectOptions()
  const fromData = long || recent
  const initialValue = options.defaultValue ?? (options.multiple ? [] : null)
  const present = (on: boolean | undefined) => (on ? "" : undefined)

  const SelectFixture = Html.component({
    name: "SelectFixture",
    model: Schema.Struct({
      value: SelectValue,
      items: Schema.Array(Item),
      lastAction: Schema.String,
      submitted: Schema.String,
    }),
    message: SelectFixtureMessage,
  }).make({
    init: () => ({
      value: initialValue,
      items: f.items,
      lastAction: "",
      submitted: "",
    }),
    update: {
      PickedFruit: ($, { value }) =>
        cancel
          ? $.model
          : $.evolve({
              value: () => value,
              lastAction: () =>
                `value:${Array.isArray(value) ? value.join(",") : String(value)}`,
            }),
      ChangedItems: ($, { name }) => {
        const items = changedItems[name as keyof typeof changedItems]
        return items ? $.evolve({ items: () => items }) : $.model
      },
      SubmittedOrder: ($, { entries }) =>
        $.evolve({
          submitted: () =>
            new URLSearchParams(entries.map(([n, v]) => [n, v])).toString(),
        }),
      ResetOrder: ($) => $.evolve({ value: () => initialValue }),
      ClickedController: ($) => $.run(OpenFruitSelect.make()),
    },
    subscriptions: () => [
      Subscription.make(
        "itemsChange",
        Stream.fromEventListener<CustomEvent<string>>(
          document,
          itemsChangeEvent
        ).pipe(
          Stream.map((event) =>
            SelectFixtureMessage.ChangedItems({ name: event.detail })
          )
        )
      ),
    ],
    view: (h, model) => {
      const item = (entry: {
        value: string
        label: string
        disabled?: boolean
      }) =>
        SelectItem(h)
          .key(entry.value)
          .class("item")
          .attrs({ value: entry.value, disabled: present(entry.disabled) })
          .children(
            SelectItemText(h).children(entry.label),
            SelectItemIndicator(h).class("indicator").children("✓")
          )
      const selectAllOption = (label: string) =>
        SelectSelectAll(h).key(label).class("item").children(label)

      const list = grouped
        ? f.groups.flatMap((group, index) => [
            index > 0 &&
              SelectSeparator(h).key(`separator-${index}`).class("separator"),
            SelectGroup(h)
              .key(group.label)
              .children(
                SelectGroupLabel(h).class("label").children(group.label),
                selectAll && selectAllOption(`${f.selectAll} ${group.label}`),
                ...group.items.map(item)
              ),
          ])
        : model.items.map(item)
      const items = [
        selectAll && !grouped && selectAllOption(f.selectAll),
        ...(fromData ? [] : list),
      ]
      const aligned = present(align)
      const content = search
        ? SelectContent(h)
            .class("popup list-popup")
            .attr("align-item-with-trigger", aligned)
            .children(
              SelectInput(h).children(
                h.input.class("input").attr("aria-label", f.search)
              ),
              SelectEmpty(h).class("empty").children(f.empty),
              SelectList(h).children(...items)
            )
        : fromData
          ? selectAll &&
            SelectContent(h)
              .class("popup list-popup")
              .children(SelectList(h).children(...items))
          : SelectContent(h)
              .class("popup list-popup")
              .attr("align-item-with-trigger", aligned)
              .children(...items)
      const select = Select(h)
        .ref(FruitSelect)
        .attrs({
          name: f.name,
          placeholder: f.placeholder,
          multiple: present(options.multiple),
          "default-value":
            options.defaultValue === undefined
              ? undefined
              : ([] as string[]).concat(options.defaultValue).join(","),
          required: present(options.required),
          disabled: present(options.disabled),
          "read-only": present(options.readOnly),
          "virtual-focus": present(options.virtualFocus),
          "default-open": present(options.defaultOpen),
          modal:
            options.modal === undefined ? undefined : String(options.modal),
          presentation: options.presentation ?? undefined,
          container: container ? `#${container.id}` : undefined,
        })
        .prop("value", model.value)
        .on(
          "valuechange",
          ({ value }) => SelectFixtureMessage.PickedFruit({ value }),
          { preventDefault: true }
        )
        .children(
          SelectLabel(h).class("label").children(f.label),
          SelectTrigger(h).children(
            h.button.class("trigger").children(
              SelectValueText(h)
                .class("value")
                .attr(
                  "max-labels",
                  max === undefined ? undefined : String(max)
                ),
              h.span.attr("aria-hidden", "true").children("▾")
            )
          ),
          SelectClear(h).children(h.button(f.clear)),
          content
        )
      const withData = recent
        ? select.prop("emptyItems", f.recent).prop("items", f.items)
        : long
          ? select.prop("items", longItems())
          : select

      return h.div.class("fixture").children(
        h.button("Before"),
        h.form
          .class("select-form")
          .attr("aria-label", f.formLabel)
          .on("submit", ({ entries }) =>
            SelectFixtureMessage.SubmittedOrder({ entries })
          )
          .on("reset", SelectFixtureMessage.ResetOrder())
          .children(
            fieldset
              ? h.fieldset.attr("disabled", "").children(withData)
              : withData,
            h.button.attr("type", "submit").children("Submit"),
            h.button.attr("type", "reset").children("Reset")
          ),
        h.button("After"),
        h.output
          .attr("role", "status")
          .attr("aria-label", "Last action")
          .children(model.lastAction),
        h.output
          .attr("role", "status")
          .attr("aria-label", "Submitted")
          .children(model.submitted),
        h.button
          .id("controller")
          .on("click", SelectFixtureMessage.ClickedController())
          .children("Open with controller")
      )
    },
  })

  Layer.launch(BrowserHost.mount(SelectFixture, {}, root)).pipe(Effect.runFork)
}

export { mount }
