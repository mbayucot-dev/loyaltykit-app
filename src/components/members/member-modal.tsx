"use client";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Spinner } from "@/components/ui/spinner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useCreateMember, useUpdateMember } from "@/hooks/members/use-members";
import { getApiErrorMessage } from "@/lib/utils";
import type { Member } from "@/types";

const schema = z.object({
  email: z.string().email("Valid email required"),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  birthDate: z.string().min(1, "Birth date is required"),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  mode: "create" | "edit";
  member?: Member;
  open: boolean;
  onClose: () => void;
}

export function MemberModal({ mode, member, open, onClose }: Props) {
  const create = useCreateMember();
  const update = useUpdateMember();
  const isPending = create.isPending || update.isPending;

  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      form.reset({
        email: member?.email ?? "",
        firstName: member?.firstName ?? "",
        lastName: member?.lastName ?? "",
        birthDate: member?.birthDate ? member.birthDate.slice(0, 10) : "",
      });
    }
  }, [open, member, form]);

  async function onSubmit(values: FormValues) {
    try {
      if (mode === "create") {
        await create.mutateAsync(values);
        toast.success("Member created");
      } else {
        await update.mutateAsync({ id: member!.id, ...values });
        toast.success("Member updated");
      }
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, `Failed to ${mode} member`));
    }
  }

  return (
    // Don't let Escape / overlay click / X close the dialog mid-save.
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && !isPending) onClose();
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (isPending) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New Member" : "Edit Member"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Add a member to the loyalty audience."
              : "Update this member’s details."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email *</FormLabel>
                  <FormControl>
                    <Input type="email" autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="birthDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Birth date *</FormLabel>
                  <FormControl>
                    <DatePicker value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Spinner className="mr-2" />}
                {mode === "create" ? "Create" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
