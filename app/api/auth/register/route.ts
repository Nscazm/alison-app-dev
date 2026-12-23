import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export async function POST(request: NextRequest) {
	try {
		const body = await request.json();

		const { firstName, lastName, email, password } = body;

		// Validate required fields
		if (!firstName || !lastName || !email || !password) {
			return NextResponse.json(
				{
					success: false,
					message: "All fields are required.",
				},
				{ status: 400 },
			);
		}

		// Validate email format
		const normalizedEmail = String(email).trim().toLowerCase();

		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid email address.",
				},
				{ status: 400 },
			);
		}

		// Validate password length
		if (typeof password !== "string" || password.length < 8) {
			return NextResponse.json(
				{
					success: false,
					message: "Password must be at least 8 characters.",
				},
				{ status: 400 },
			);
		}

		interface ExistingUser extends RowDataPacket {
			id: number;
		}

		const [existingUsers] = await db.execute<ExistingUser[]>(
			"SELECT id FROM users WHERE email = ?",
			[normalizedEmail],
		);

		if (existingUsers.length > 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Email is already registered.",
				},
				{ status: 409 },
			);
		}

		// Hash password
		const hashedPassword = await bcrypt.hash(password, 12);

		// Insert user into database
		const [result] = await db.execute<ResultSetHeader>(
			`INSERT INTO users
                (first_name, last_name, email, password)
                VALUES (?, ?, ?, ?)`,
			[
				String(firstName).trim(),
				String(lastName).trim(),
				normalizedEmail,
				hashedPassword,
			],
		);
		return NextResponse.json(
			{
				success: true,
				message: "Account created successfully.",
				user: {
					id: result.insertId,
					first_name: String(firstName).trim(),
					last_name: String(lastName).trim(),
					email: normalizedEmail,
				},
			},
			{ status: 201 },
		);
	} catch (error) {
		console.error("Registration error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Something went wrong during registration.",
			},
			{ status: 500 },
		);
	}
}
