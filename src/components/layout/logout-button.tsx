"use client";

export function LogoutButton({
  redirectTo = "/",
}: {
  redirectTo?: string;
}) {
  return (
    <button
      type="button"
      className="rounded-full border border-white/20 px-3 py-1.5 hover:bg-white/10"
      onClick={async () => {
        await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "logout" }),
        });
        window.location.href = redirectTo;
      }}
    >
      Sign out
    </button>
  );
}
