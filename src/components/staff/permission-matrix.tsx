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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="h-9 px-2 py-1">Subject</TableHead>
            {catalog.actions.map((a) => (
              <TableHead key={a} className="h-9 px-2 py-1 text-center capitalize">
                {a}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {catalog.subjects.map((subject) => (
            <TableRow key={subject}>
              <TableCell className="px-2 py-1 font-medium">{subject}</TableCell>
              {catalog.actions.map((action) => {
                const v = state[keyOf(subject, action)] ?? "INHERIT";
                return (
                  <TableCell key={action} className="px-2 py-1">
                    <Select
                      value={v}
                      onValueChange={(nv) =>
                        setState((p) => ({ ...p, [keyOf(subject, action)]: nv as Cell }))
                      }
                    >
                      <SelectTrigger className="h-8 w-[100px]" aria-label={`${action} ${subject}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INHERIT">Inherit</SelectItem>
                        <SelectItem value="ALLOW">Allow</SelectItem>
                        <SelectItem value="DENY">Deny</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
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
