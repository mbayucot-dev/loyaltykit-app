import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";

// Both wrappers just mount a hook and render nothing; assert the hook fires and the DOM is empty.
const useRealtime = vi.fn();
vi.mock("@/hooks/use-realtime", () => ({ useRealtime: () => useRealtime() }));
const useSessionGuard = vi.fn();
vi.mock("@/hooks/use-session-guard", () => ({ useSessionGuard: () => useSessionGuard() }));

import { ChatRealtime } from "@/components/chat/chat-realtime";
import { SessionGuard } from "./session-guard";

beforeEach(() => vi.clearAllMocks());

describe("realtime/session wrappers", () => {
  it("ChatRealtime mounts the realtime socket and renders nothing", () => {
    const { container } = render(<ChatRealtime />);
    expect(useRealtime).toHaveBeenCalledOnce();
    expect(container).toBeEmptyDOMElement();
  });

  it("SessionGuard mounts the session guard and renders nothing", () => {
    const { container } = render(<SessionGuard />);
    expect(useSessionGuard).toHaveBeenCalledOnce();
    expect(container).toBeEmptyDOMElement();
  });
});
