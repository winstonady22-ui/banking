"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logoutAccount } from "@/lib/actions/user.actions";

const Footer = ({ user, type = "mobile" }: FooterProps) => {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const firstName =
    typeof user?.firstName === "string" ? user.firstName.trim() : "";
  const initial = firstName.charAt(0).toUpperCase() || "?";

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logoutAccount();
    } catch (error) {
      console.error("LOGOUT ERROR:", error);
    } finally {
      router.replace("/sign-in");
    }
  };

  return (
    <footer className="footer">
      <div
        className={type === "mobile" ? "footer_name-mobile" : "footer_name"}
        role="img"
        aria-label={`${firstName || "User"} profile`}
      >
        <span className="text-xl font-bold text-gray-700">{initial}</span>
      </div>

      <div className={type === "mobile" ? "footer_email-mobile" : "footer_email"}>
        <p className="truncate text-14 font-semibold text-gray-700">
          {firstName || "Guest"}
        </p>
        <p className="truncate text-14 font-normal text-gray-500">
          {user?.email || ""}
        </p>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoggingOut}
        aria-label="Sign out"
        className="relative ml-auto size-4 shrink-0 cursor-pointer disabled:cursor-wait disabled:opacity-50"
      >
      <Image
          src="/icons/logout.svg"
          fill
          alt=""
          className="object-contain"
      />
      </button>
    </footer>
  )
}

export default Footer