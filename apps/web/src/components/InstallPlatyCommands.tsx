import { T } from "gt-react";
import { cn } from "~/lib/utils";

import { CommandBlock } from "./CommandBlock";

/**
 * Setup steps for another computer: install `platy` from source, then run `command`.
 */
export function InstallPlatyCommands({
  command,
  className,
}: {
  readonly command: string;
  readonly className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-xs text-muted-foreground">
        <T>Clone and build from source</T>
      </p>
      <CommandBlock command="git clone https://github.com/otherhours/platy.git && cd platy && vp i && vp run build" />
      <p className="text-xs text-muted-foreground">
        <T>Then</T>
      </p>
      <CommandBlock command={command} />
      <p className="text-xs text-muted-foreground">
        <T>
          Skip the install if you already have <code className="font-mono">platy</code> installed on
          that machine.
        </T>
      </p>
    </div>
  );
}
