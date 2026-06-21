"use client";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Users } from "lucide-react";
import { useRewards } from "@/hooks/rewards/use-rewards";
import {
  useCreateCampaign,
  useUpdateCampaign,
  usePreviewAudience,
  type CampaignInput,
} from "@/hooks/campaigns/use-campaigns";
import { useDebounce } from "@/hooks/use-debounce";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Badge } from "@/components/ui/badge";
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
import { getApiErrorMessage } from "@/lib/utils";
import { MONTHS, type Campaign, type CampaignFrequency } from "@/types";

const numOrNull = (v: string) => (v === "" ? null : Number(v));

const schema = z
  .object({
    name: z.string().min(1, "Campaign name is required"),
    frequency: z.enum(["ONCE", "MONTHLY", "YEARLY"]),
    minAge: z.number().nullable(),
    maxAge: z.number().nullable(),
    birthMonth: z.number().nullable(),
    startsAt: z.string().min(1, "Start date is required"),
    endsAt: z.string().min(1, "End date is required"),
    rewardIds: z.array(z.string()).min(1, "Select at least one reward"),
  })
  .refine((v) => !v.startsAt || !v.endsAt || v.startsAt <= v.endsAt, {
    path: ["endsAt"],
    message: "End date must be on or after the start date",
  });
type FormValues = z.infer<typeof schema>;

export function CampaignBuilder({ campaign }: { campaign?: Campaign }) {
  const router = useRouter();
  const { data: rewards } = useRewards({ limit: 100 });
  const create = useCreateCampaign();
  const update = useUpdateCampaign();
  const isPending = create.isPending || update.isPending;
  const isEdit = !!campaign;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: campaign?.name ?? "",
      frequency: (campaign?.frequency ?? "ONCE") as CampaignFrequency,
      minAge: campaign?.minAge ?? null,
      maxAge: campaign?.maxAge ?? null,
      birthMonth: campaign?.birthMonth ?? null,
      startsAt: campaign?.startsAt?.slice(0, 10) ?? "",
      endsAt: campaign?.endsAt?.slice(0, 10) ?? "",
      rewardIds: campaign?.rewards.map((r) => r.reward.id) ?? [],
    },
  });

  // react-hook-form's watch() isn't React-Compiler-annotated; the warning is informational.
  // eslint-disable-next-line react-hooks/incompatible-library
  const [minAge, maxAge, birthMonth, rewardIds] = form.watch([
    "minAge",
    "maxAge",
    "birthMonth",
    "rewardIds",
  ]);

  // Debounced live audience preview.
  const filter = useMemo(() => ({ minAge, maxAge, birthMonth }), [minAge, maxAge, birthMonth]);
  const debouncedFilter = useDebounce(filter, 300);
  const preview = usePreviewAudience(debouncedFilter);

  // Keep the rewards field in sync if validation already ran, then drop the error.
  function toggleReward(id: string) {
    const next = rewardIds.includes(id) ? rewardIds.filter((x) => x !== id) : [...rewardIds, id];
    form.setValue("rewardIds", next, { shouldValidate: form.formState.isSubmitted });
  }

  async function onSubmit(values: FormValues) {
    const payload: CampaignInput = {
      name: values.name,
      frequency: values.frequency,
      minAge: values.minAge,
      maxAge: values.maxAge,
      birthMonth: values.birthMonth,
      startsAt: values.startsAt,
      endsAt: values.endsAt,
      rewardIds: values.rewardIds,
    };
    try {
      if (isEdit) {
        await update.mutateAsync({ id: campaign!.id, version: campaign!.version, ...payload });
        toast.success("Campaign updated");
      } else {
        await create.mutateAsync(payload);
        toast.success("Campaign created");
      }
      router.push("/campaigns");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save campaign"));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Campaign name *</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. June Birthday Treat" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="frequency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Frequency *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="ONCE">Once</SelectItem>
                      <SelectItem value="MONTHLY">Monthly</SelectItem>
                      <SelectItem value="YEARLY">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="birthMonth"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Birth month</FormLabel>
                  {/* Radix forbids an empty-string item value; use "ANY"↔null as the sentinel. */}
                  <Select
                    value={field.value == null ? "ANY" : String(field.value)}
                    onValueChange={(v) => field.onChange(v === "ANY" ? null : Number(v))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Any" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="ANY">Any</SelectItem>
                      {MONTHS.map((m, i) => (
                        <SelectItem key={m} value={String(i + 1)}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="minAge"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Min age</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="Any"
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(numOrNull(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="maxAge"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max age</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="Any"
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(numOrNull(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="startsAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Starts *</FormLabel>
                  <FormControl>
                    <DatePicker
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Start date"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="endsAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ends *</FormLabel>
                  <FormControl>
                    <DatePicker
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="End date"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="rewardIds"
            render={() => (
              <FormItem>
                <FormLabel>Rewards *</FormLabel>
                <div className="space-y-2 rounded-md border p-3">
                  {!rewards?.data.length && (
                    <p className="text-sm text-muted-foreground">
                      No rewards yet — create one first.
                    </p>
                  )}
                  {rewards?.data.map((r) => (
                    <label key={r.id} className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox
                        checked={rewardIds.includes(r.id)}
                        onChange={() => toggleReward(r.id)}
                      />
                      <span>{r.name}</span>
                      <Badge variant="secondary" className="ml-auto">
                        {r.type}
                      </Badge>
                    </label>
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex gap-2">
            <Button type="submit" disabled={isPending}>
              {isPending && <Spinner className="mr-2" />}
              {isEdit ? "Save changes" : "Create campaign"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/campaigns")}
              disabled={isPending}
            >
              Cancel
            </Button>
          </div>
        </div>

        {/* Live audience preview */}
        <div className="h-fit rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Users className="h-4 w-4" /> Audience preview
          </div>
          <p className="mt-3 text-3xl font-bold">
            {preview.isLoading ? "…" : (preview.data?.count ?? 0)}
          </p>
          <p className="text-xs text-muted-foreground">members match these filters</p>
          {!!preview.data?.sample.length && (
            <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
              {preview.data.sample.map((m) => (
                <li key={m.id}>{[m.firstName, m.lastName].filter(Boolean).join(" ") || m.email}</li>
              ))}
              {preview.data.count > preview.data.sample.length && (
                <li className="text-xs">
                  …and {preview.data.count - preview.data.sample.length} more
                </li>
              )}
            </ul>
          )}
        </div>
      </form>
    </Form>
  );
}
