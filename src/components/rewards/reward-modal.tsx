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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateReward, useUpdateReward } from "@/hooks/rewards/use-rewards";
import { getApiErrorMessage } from "@/lib/utils";
import type { Reward } from "@/types";

const schema = z
  .object({
    name: z.string().min(1, "Name is required").max(200),
    type: z.enum(["VOUCHER", "POINTS"]),
    pointsValue: z.coerce.number().int().positive().optional(),
    voucherValue: z.string().max(200).optional(),
    merchant: z.string().max(200).optional(),
    validFrom: z.string().min(1, "Required"),
    validTo: z.string().min(1, "Required"),
  })
  .superRefine((v, ctx) => {
    if (v.type === "POINTS" && !v.pointsValue)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pointsValue"],
        message: "Points value required",
      });
    if (v.type === "VOUCHER" && !v.voucherValue)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["voucherValue"],
        message: "Voucher value required",
      });
  });
type FormValues = z.infer<typeof schema>;

interface Props {
  mode: "create" | "edit";
  reward?: Reward;
  open: boolean;
  onClose: () => void;
}

export function RewardModal({ mode, reward, open, onClose }: Props) {
  const create = useCreateReward();
  const update = useUpdateReward();
  const isPending = create.isPending || update.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: "POINTS" },
  });
  // react-hook-form's watch() isn't React-Compiler-annotated; the warning is informational.
  // eslint-disable-next-line react-hooks/incompatible-library
  const type = form.watch("type");

  useEffect(() => {
    if (open) {
      form.reset({
        name: reward?.name ?? "",
        type: reward?.type ?? "POINTS",
        pointsValue: reward?.pointsValue ?? undefined,
        voucherValue: reward?.voucherValue ?? "",
        merchant: reward?.merchant ?? "",
        validFrom: reward?.validFrom?.slice(0, 10) ?? "",
        validTo: reward?.validTo?.slice(0, 10) ?? "",
      });
    }
  }, [open, reward, form]);

  async function onSubmit(values: FormValues) {
    try {
      if (mode === "create") {
        await create.mutateAsync(values);
        toast.success("Reward created");
      } else {
        // type is immutable on edit
        const { type: _t, ...rest } = values;
        await update.mutateAsync({ id: reward!.id, version: reward!.version, ...rest });
        toast.success("Reward updated");
      }
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, `Failed to ${mode} reward`));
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
          <DialogTitle>{mode === "create" ? "New Reward" : "Edit Reward"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Create a voucher or points reward a campaign can grant."
              : "Update this reward’s details."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name *</FormLabel>
                  <FormControl>
                    <Input autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type *</FormLabel>
                  {/* type is immutable on edit */}
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={mode === "edit"}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="POINTS">Points</SelectItem>
                      <SelectItem value="VOUCHER">Voucher</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {type === "POINTS" ? (
              <FormField
                control={form.control}
                name="pointsValue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Points value *</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <FormField
                control={form.control}
                name="voucherValue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Voucher value *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. $10 off" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="merchant"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Merchant</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="validFrom"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valid from *</FormLabel>
                    <FormControl>
                      <DatePicker value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="validTo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valid to *</FormLabel>
                    <FormControl>
                      <DatePicker value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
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
