import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { ConvexHttpClient } from "convex/browser";
import { NextRequest, NextResponse } from "next/server";
import { api } from "../../../../../convex/_generated/api";

function memberName(firstName: string | null, lastName: string | null) {
  const name = `${firstName ?? ""} ${lastName ?? ""}`.trim();
  return name || undefined;
}

export async function POST(request: NextRequest) {
  try {
    const event = await verifyWebhook(request);
    if (
      event.type !== "organizationMembership.created" &&
      event.type !== "organizationMembership.updated" &&
      event.type !== "organizationMembership.deleted"
    ) {
      return NextResponse.json({ ok: true });
    }

    const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
    const secret = process.env.CONVEX_WEBHOOK_SYNC_SECRET;
    if (!convexUrl || !secret) {
      throw new Error("Webhook sync is not configured");
    }

    const member = event.data;
    const userData = member.public_user_data;
    if (!userData?.user_id) {
      throw new Error("Webhook did not include member identity");
    }

    const convex = new ConvexHttpClient(convexUrl);
    await convex.mutation(api.organizations.syncMembershipFromWebhook, {
      secret,
      clerkOrgId: member.organization.id,
      clerkUserId: userData.user_id,
      email: userData.identifier || undefined,
      name: memberName(userData.first_name, userData.last_name),
      role: member.role === "org:admin" ? "manager" : "agent",
      event: event.type === "organizationMembership.deleted" ? "deleted" : "created",
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Clerk webhook processing failed", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 400 });
  }
}
