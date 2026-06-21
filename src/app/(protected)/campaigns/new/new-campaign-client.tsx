"use client";
import { CampaignBuilder } from "@/components/campaigns/campaign-builder";

export default function NewCampaignClient() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">New Campaign</h1>
      <CampaignBuilder />
    </div>
  );
}
