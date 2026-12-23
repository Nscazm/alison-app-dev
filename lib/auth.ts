import { SignJWT, jwtVerify } from "jose";
import { NextRequest } from "next/server";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
	throw new Error("JWT_SECRET is not configured.");
}

const secret = new TextEncoder().encode(JWT_SECRET);

export async function generateToken(userId: number) {
	return await new SignJWT({ userId })
		.setProtectedHeader({ alg: "HS256" })
		.setIssuedAt()
		.setExpirationTime("7d")
		.sign(secret);
}

export async function getAuthenticatedUser(request: NextRequest) {
	try {
		const token = request.cookies.get("token")?.value;

		if (!token) {
			return null;
		}

		const { payload } = await jwtVerify(token, secret);

		if (typeof payload.userId !== "number") {
			return null;
		}

		return {
			id: payload.userId,
		};
	} catch {
		return null;
	}
}

export async function verifyToken(token: string) {
	try {
		const { payload } = await jwtVerify(token, secret);

		if (typeof payload.userId !== "number") {
			return null;
		}

		return {
			id: payload.userId,
		};
	} catch {
		return null;
	}
}
