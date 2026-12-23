import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";

async function DashboardGuard({ children }: { children: React.ReactNode }) {
	const cookieStore = await cookies();
	const token = cookieStore.get("token")?.value;

	if (!token) {
		redirect("/login");
	}

	const user = await verifyToken(token);

	if (!user) {
		redirect("/login");
	}

	return <>{children}</>;
}

export default function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<Suspense fallback={<div>Loading dashboard...</div>}>
			<DashboardGuard>{children}</DashboardGuard>
		</Suspense>
	);
}
