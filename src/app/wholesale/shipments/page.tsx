import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function ShipmentsIndexPage() {
  const session = await auth();
  if (!session?.user?.organizationId) redirect("/login");

  const crops = await prisma.crop.findMany({
    where: { organizationId: session.user.organizationId },
    include: { producerCrops: true },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">入荷確認</h1>
      <p className="text-sm text-gray-500 mb-4">品目を選択してください</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {crops.map((crop) => (
          <Link
            key={crop.id}
            href={`/wholesale/shipments/${crop.id}`}
            className="block bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md hover:border-[var(--primary-light)] transition-all"
          >
            <h2 className="text-lg font-semibold text-[var(--primary-dark)]">
              {crop.name}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              生産者: {crop.producerCrops.length}名 / 単位: {crop.unit}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
