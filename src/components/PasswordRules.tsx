import { Check, Circle } from "lucide-react";
import { PASSWORD_RULES } from "@/lib/password-rules";

export const PasswordRules = ({ password }: { password: string }) => (
  <ul className="mt-2 space-y-1" aria-label="Regras da senha">
    {PASSWORD_RULES.map(r => {
      const ok = r.test(password);
      return (
        <li key={r.id} className={`flex items-center gap-1.5 text-xs ${ok ? "text-success" : "text-muted-foreground"}`}>
          {ok ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3 h-3" />} {r.label}
        </li>
      );
    })}
  </ul>
);
