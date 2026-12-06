import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Leaf, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { recoveryLinkState } from "@/lib/password-recovery";
import { isStrongPassword } from "@/lib/password-rules";
import { PasswordRules } from "@/components/PasswordRules";

const ResetPassword = () => {
  const navigate = useNavigate();
  const { recovering, signOut } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"checking" | "ready" | "invalid">("checking");
  const [linkState] = useState(() => recoveryLinkState(window.location.href));

  useEffect(() => {
    let active = true;
    const validate = async () => {
      if (linkState === "error" || (linkState === "missing" && !recovering)) {
        setStatus("invalid");
        return;
      }
      try {
        // The shared client consumes hash/PKCE links during initialization.
        // Do not exchange a single-use code twice or trust URL tokens alone.
        const sessionResult = await supabase.auth.getSession();
        if (sessionResult.error || !sessionResult.data.session) {
          if (active) setStatus("invalid");
          return;
        }
        const { data, error } = await supabase.auth.getUser();
        if (active) {
          setStatus(!error && data.user ? "ready" : "invalid");
          window.history.replaceState(null, "", window.location.pathname);
        }
      } catch {
        if (active) setStatus("invalid");
      }
    };
    void validate();
    return () => { active = false; };
  }, [linkState, recovering]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || status !== "ready") return;
    if (!isStrongPassword(password)) return toast.error("A senha precisa ter 8+ caracteres, letra maiúscula, minúscula e número");
    if (password !== confirm) return toast.error("As senhas não conferem");
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await signOut();
      toast.success("Senha alterada! Entre com sua nova senha no site ou no aplicativo NutriCasa.");
      navigate("/login", { replace: true });
    } catch {
      toast.error("Não foi possível alterar a senha. Solicite um novo link e tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex justify-center">
      <div className="w-full max-w-md min-h-screen gradient-fresh p-6 flex flex-col justify-center">
        <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mb-6 shadow-glow">
          <Leaf className="w-6 h-6 text-primary-foreground" />
        </div>
        <h1 className="text-4xl font-display mb-2">Nova senha</h1>
        {status === "checking" ? (
          <div role="status" className="flex items-center gap-2 mt-6 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin" />Verificando seu link…</div>
        ) : status === "invalid" ? (
          <div className="space-y-4 mt-6">
            <p role="alert" className="text-muted-foreground">Este link é inválido, expirou ou já foi utilizado. Solicite um novo link e abra somente o e-mail mais recente.</p>
            <Button asChild className="w-full"><Link to="/login">Solicitar novo link</Link></Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 mt-6">
            <div>
              <Label htmlFor="new-password">Nova senha</Label>
              <Input id="new-password" aria-label="Nova senha" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 mt-1.5 rounded-xl bg-card" />
              <PasswordRules password={password} />
            </div>
            <div>
              <Label htmlFor="confirm-password">Confirme a nova senha</Label>
              <Input id="confirm-password" aria-label="Confirme a nova senha" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 mt-1.5 rounded-xl bg-card" />
            </div>
            <Button type="submit" size="lg" disabled={loading} className="w-full h-14 rounded-2xl gradient-primary shadow-glow">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Salvar nova senha"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
