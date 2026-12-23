import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";

interface UserPassword extends RowDataPacket {
	password: string;
}

export async function PUT(request: NextRequest) {
	try {
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
			);
		}

		const body = await request.json();

		const currentPassword =
			typeof body.current_password === "string"
				? body.current_password
				: "";

		const newPassword =
			typeof body.new_password === "string"
				? body.new_password
				: "";

		const confirmPassword =
			typeof body.confirm_password === "string"
				? body.confirm_password
				: "";

		// Validate required fields
		if (!currentPassword || !newPassword || !confirmPassword) {
			return NextResponse.json(
				{ message: "All password fields are required." },
				{ status: 400 },
			);
		}

		// Validate password length
		if (newPassword.length < 8) {
			return NextResponse.json(
				{
					message: "New password must contain at least 8 characters.",
				},
				{ status: 400 },
			);
		}

		if (newPassword.length > 72) {
			return NextResponse.json(
				{
					message: "New password must not exceed 72 characters.",
				},
				{ status: 400 },
			);
		}

		// Confirm new password
		if (newPassword !== confirmPassword) {
			return NextResponse.json(
				{ message: "New passwords do not match." },
				{ status: 400 },
			);
		}

		// Retrieve the current password hash
		const [users] = await db.execute<UserPassword[]>(
			"SELECT password FROM users WHERE id = ? LIMIT 1",
			[user.id],
		);

		if (users.length === 0) {
			return NextResponse.json(
				{ message: "User not found." },
				{ status: 404 },
			);
		}

		// Verify current password
		const passwordMatches = await bcrypt.compare(
			currentPassword,
			users[0].password,
		);

		if (!passwordMatches) {
			return NextResponse.json(
				{ message: "Your current password is incorrect." },
				{ status: 400 },
			);
		}

		// Prevent reusing the current password
		const samePassword = await bcrypt.compare(
			newPassword,
			users[0].password,
		);

		if (samePassword) {
			return NextResponse.json(
				{
					message: "Your new password must be different from your current password.",
				},
				{ status: 400 },
			);
		}

		// Hash the new password
		const hashedPassword = await bcrypt.hash(newPassword, 12);

		// Update the password
		await db.execute<ResultSetHeader>(
			"UPDATE users SET password = ? WHERE id = ?",
			[hashedPassword, user.id],
		);

		return NextResponse.json({
			message: "Password changed successfully.",
		});
	} catch (error) {
		console.error("PASSWORD UPDATE ERROR:", error);

		return NextResponse.json(
			{ message: "An unexpected error occurred." },
			{ status: 500 },
		);
	}
}
