import * as React from "react";
import { cn } from "../../lib/utils";

interface PageHeaderProps extends Omit<React.ComponentProps<"div">, "title"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Buttons shown on the right (below the title on small screens). */
  actions?: React.ReactNode;
  /** Heading level; pages use h1, sections inside a page use h2. */
  as?: "h1" | "h2";
}

/** Title, description and actions at the top of a page or section. */
function PageHeader({
  title,
  description,
  actions,
  as: Heading = "h1",
  className,
  children,
  ...props
}: PageHeaderProps) {
  return (
    <div
      data-slot="page-header"
      className={cn(
        "flex flex-col items-start justify-between gap-4 md:flex-row md:items-center",
        className,
      )}
      {...props}
    >
      <div className="grid gap-1">
        <Heading
          className={cn(
            "font-semibold text-foreground",
            Heading === "h1" ? "text-2xl" : "text-lg",
          )}
        >
          {title}
        </Heading>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
        {children}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export { PageHeader };
