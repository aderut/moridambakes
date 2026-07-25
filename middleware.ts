import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;
    const auth = req.cookies.get("admin_auth")?.value;
    const isAuthed = auth === "1";

    // Protect admin pages (except the login page itself)
    if (pathname.startsWith("/admin") && !pathname.startsWith("/api") && pathname !== "/admin/login") {
        if (!isAuthed) {
            const url = req.nextUrl.clone();
            url.pathname = "/admin/login";
            return NextResponse.redirect(url);
        }
    }

    // ✅ Protect every /api/admin/* route too — this was the gap. Before
    // this, anyone who knew the URL (e.g. /api/admin/orders) could call
    // it directly and get real customer data with no login at all, even
    // though the admin *pages* were protected.
    // /api/admin/login is excluded since that's how the cookie is issued
    // in the first place. /api/admin/logout is excluded since clearing a
    // cookie you don't have is harmless.
    if (
        pathname.startsWith("/api/admin") &&
        pathname !== "/api/admin/login" &&
        pathname !== "/api/admin/logout"
    ) {
        if (!isAuthed) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/admin/:path*", "/api/admin/:path*"],
};
