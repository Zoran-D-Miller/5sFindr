import { AuthForm } from "@/components/auth/AuthForm";
import { PRELAUNCH } from "@/lib/flags";
import { getAuthSettings } from "@/lib/authSettings";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string; error?: string };
}) {
  return <AuthForm mode="login" next={searchParams.next} allowNew={!PRELAUNCH && (await getAuthSettings()).google} notice={searchParams.error} />;
}
