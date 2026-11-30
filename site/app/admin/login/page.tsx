import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getCurrentUser } from "@/lib/auth";

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user?.role === "admin") redirect("/admin");
  return (
    <div>
      <h1 className="mb-8 text-[36px]">Admin sign in</h1>
      <AdminLoginForm />
    </div>
  );
}
