import { requireAuth } from "@/lib/auth";

export default async function ParentLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAuth("PARENT");

  return children;
}
