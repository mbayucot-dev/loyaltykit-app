"use client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { PermissionMatrix } from "@/components/staff/permission-matrix";
import type { PermissionCatalog, PermissionGrant } from "@/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  catalog: PermissionCatalog;
  grants: PermissionGrant[];
  pending?: boolean;
  onSave: (grants: PermissionGrant[]) => void;
}

export function PermissionDialog({ open, onOpenChange, catalog, grants, pending, onSave }: Props) {
  return (
    // Don't let Escape / overlay click / X close the dialog mid-save.
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o && pending) return;
        onOpenChange(o);
      }}
    >
      <DialogContent
        className="sm:max-w-2xl"
        onEscapeKeyDown={(e) => {
          if (pending) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Permission overrides</DialogTitle>
          <DialogDescription>
            Allow or deny specific actions for this user, on top of their role.
          </DialogDescription>
        </DialogHeader>
        <PermissionMatrix
          catalog={catalog}
          grants={grants}
          pending={pending}
          onSave={onSave}
          renderSave={(save, isPending) => (
            <DialogFooter>
              <Button type="button" onClick={save} disabled={isPending}>
                {isPending && <Spinner className="mr-2" />}
                Save overrides
              </Button>
            </DialogFooter>
          )}
        />
      </DialogContent>
    </Dialog>
  );
}
