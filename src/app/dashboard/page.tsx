import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";

export const instant = false;

export default async function DashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  return (
    <main className="p-8 space-y-2">
      <h1 className="text-2xl font-bold">Welcome, {session.user.name}</h1>
      <p className="text-sm text-gray-500">Signed in as {session.user.email}</p>
      <SignOutButton />
    </main>
  );
}