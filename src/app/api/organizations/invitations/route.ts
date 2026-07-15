import { auth, clerkClient } from "@clerk/nextjs/server";
import { ConvexHttpClient } from "convex/browser";
import { NextResponse } from "next/server";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";

const MEMBERSHIP_LIMITS = {
  free: 3,
  pro: 21,
  enterprise: 0,
} as const;

export async function POST(request: Request) {
  const { userId, orgId, orgRole, getToken } = await auth();
  if (!userId || !orgId || orgRole !== "org:admin") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const { email } = (await request.json()) as { email?: unknown };
  if (typeof email !== "string") {
    return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const token = await getToken();
  if (!convexUrl || !token) {
    return NextResponse.json(
      { error: "Support workspace authentication is unavailable" },
      { status: 503 },
    );
  }

  const convex = new ConvexHttpClient(convexUrl);
  convex.setAuth(token);
  let reservationId: Id<"pendingAgentInvitations"> | null = null;

  try {
    reservationId = await convex.mutation(api.organizations.reserveAgentInvitation, {
      clerkOrgId: orgId,
      email,
    });

    const organization = await convex.query(api.organizations.getMyOrganization, {});
    if (!organization) throw new Error("Workspace not found");

    const clerk = await clerkClient();
    await clerk.organizations.updateOrganization(orgId, {
      maxAllowedMemberships: MEMBERSHIP_LIMITS[organization.plan],
    });
    const invitation = await clerk.organizations.createOrganizationInvitation({
      organizationId: orgId,
      inviterUserId: userId,
      emailAddress: email.trim().toLowerCase(),
      role: "org:member",
      redirectUrl: new URL("/dashboard", request.url).toString(),
    });

    await convex.mutation(api.organizations.confirmAgentInvitation, {
      reservationId,
      clerkInvitationId: invitation.id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (reservationId) {
      await convex.mutation(api.organizations.cancelAgentInvitationReservation, {
        reservationId,
      });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to send invitation" },
      { status: 400 },
    );
  }
}
