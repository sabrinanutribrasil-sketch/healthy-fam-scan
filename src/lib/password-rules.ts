export const PASSWORD_RULES = [
  { id: "length", label: "Mínimo de 8 caracteres", test: (p: string) => p.length >= 8 },
  { id: "upper", label: "Uma letra maiúscula", test: (p: string) => /[A-ZÀ-Ý]/.test(p) },
  { id: "lower", label: "Uma letra minúscula", test: (p: string) => /[a-zß-ÿ]/.test(p) },
  { id: "number", label: "Um número", test: (p: string) => /\d/.test(p) },
] as const;

export const passwordIssues = (p: string) => PASSWORD_RULES.filter(r => !r.test(p));
export const isStrongPassword = (p: string) => p.length <= 72 && passwordIssues(p).length === 0;
