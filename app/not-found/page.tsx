import Link from "next/link";

export default function NotFound() {
	return (
		<main
			style={{
				minHeight: "100vh",
				display: "flex",
				flexDirection: "column",
				justifyContent: "center",
				alignItems: "center",
				padding: "2rem",
				background: "#ffffff",
				color: "#000000",
				textAlign: "center",
			}}
		>
			<h1 style={{ fontSize: "6rem", fontWeight: 700 }}>404</h1>

			<h2 style={{ fontSize: "1.8rem", marginBottom: "1rem" }}>
				Page Not Found
			</h2>

			<p style={{ marginBottom: "2rem" }}>
				The page you are looking for does not exist or may have
				been moved.
			</p>

			<Link
				href="/dashboard"
				style={{
					padding: "0.9rem 1.5rem",
					background: "#000000",
					color: "#ffffff",
					textDecoration: "none",
					border: "1px solid #000000",
					fontWeight: 600,
				}}
			>
				Return to Dashboard
			</Link>
		</main>
	);
}
