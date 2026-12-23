import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";

async function AuthGuard({ children }: { children: React.ReactNode }) {
	const cookieStore = await cookies();
	const token = cookieStore.get("token")?.value;

	if (token) {
		const user = await verifyToken(token);

		if (user) {
			redirect("/dashboard");
		}
	}

	return <>{children}</>;
}

export default function AuthLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<Suspense fallback={<div>Loading...</div>}>
			<AuthGuard>{children}</AuthGuard>
		</Suspense>
	);
}
