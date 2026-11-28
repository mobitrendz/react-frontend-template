import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";
import { controlClasses } from "./input";

/**
 * A styled native <select>: keeps the browser's keyboard, mobile and
 * screen-reader behavior, and matches Input.
 */
function NativeSelect({
  className,
  wrapperClassName,
  ...props
}: React.ComponentProps<"select"> & { wrapperClassName?: string }) {
  return (
    <div
      data-slot="native-select-wrapper"
      className={cn("relative", wrapperClassName)}
    >
      <select
        data-slot="native-select"
        className={cn(
          controlClasses,
          "h-9 cursor-pointer appearance-none py-1 pr-9 pl-3",
          className,
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}

export { NativeSelect };
