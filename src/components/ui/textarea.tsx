"use client";

import { cn } from "@/lib/utils";
import { useFieldContext, useFieldControlProps } from "./field";
import { FloatingLabel, floatingControlClasses } from "./floating-label";
import { controlClasses } from "./control-classes";

export type TextareaProps = React.ComponentProps<"textarea"> & { invalid?: boolean };

export function Textarea({ className, rows = 4, ...props }: TextareaProps) {
  const controlProps = useFieldControlProps(props);
  if (useFieldContext()?.floating) {
    return (
      <div className="relative flex w-full">
        <textarea
          data-slot="textarea"
          rows={rows}
          className={cn(
            floatingControlClasses,
            "field-sizing-content min-h-24 resize-y px-3.5 pt-3 pb-2.5 leading-[1.375rem]",
            className,
          )}
          {...controlProps}
          placeholder={controlProps.placeholder || " "}
        />
        <FloatingLabel multiline />
      </div>
    );
  }
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(controlClasses, "field-sizing-content min-h-24 resize-y px-3.5 py-2.5 leading-[1.375rem]", className)}
      {...controlProps}
    />
  );
}

/** Takes the surrounding <Field>'s label as a floating label (field.tsx). */
Textarea.floatingLabel = true;
