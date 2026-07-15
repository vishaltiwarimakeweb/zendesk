import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;

  const publicPaths = [
    "/",
    "/landing",
    "/sign-in",
    "/sign-up",
    "/widget",
    "/embed",
  ];
  const protectedPaths = ["/dashboard", "/onboarding"];

  if (protectedPaths.includes(pathname)) {
    await auth.protect();
    return;
  }

  if (
    publicPaths.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    ) ||
    pathname.startsWith("/api") ||
    pathname.split("/").filter(Boolean).length === 1
  ) {
    return;
  }

  await auth.protect();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
