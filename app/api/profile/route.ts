import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import db from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
interface ExistingUser extends RowDataPacket {
	id: number;
	email: string;
}
interface UserProfile extends RowDataPacket {
	id: number;
	first_name: string;
	last_name: string;
	email: string;
	created_at: string;
}

export async function GET(request: NextRequest) {
	try {
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
			);
		}

		const [users] = await db.execute<UserProfile[]>(
			`
			SELECT id, first_name, last_name, email, created_at
			FROM users
			WHERE id = ?
			LIMIT 1
			`,
			[user.id],
		);

		if (users.length === 0) {
			return NextResponse.json(
				{ message: "User not found." },
				{ status: 404 },
			);
		}

		return NextResponse.json({
			message: "Profile retrieved successfully.",
			user: users[0],
		});
	} catch (error) {
		console.error("PROFILE GET ERROR:", error);

		return NextResponse.json(
			{ message: "An unexpected error occurred." },
			{ status: 500 },
		);
	}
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

		const firstName =
			typeof body.first_name === "string"
				? body.first_name.trim()
				: "";

		const lastName =
			typeof body.last_name === "string"
				? body.last_name.trim()
				: "";

		const email =
			typeof body.email === "string"
				? body.email.trim().toLowerCase()
				: "";

		// Validate required fields
		if (!firstName || !lastName || !email) {
			return NextResponse.json(
				{ message: "All profile fields are required." },
				{ status: 400 },
			);
		}

		// Validate field lengths
		if (
			firstName.length > 100 ||
			lastName.length > 100 ||
			email.length > 255
		) {
			return NextResponse.json(
				{
					message: "One or more fields exceed the allowed length.",
				},
				{ status: 400 },
			);
		}

		// Validate email format
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

		if (!emailRegex.test(email)) {
			return NextResponse.json(
				{ message: "Please provide a valid email address." },
				{ status: 400 },
			);
		}

		// Check whether the email belongs to another account
		const [existingUsers] = await db.execute<ExistingUser[]>(
			`
			SELECT id, email
			FROM users
			WHERE email = ? AND id != ?
			LIMIT 1
			`,
			[email, user.id],
		);

		if (existingUsers.length > 0) {
			return NextResponse.json(
				{
					message: "This email address is already registered.",
				},
				{ status: 409 },
			);
		}

		// Update the user's profile
		await db.execute<ResultSetHeader>(
			`
			UPDATE users
			SET first_name = ?, last_name = ?, email = ?
			WHERE id = ?
			`,
			[firstName, lastName, email, user.id],
		);

		return NextResponse.json({
			message: "Profile updated successfully.",
			user: {
				id: user.id,
				first_name: firstName,
				last_name: lastName,
				email,
			},
		});
	} catch (error) {
		console.error("PROFILE UPDATE ERROR:", error);

		return NextResponse.json(
			{ message: "An unexpected error occurred." },
			{ status: 500 },
		);
	}
}
