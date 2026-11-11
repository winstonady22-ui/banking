"use server";

import { ID } from "node-appwrite";
import { createAdminClient, createAuthClient, createSessionClient } from "./appwrite";
import { cookies } from "next/headers";

import { parseStringify } from "../utils";

async function setSessionCookie(secret: string, expire: string) {
  (await cookies()).set("appwrite-session", secret, {
    path: "/",
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expire),
  });
}

export const Signin = async ({ email, password }: LoginUser) => {
  let stage = "creating the Appwrite session";

  try {
    const { account } = await createAuthClient();
    const session = await account.createEmailPasswordSession({
      email,
      password,
    });

    if (!session.secret) {
      throw new Error(
        "Appwrite did not return a session secret. Check that the API key has the sessions.write scope."
      );
    }

    stage = "saving the session cookie";
    await setSessionCookie(session.secret, session.expire);

    return {
      success: true,
      message: "Signed in successfully.",
    };
  } catch (error) {
    console.error(
      `SIGN-IN ERROR while ${stage}:`,
      error instanceof Error ? error.message : "Unknown Appwrite error."
    );

    return {
      success: false,
      message:
        process.env.NODE_ENV === "development" && error instanceof Error
          ? `Sign-in failed while ${stage}: ${error.message}`
          : "Unable to sign in. Check your email and password, then try again.",
    };
  }
};

export const Signup = async (userData: SignUpParams) => {
  const { email, password, firstName, lastName } = userData;

  try {
    const { user } = await createAdminClient();
    const newUser = await user.create(
      ID.unique(),
      email,
      undefined,
      password,
      `${firstName} ${lastName}`
    );

    const { account } = await createAuthClient();
    const session = await account.createEmailPasswordSession({
      email,
      password,
    });

    if (!session.secret) {
      throw new Error(
        "Appwrite did not return a session secret. Check that the API key has the sessions.write scope."
      );
    }

    await setSessionCookie(session.secret, session.expire);

    return {
      success: true,
      message: "Account created successfully!",
      user: parseStringify(newUser),
    };
  } catch (error) {
    console.error("SIGNUP ERROR:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Signup failed. Please try again.",
    };
  }
}

export async function getLoggedInUser() {
  try {
    const { account } = await createSessionClient();
    return await account.get();
  } catch {
    return null;
  }
}

export const logoutAccount = async () => {
  const cookieStore = await cookies();
  const sessionSecret = cookieStore.get("appwrite-session")?.value;

  if (sessionSecret) {
    try {
      const { account } = await createSessionClient(sessionSecret);
      await account.deleteSession("current");
    } catch (error) {
      console.error(
        "APPWRITE SESSION REVOCATION ERROR:",
        error instanceof Error ? error.message : "Unknown Appwrite error."
      );
    }
  }

  cookieStore.delete("appwrite-session");
  return true;
}
