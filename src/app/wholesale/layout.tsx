import { auth, signOut } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function WholesaleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userName = session.user.name ?? "ユーザー";

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <header className="bg-[var(--primary)] text-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/wholesale/dashboard" className="text-lg font-bold tracking-wide">
            Farmer Support
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm hidden sm:inline">{userName}</span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button
                type="submit"
                className="text-sm bg-[var(--primary-dark)] hover:bg-[var(--primary-light)] px-3 py-1 rounded transition-colors"
              >
                ログアウト
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <nav className="hidden md:flex flex-col w-56 bg-white border-r border-gray-200 pt-4 shrink-0">
          <SidebarLink href="/wholesale/dashboard" label="ダッシュボード" icon="📊" />
          <SidebarLink href="/wholesale/shipments" label="入荷確認" icon="📦" />
          <SidebarLink href="/wholesale/calendar" label="カレンダー" icon="📅" />
          <SidebarLink href="/wholesale/messages" label="メッセージ" icon="💬" />
        </nav>

        <main className="flex-1 p-4 md:p-6 pb-20 md:pb-6 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>

      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-50">
        <div className="flex justify-around items-center h-14">
          <MobileNavLink href="/wholesale/dashboard" label="ホーム" icon="📊" />
          <MobileNavLink href="/wholesale/shipments" label="入荷" icon="📦" />
          <MobileNavLink href="/wholesale/calendar" label="暦" icon="📅" />
          <MobileNavLink href="/wholesale/messages" label="連絡" icon="💬" />
        </div>
      </nav>
    </div>
  );
}

function SidebarLink({ href, label, icon }: { href: string; label: string; icon: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--foreground)] hover:bg-[var(--accent)] transition-colors"
    >
      <span>{icon}</span>
      <span>{label}</span>
    </Link>
  );
}

function MobileNavLink({ href, label, icon }: { href: string; label: string; icon: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center justify-center gap-0.5 text-[var(--foreground)] hover:text-[var(--primary)] transition-colors"
    >
      <span className="text-lg">{icon}</span>
      <span className="text-[10px]">{label}</span>
    </Link>
  );
}
