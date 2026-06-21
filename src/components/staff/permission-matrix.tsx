"use client";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { GrantEffect, PermissionCatalog, PermissionGrant } from "@/types";

type Cell = "INHERIT" | GrantEffect;
const keyOf = (subject: string, action: string) => `${subject}:${action}`;

export function PermissionMatrix({
  catalog,
  grants,
  pending,
  onSave,
  renderSave,
}: {
  catalog: PermissionCatalog;
  grants: PermissionGrant[];
  pending?: boolean;
  onSave: (grants: PermissionGrant[]) => void;
  // Lets a wrapper (e.g. the dialog footer) own the save button while the matrix keeps the state.
  renderSave?: (save: () => void, pending: boolean) => ReactNode;
}) {
  const initial = useMemo(() => {
    const m: Record<string, Cell> = {};
    for (const g of grants) m[keyOf(g.subject, g.action)] = g.effect;
    return m;
  }, [grants]);
  const [state, setState] = useState<Record<string, Cell>>(initial);

  function save() {
    const out: PermissionGrant[] = [];
    for (const subject of catalog.subjects) {
      for (const action of catalog.actions) {
        const v = state[keyOf(subject, action)] ?? "INHERIT";
        if (v !== "INHERIT") out.push({ subject, action, effect: v });
      }
    }
    onSave(out);
  }

  return (
    <div className="space-y-3 rounded-md border bg-muted/20 p-3">
      <p className="text-xs text-muted-foreground">
        Overrides on top of the role. <strong>Inherit</strong> = use role default ·{" "}
        <strong>Allow</strong> grants ·<strong> Deny</strong> revokes (wins over the role).
      </p>
      <div className="overflow-x-auto">
        <table className="text-sm">
          <thead>
            <tr>
              <th className="px-2 py-1 text-left font-medium text-muted-foreground">Subject</th>
              {catalog.actions.map((a) => (
                <th key={a} className="px-2 py-1 font-medium capitalize">
                  {a}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {catalog.subjects.map((subject) => (
              <tr key={subject} className="border-t">
                <td className="px-2 py-1 font-medium">{subject}</td>
                {catalog.actions.map((action) => {
                  const v = state[keyOf(subject, action)] ?? "INHERIT";
                  return (
                    <td key={action} className="px-2 py-1">
                      <Select
                        value={v}
                        onValueChange={(nv) =>
                          setState((p) => ({ ...p, [keyOf(subject, action)]: nv as Cell }))
                        }
                      >
                        <SelectTrigger
                          className="h-8 w-[100px]"
                          aria-label={`${action} ${subject}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="INHERIT">Inherit</SelectItem>
                          <SelectItem value="ALLOW">Allow</SelectItem>
                          <SelectItem value="DENY">Deny</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {renderSave ? (
        renderSave(save, !!pending)
      ) : (
        <Button size="sm" onClick={save} disabled={pending}>
          {pending && <Spinner className="mr-2" />}
          Save overrides
        </Button>
      )}
    </div>
  );
}
