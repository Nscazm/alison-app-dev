import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { generateToken } from "@/lib/auth";
import type { RowDataPacket } from "mysql2";

interface User extends RowDataPacket {
	id: number;
	first_name: string;
	last_name: string;
	email: string;
	password: string;
}

export async function POST(request: NextRequest) {
	try {
		const body = await request.json();

		const { email, password } = body;

		if (!email || !password) {
			return NextResponse.json(
				{
					success: false,
					message: "Email and password are required.",
				},
				{ status: 400 },
			);
		}

		const normalizedEmail = String(email).trim().toLowerCase();

		// Find user
		const [users] = await db.execute<User[]>(
			`SELECT id, first_name, last_name, email, password
                FROM users
                WHERE email = ?`,
			[normalizedEmail],
		);

		if (users.length === 0) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid email or password.",
				},
				{ status: 401 },
			);
		}

		const user = users[0];

		// Verify password
		const passwordMatch = await bcrypt.compare(password, user.password);

		if (!passwordMatch) {
			return NextResponse.json(
				{
					success: false,
					message: "Invalid email or password.",
				},
				{ status: 401 },
			);
		}

		// Generate JWT
		const token = await generateToken(user.id);

		const response = NextResponse.json({
			success: true,
			message: "Login successful.",
			user: {
				id: user.id,
				first_name: user.first_name,
				last_name: user.last_name,
				email: user.email,
			},
		});

		// Store JWT in HTTP-only cookie
		response.cookies.set("token", token, {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "lax",
			path: "/",
			maxAge: 60 * 60 * 24 * 7,
		});

		return response;
	} catch (error) {
		console.error("Login error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Something went wrong during login.",
			},
			{ status: 500 },
		);
	}
}
