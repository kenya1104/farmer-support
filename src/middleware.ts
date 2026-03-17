import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // 公開ページ
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/api")
  ) {
    return NextResponse.next();
  }

  // 未認証
  if (!req.auth) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const role = req.auth.user?.role;

  // 卸ページへの生産者アクセスをブロック
  if (pathname.startsWith("/wholesale") && role !== "wholesale") {
    return NextResponse.redirect(new URL("/producer/dashboard", req.url));
  }

  // 生産者ページへの卸アクセスをブロック
  if (pathname.startsWith("/producer") && role !== "producer") {
    return NextResponse.redirect(new URL("/wholesale/dashboard", req.url));
  }

  // ルートにアクセスした場合、ロールに応じてリダイレクト
  if (pathname === "/") {
    if (role === "wholesale") {
      return NextResponse.redirect(new URL("/wholesale/dashboard", req.url));
    }
    return NextResponse.redirect(new URL("/producer/dashboard", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|uploads).*)",
  ],
};
