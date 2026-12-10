"use client";

import { cn } from "@/lib/utils";
import { useFieldContext } from "./field";

/**
 * Outlined text field with a floating label (owner request 2026-12-10, DESIGN.md "Floating labels").
 *
 * The control is the `peer`; this renders, after it, the label and an absolutely positioned
 * fieldset whose legend cuts a notch into the border where the floated label sits. While the
 * control is empty and unfocused the label stands in for the placeholder; on focus, once it holds
 * a value, or when the browser autofills it, the label moves onto the top border. Pure CSS, so text
 * typed or autofilled before hydration floats the label too.
 */

/** Classes for a control inside a floating-label frame: the frame draws border, ring and states. */
export const floatingControlClasses = cn(
  "peer w-full min-w-0 rounded-md border-0 bg-surface text-sm text-foreground outline-none",
  "placeholder:text-transparent focus:placeholder:text-muted-foreground",
  "disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-muted-foreground",
  "read-only:bg-surface-muted",
  // Chrome/Safari paint autofilled fields light blue up to the border, under the floated label's
  // lower half; keep the field's own surface so the label stays readable (owner request 2026-12-10).
  "autofill:shadow-[inset_0_0_0_1000px_var(--color-surface)] autofill:[-webkit-text-fill-color:var(--color-foreground)]",
);

// "Floated" = focused, holding a value, or autofilled.
const FLOATED = [
  "peer-focus:top-0 peer-focus:left-3 peer-focus:text-xs peer-focus:leading-4",
  "peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:left-3 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:leading-4",
  "peer-autofill:top-0 peer-autofill:left-3 peer-autofill:text-xs peer-autofill:leading-4",
];
const NOTCHED = [
  "peer-focus:[&>legend]:max-w-full",
  "peer-[:not(:placeholder-shown)]:[&>legend]:max-w-full",
  "peer-autofill:[&>legend]:max-w-full",
];

/** Height of every floating-label field (owner request 2026-12-10: like Google's outlined fields). */
export const FLOATING_FIELD_HEIGHT = "h-14";

export type FloatingLabelProps = {
  /** Empty-state position: centred in a one-line input, or on the first line of a textarea. */
  multiline?: boolean;
  /**
   * Keep the label on the border at all times: for pickers whose box always shows a value or a
   * placeholder (Select, Combobox, DateRangePicker).
   */
  alwaysFloated?: boolean;
  /** A leading icon/prefix sits in the way: start the resting label after it. */
  hasLeading?: boolean;
};

/** Label + notched outline for the control rendered just before it. Needs a surrounding <Field>. */
export function FloatingLabel({ multiline = false, hasLeading = false, alwaysFloated = false }: FloatingLabelProps) {
  const field = useFieldContext();
  if (!field?.floating) return null;
  const text = (
    <>
      {field.label}
      {field.required ? <span aria-hidden> *</span> : null}
    </>
  );
  return (
    <>
      <label
        id={field.labelId}
        htmlFor={field.id}
        className={cn(
          "pointer-events-none absolute z-[1] max-w-[calc(100%-2rem)] -translate-y-1/2 truncate text-sm leading-5 text-muted-foreground select-none",
          "transition-[top,left,font-size,line-height,color] duration-150 ease-out motion-reduce:transition-none",
          alwaysFloated
            ? "top-0 left-3 text-xs leading-4"
            : [multiline ? "top-[1.6875rem]" : "top-1/2", hasLeading ? "left-10" : "left-3.5", FLOATED],
          "peer-focus:text-primary-text peer-aria-expanded:text-primary-text",
          "peer-aria-invalid:text-danger-text",
          "peer-disabled:opacity-60",
        )}
      >
        {field.label}
        {field.required ? (
          <>
            <span className="text-danger-text" aria-hidden>
              {" "}*
            </span>
            <span className="sr-only">(required)</span>
          </>
        ) : null}
      </label>
      <fieldset
        aria-hidden
        className={cn(
          // -top-[5px] + an 11px legend puts the border line at y = 0.5 px, like a plain border.
          "pointer-events-none absolute inset-x-0 -top-[5px] bottom-0 m-0 min-w-0 rounded-md border border-input px-[7px] text-left",
          "transition-[border-color] duration-200 ease-in-out",
          "peer-enabled:peer-hover:border-muted-foreground",
          // Focus = a 2 px border, no outer halo: a ring (box-shadow) can't be notched, so it would
          // run through the floated label (owner request 2026-12-10). px-[6px] keeps the notch
          // aligned with the label when the border grows by 1 px.
          "peer-focus:border-2 peer-focus:border-primary peer-focus:px-[6px]",
          // An open picker (Select, Combobox, date range) looks focused too.
          "peer-aria-expanded:border-2 peer-aria-expanded:border-primary peer-aria-expanded:px-[6px]",
          "peer-aria-invalid:border-danger peer-aria-invalid:peer-hover:border-danger",
          "peer-disabled:border-border-strong",
          alwaysFloated ? "[&>legend]:max-w-full" : NOTCHED,
        )}
      >
        <legend className="invisible float-none block h-[11px] max-w-[0.01px] overflow-hidden p-0 text-xs leading-[11px] whitespace-nowrap transition-[max-width] duration-100 ease-out motion-reduce:transition-none">
          <span className="inline-block px-1">{text}</span>
        </legend>
      </fieldset>
    </>
  );
}
