import { createClient } from "npm:@supabase/supabase-js@2";
import { planSchema, validateInput, validatePlan, type Preferences, type MealPlan } from "../_shared/meal-plan.ts";
import { mergeShoppingState } from "../_shared/shopping-state.ts";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });


function strictSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strictSchema);
  if (value && typeof value === "object") {
    const obj = Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, strictSchema(entry)]));
    if (obj.type === "object") obj.additionalProperties = false;
    return obj;
  }
  return value;
}

async function generateAIPlan(pantry: { name: string; quantity: string }[], prefs: Preferences): Promise<MealPlan> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) throw new Error("OPENAI_API_KEY não configurada.");

  const pantryList = pantry.map(p => `${p.name} (${p.quantity})`).join(", ");
  const mealSlots = prefs.meals.join(", ");
  const prompt = `Você é uma nutricionista brasileira criando um cardápio semanal para uma família de ${prefs.people} pessoas.

Despensa atual: ${pantryList}.
Orçamento semanal: R$ ${prefs.budget}.
Tempo máximo por refeição: ${prefs.minutes} minutos.
Dieta: ${prefs.diet}.
Alergias/restrições: ${prefs.allergies || "nenhuma"}.
Preferências a evitar: ${prefs.dislikes || "nenhuma"}.
Refeições por dia: ${mealSlots}.

Gere um cardápio para os 7 dias (Segunda a Domingo), cada dia com as refeições solicitadas. Para cada refeição inclua: título, tempo de preparo em minutos (até ${prefs.minutes}), ingredientes com quantidade e se estão disponíveis na despensa (available: true/false), e modo de preparo passo a passo.

Inclua uma lista de compras para itens faltantes, dicas práticas (até 5), e custo estimado total.

Marque "available: true" apenas se o ingrediente está literalmente na despensa. Seja criativa, variada e respeite TODAS as restrições alimentares.`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "Você é uma nutricionista brasileira especializada em planejamento alimentar familiar. Responda sempre em português brasileiro." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_schema", json_schema: { name: "meal_plan", schema: strictSchema(planSchema), strict: true } },
      temperature: 0.7,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("OpenAI error", response.status, errText);
    throw new Error("A IA não conseguiu gerar o cardápio agora. Tente novamente.");
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("A IA retornou uma resposta vazia. Tente novamente.");

  let parsed: unknown;
  try { parsed = JSON.parse(content); } catch { throw new Error("A IA retornou um formato inválido. Tente novamente."); }

  return validatePlan(parsed, prefs);
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Método inválido." }, 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Entre na sua conta para continuar." }, 401);
  try {
    const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !key) return json({ error: "Serviço indisponível." }, 503);
    const db = createClient(url, key, { global: { headers: { Authorization: authorization } } });
    const { data: auth, error: authError } = await db.auth.getUser();
    if (authError || !auth.user) return json({ error: "Entre novamente na sua conta." }, 401);
    const { data: profile } = await db.from("profiles").select("family_id").eq("id", auth.user.id).single();
    if (!profile?.family_id) return json({ error: "Sua conta precisa estar vinculada a uma família." }, 403);
    const { data: dbMembers, error: membersError } = await db.from("family_members")
      .select("display_name, dietary_restrictions, allergies, nutrition_goals")
      .eq("family_id", profile.family_id);
    if (membersError) throw new Error("Não foi possível consultar as restrições da família.");
    const members = Array.isArray(dbMembers) ? dbMembers as { display_name: string; dietary_restrictions: string[]; allergies: string[]; nutrition_goals: string | null }[] : [];
    const memberRestrictions = [...new Set(members.flatMap(m => (m.dietary_restrictions ?? []).map(r => r.toLowerCase())))];
    const memberAllergies = [...new Set(members.flatMap(m => (m.allergies ?? []).map(a => a.toLowerCase())))];
    const memberGoals = members.map(m => m.nutrition_goals).filter(Boolean) as string[];
    if (Number(req.headers.get("content-length")) > 30000) return json({ error: "Dados muito extensos." }, 413);
    const raw = await req.text();
    if (raw.length > 30000) return json({ error: "Dados muito extensos." }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: "Dados inválidos." }, 400); }
    const { data: existing, error: loadError } = await db.from("family_meal_planning").select("*").eq("family_id", profile.family_id).maybeSingle();
    if (loadError) throw new Error("Não foi possível abrir o cardápio.");
    if (body.action === "load") return json({ state: existing, members: { list: members, restrictions: memberRestrictions, allergies: memberAllergies, goals: memberGoals } });
    if (body.action === "shopping") {
      let state;
      try { state = mergeShoppingState(existing?.smart_shopping_state, body.state); }
      catch (e) { return json({ error: e instanceof Error ? e.message : "Lista inválida." }, 400); }
      const { error } = await db.from("family_meal_planning").upsert({ family_id: profile.family_id, smart_shopping_state: state });
      if (error) throw new Error("Não foi possível salvar a lista inteligente.");
      return json({ ok: true });
    }
    if (body.action === "check") {
      if (!Array.isArray(body.checked_items) || body.checked_items.length > 150 || body.checked_items.some((v: unknown) => typeof v !== "string" || v.length > 200)) return json({ error: "Lista inválida." }, 400);
      const { error } = await db.from("family_meal_planning").update({ checked_items: body.checked_items }).eq("family_id", profile.family_id);
      if (error) throw new Error("Não foi possível salvar a lista.");
      return json({ ok: true });
    }
    if (body.action !== "save" && body.action !== "generate") return json({ error: "Ação inválida." }, 400);
    try { validateInput(body.pantry, body.preferences); } catch (e) { return json({ error: (e as Error).message }, 400); }
    const { pantry } = body;
    // Merge member-derived restrictions/allergies into preferences for plan generation
    const userAllergies = String(body.preferences.allergies ?? "").trim();
    const mergedAllergies = [...new Set([
      ...userAllergies.split(/[,;\n]/).map(s => s.trim()).filter(s => s && s.toLowerCase() !== "nenhuma" && s.toLowerCase() !== "nenhum"),
      ...memberAllergies,
      ...memberRestrictions,
    ])];
    const userDislikes = String(body.preferences.dislikes ?? "").trim();
    const mergedDislikes = [...new Set([
      ...userDislikes.split(/[,;\n]/).map(s => s.trim()).filter(s => s),
      ...memberGoals,
    ])];
    const preferences = { ...body.preferences, allergies: mergedAllergies.join(", "), dislikes: mergedDislikes.join(", ") };
    if (body.action === "save") {
      const { error } = await db.from("family_meal_planning").upsert({ family_id: profile.family_id, pantry, preferences: body.preferences });
      if (error) throw new Error("Não foi possível salvar as preferências.");
      return json({ ok: true });
    }
    if (existing?.generated_at && Date.now() - new Date(existing.generated_at).getTime() < 30000) return json({ error: "Aguarde alguns segundos antes de gerar novamente." }, 429);

    // Never save a canned menu as if the AI had produced it: a plan that ignores
    // the family's allergies must surface as a failure, not as a result.
    let plan: MealPlan;
    try {
      plan = await generateAIPlan(pantry, preferences);
    } catch (aiErr) {
      console.error("AI plan generation failed:", aiErr instanceof Error ? aiErr.message : "unknown");
      return json({ error: "Não foi possível gerar o cardápio agora. Tente novamente em alguns instantes." }, 503);
    }
    const generated_at = new Date().toISOString();
    const { error } = await db.from("family_meal_planning").upsert({ family_id: profile.family_id, pantry, preferences: body.preferences, plan, generated_at, checked_items: [] });
    if (error) throw new Error("O cardápio não pôde ser salvo. Tente novamente.");
    return json({ plan, generated_at });
  } catch (e) {
    console.error("meal-planner failed", e instanceof Error ? e.name : "unknown");
    return json({ error: e instanceof Error && e.name === "TimeoutError" ? "A geração demorou mais que o esperado. Tente novamente." : "Não foi possível concluir. Tente novamente." }, 500);
  }
});
