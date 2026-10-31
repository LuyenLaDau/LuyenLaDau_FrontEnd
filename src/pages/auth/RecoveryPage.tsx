import PasswordRecoveryPage from "./PasswordRecoveryPage";
import VerifyEmailPage from "./VerifyEmailPage";

export default function RecoveryPage({ mode }: { mode: "forgot" | "reset" | "verify" }) {
  return mode === "verify" ? <VerifyEmailPage /> : <PasswordRecoveryPage key={mode} mode={mode} />;
}
