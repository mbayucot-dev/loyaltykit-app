import { describe, it, expect } from "vitest";
import { CAMPAIGN_TRANSITIONS, STATUS_LABELS, type CampaignStatus } from "./index";

const ALL: CampaignStatus[] = ["DRAFT", "ACTIVE", "PAUSED", "ENDED"];
const canTransition = (from: CampaignStatus, to: CampaignStatus) =>
  CAMPAIGN_TRANSITIONS[from].includes(to);

describe("campaign state machine", () => {
  it("allows only the documented forward transitions", () => {
    expect(canTransition("DRAFT", "ACTIVE")).toBe(true);
    expect(canTransition("ACTIVE", "PAUSED")).toBe(true);
    expect(canTransition("ACTIVE", "ENDED")).toBe(true);
    expect(canTransition("PAUSED", "ACTIVE")).toBe(true);
    expect(canTransition("PAUSED", "ENDED")).toBe(true);
  });

  it("blocks transitions that skip or reverse the lifecycle", () => {
    expect(canTransition("DRAFT", "PAUSED")).toBe(false); // can't pause before activating
    expect(canTransition("DRAFT", "ENDED")).toBe(false);
    expect(canTransition("ACTIVE", "DRAFT")).toBe(false); // no going back to draft
    expect(canTransition("PAUSED", "DRAFT")).toBe(false);
  });

  it("treats ENDED as terminal", () => {
    expect(CAMPAIGN_TRANSITIONS.ENDED).toEqual([]);
    for (const to of ALL) expect(canTransition("ENDED", to)).toBe(false);
  });

  it("never allows a self-transition", () => {
    for (const s of ALL) expect(canTransition(s, s)).toBe(false);
  });

  it("only targets known statuses", () => {
    for (const from of ALL) {
      for (const to of CAMPAIGN_TRANSITIONS[from]) {
        expect(ALL).toContain(to);
      }
    }
  });

  it("has a human label for every status", () => {
    for (const s of ALL) expect(STATUS_LABELS[s]).toBeTruthy();
  });
});
