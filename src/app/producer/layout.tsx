import { auth, signOut } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function ProducerLayout({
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
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/producer/dashboard" className="text-lg font-bold tracking-wide">
            Farmer Support
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm">{userName}</span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button
                type="submit"
                className="text-xs bg-[var(--primary-dark)] hover:bg-[var(--primary-light)] px-2.5 py-1 rounded transition-colors"
              >
                ログアウト
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 max-w-lg mx-auto w-full px-4 py-4">
        {children}
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-50">
        <div className="max-w-lg mx-auto flex justify-around items-center h-14">
          <BottomNavLink href="/producer/dashboard" label="ホーム" icon="🏠" />
          <BottomNavLink href="/producer/report" label="出荷報告" icon="📦" />
          <BottomNavLink href="/producer/messages" label="メッセージ" icon="💬" />
        </div>
      </nav>
    </div>
  );
}

function BottomNavLink({ href, label, icon }: { href: string; label: string; icon: string }) {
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
