"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSession } from "next-auth/react";
import { Send } from "lucide-react";
import { useChatUsers, useChatThread, useSendMessage, useUnread } from "@/hooks/chat/use-chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { LoadingState } from "@/components/loading-state";
import { cn, getApiErrorMessage } from "@/lib/utils";
import { formatTime } from "@/lib/format";
import { toast } from "sonner";

const composerSchema = z.object({ message: z.string().min(1) });
type ComposerValues = z.infer<typeof composerSchema>;

export default function ChatPage() {
  const { data: session } = useSession();
  const me = session?.user?.id;

  const { data: users, isLoading } = useChatUsers();
  const { data: unread } = useUnread();
  const byUser = unread?.byUser ?? {};
  const [active, setActive] = useState<string>("");
  const thread = useChatThread(active);
  const send = useSendMessage();

  const form = useForm<ComposerValues>({
    resolver: zodResolver(composerSchema),
    defaultValues: { message: "" },
  });
  // react-hook-form's watch() isn't React-Compiler-annotated; the warning is informational.
  // eslint-disable-next-line react-hooks/incompatible-library
  const message = form.watch("message");

  const activeUser = users?.find((u) => u.id === active);
  // Pages are newest-first; flatten then reverse so the thread reads oldest → newest.
  const messages = useMemo(
    () => (thread.data?.pages.flatMap((p) => p.messages) ?? []).slice().reverse(),
    [thread.data],
  );

  // Scroll to newest on thread open + when a new message lands — but NOT when loading
  // earlier history (that changes the first message, not the last).
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastId = messages[messages.length - 1]?.id;
  useEffect(() => {
    bottomRef.current?.scrollIntoView();
  }, [active, lastId]);

  async function submit(values: ComposerValues) {
    const body = values.message.trim();
    if (!body || !active) return;
    form.reset({ message: "" });
    try {
      await send.mutateAsync({ recipientId: active, body });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to send"));
      form.reset({ message: body });
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Chat</h1>
        <p className="text-sm text-muted-foreground">
          Direct messages with your team — delivered in real time
        </p>
      </div>

      <div className="grid h-[calc(100vh-16rem)] grid-cols-1 overflow-hidden rounded-lg border md:grid-cols-[220px_1fr]">
        <aside className="overflow-y-auto border-r">
          {isLoading && (
            <div className="p-4">
              <LoadingState />
            </div>
          )}
          {users?.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">No teammates yet.</p>
          )}
          {users?.map((u) => {
            const count = byUser[u.id] ?? 0;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setActive(u.id)}
                aria-current={active === u.id ? "true" : undefined}
                className={cn(
                  "flex w-full flex-col items-start gap-0.5 border-b px-4 py-3 text-left hover:bg-muted/50",
                  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset",
                  active === u.id && "bg-muted",
                )}
              >
                <span className="flex w-full items-center justify-between gap-2 text-sm font-medium">
                  {u.name ?? u.email}
                  {count > 0 && <Badge className="px-1.5 py-0 text-[10px]">{count}</Badge>}
                </span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {u.email}{" "}
                  <Badge variant="outline" className="ml-1 px-1 py-0 text-[10px]">
                    {u.role}
                  </Badge>
                </span>
              </button>
            );
          })}
        </aside>

        <section className="flex flex-col">
          {!active ? (
            <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
              Select a teammate to start chatting.
            </div>
          ) : (
            <>
              <header className="border-b px-4 py-3 text-sm font-medium">
                {activeUser?.name ?? activeUser?.email}
              </header>
              <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-4">
                {thread.hasNextPage && (
                  <button
                    type="button"
                    onClick={() => thread.fetchNextPage()}
                    disabled={thread.isFetchingNextPage}
                    className="mx-auto flex items-center gap-1 text-xs text-muted-foreground underline hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                  >
                    {thread.isFetchingNextPage && <Spinner className="h-3 w-3" />}
                    Load earlier messages
                  </button>
                )}
                {messages.length === 0 && !thread.isLoading && (
                  <p className="text-center text-sm text-muted-foreground">
                    No messages yet. Say hi 👋
                  </p>
                )}
                {messages.map((m) => {
                  const mine = m.senderId === me;
                  return (
                    <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[70%] rounded-lg px-3 py-2 text-sm",
                          mine ? "bg-primary text-primary-foreground" : "bg-muted",
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        <p
                          className={cn(
                            "mt-1 text-[10px]",
                            mine ? "text-primary-foreground/70" : "text-muted-foreground",
                          )}
                        >
                          {formatTime(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(submit)}
                  className="flex items-center gap-2 border-t p-3"
                >
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem className="flex-1 space-y-0">
                        <FormControl>
                          <Input placeholder="Type a message…" aria-label="Message" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!message.trim() || send.isPending}
                    aria-label="Send"
                  >
                    {send.isPending ? <Spinner /> : <Send className="h-4 w-4" />}
                  </Button>
                </form>
              </Form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
