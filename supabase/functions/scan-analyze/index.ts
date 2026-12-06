import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const receiptSchema = {
  type: "object",
  properties: {
    store: { type: "string" },
    total: { type: "number" },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          normalized_name: { type: "string" },
          category: { type: "string", enum: ["frutas", "vegetais", "proteinas", "leguminosas", "cereais", "laticinios", "bebidas", "snacks", "panificacao", "oleos", "congelados", "doces", "higiene", "limpeza", "outros"] },
          nova_class: { type: "number", enum: [1, 2, 3, 4] },
          quantity: { type: "number" },
          unit: { type: "string" },
          price: { type: "number" },
          health_flag: { type: "string", enum: ["good", "warn", "bad"] },
          reason: { type: "string" },
        },
        required: ["name", "normalized_name", "category", "nova_class", "health_flag", "reason"],
        additionalProperties: false,
      },
    },
    summary: {
      type: "object",
      properties: {
        healthy_count: { type: "number" },
        warning_count: { type: "number" },
        avoid_count: { type: "number" },
        score: { type: "number" },
        ai_tip: { type: "string" },
      },
      required: ["healthy_count", "warning_count", "avoid_count", "score", "ai_tip"],
      additionalProperties: false,
    },
  },
  required: ["items", "summary"],
  additionalProperties: false,
};

const labelSchema = {
  type: "object",
  properties: {
    product_name: { type: "string" },
    brand: { type: "string" },
    serving_size: { type: "string" },
    nutrition_per_100: {
      type: "object",
      properties: {
        kcal: { type: "number" },
        protein: { type: "number" },
        carbs: { type: "number" },
        sugar: { type: "number" },
        fiber: { type: "number" },
        fat: { type: "number" },
        saturated_fat: { type: "number" },
        sodium_mg: { type: "number" },
      },
      additionalProperties: false,
    },
    ingredients: { type: "array", items: { type: "string" } },
    additives: { type: "array", items: { type: "string" } },
    allergens: { type: "array", items: { type: "string" } },
    nova_class: { type: "number", enum: [1, 2, 3, 4] },
    health_flag: { type: "string", enum: ["good", "warn", "bad"] },
    warnings: { type: "array", items: { type: "string" } },
    ai_tip: { type: "string" },
    swap_suggestion: { type: "string" },
  },
  required: ["product_name", "nova_class", "health_flag", "ai_tip"],
  additionalProperties: false,
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function analyzeWithAI(image: string, type: "receipt" | "label") {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) throw new Error("OPENAI_API_KEY não configurada.");

  const systemPrompt = type === "receipt"
    ? "Você é uma nutricionista brasileira analisando uma nota fiscal de supermercado. Extraia SOMENTE os produtos que estão impressos e legíveis NESTA imagem. Nunca invente, deduza ou complete itens: se um nome estiver abreviado, expanda apenas quando tiver certeza; se estiver ilegível, ignore a linha. Cada imagem é independente: não use itens de notas anteriores nem exemplos típicos de cesta básica. Ignore sacolas, descontos, totais, impostos e formas de pagamento. Classifique cada um pela escala NOVA (1=in natura, 2=ingredientes culinários, 3=processados, 4=ultraprocessados), avalie a qualidade nutricional e dê uma dica. Responda SEMPRE em português brasileiro."
    : "Você é uma nutricionista brasileira analisando o rótulo nutricional de um produto. Extraia todas as informações nutricionais, ingredientes, aditivos, alérgenos, classifique pela escala NOVA (1-4) e dê uma dica de troca mais saudável. Responda SEMPRE em português brasileiro.";

  const userPrompt = type === "receipt"
    ? "Analise esta nota fiscal. Liste apenas as linhas de produto realmente visíveis, mantendo em name o texto como aparece na nota, com nome, categoria, classificação NOVA, preço, quantidade, flag de saúde (good/warn/bad) e motivo. Se a imagem não for uma nota fiscal ou nada estiver legível, retorne items vazio. Calcule o score de 0-100 e dê uma dica prática baseada só nesses itens."
    : "Analise este rótulo de produto alimentício. Extraia: nome do produto, marca, porção, tabela nutricional por 100g/ml, lista de ingredientes, aditivos, alérgenos, classificação NOVA, avisos de saúde, dica da IA e sugestão de troca.";

  const schema = type === "receipt" ? receiptSchema : labelSchema;
  const schemaName = type === "receipt" ? "receipt_analysis" : "label_analysis";

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            { type: "text", text: userPrompt },
            { type: "image_url", image_url: { url: image } },
          ],
        },
      ],
      response_format: { type: "json_schema", json_schema: { name: schemaName, schema, strict: true } },
      temperature: 0,
      max_tokens: 3000,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("OpenAI error", response.status, errText);
    throw new Error("A IA não conseguiu analisar a imagem agora. Tente novamente.");
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("A IA retornou uma resposta vazia. Tente novamente.");

  let parsed: unknown;
  try { parsed = JSON.parse(content); } catch { throw new Error("A IA retornou um formato inválido. Tente novamente."); }

  if (type === "receipt") {
    const r = parsed as { items: unknown[]; summary: { healthy_count: number; warning_count: number; avoid_count: number; score: number; ai_tip: string }; store?: string; total?: number };
    r.summary.healthy_count = r.items.filter((i: any) => i.health_flag === "good").length;
    r.summary.warning_count = r.items.filter((i: any) => i.health_flag === "warn").length;
    r.summary.avoid_count = r.items.filter((i: any) => i.health_flag === "bad").length;
    return parsed;
  }

  return parsed;
}

const SCANS_PER_HOUR = 40;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Entre na sua conta para analisar imagens." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !anonKey) {
      return jsonResponse({ error: "Serviço indisponível. Tente novamente mais tarde." }, 503);
    }

    // Verify the caller's session server-side; the browser is not trusted.
    const db = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: auth, error: authError } = await db.auth.getUser();
    if (authError || !auth.user) {
      return jsonResponse({ error: "Sessão inválida ou expirada. Faça login novamente." }, 401);
    }

    // Per-caller quota, counted through the caller's own token so RLS applies.
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await db
      .from("scan_history")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.user.id)
      .gte("created_at", since);
    if (countError) {
      console.error("scan quota check failed", countError.message);
      return jsonResponse({ error: "Não foi possível validar seu limite de análises. Tente novamente." }, 503);
    }
    if ((count ?? 0) >= SCANS_PER_HOUR) {
      return jsonResponse({
        error: "Você atingiu o limite de análises desta hora. Tente novamente mais tarde.",
      }, 429);
    }

    const body = await req.json();
    const { type, image } = body as { image?: string; type?: "receipt" | "label" };

    if (type !== "receipt" && type !== "label") {
      return jsonResponse({ error: "type deve ser 'receipt' ou 'label'" }, 400);
    }
    if (!image || typeof image !== "string" || !image.startsWith("data:image/")) {
      return jsonResponse({ error: "Imagem inválida." }, 400);
    }
    if (image.length > 8 * 1024 * 1024) {
      return jsonResponse({ error: "Imagem muito grande (máx 8MB)." }, 413);
    }

    // Never substitute fabricated data for a real analysis: the result is saved
    // to the family's health history, so a failure must be reported as a failure.
    let result: unknown;
    try {
      result = await analyzeWithAI(image, type);
    } catch (aiErr) {
      console.error("AI scan failed:", aiErr instanceof Error ? aiErr.message : "unknown");
      return jsonResponse({
        error: "Não foi possível analisar a imagem agora. Tente novamente em alguns instantes.",
      }, 503);
    }

    return jsonResponse({ type, result });
  } catch (err) {
    console.error("scan-analyze error", err);
    return jsonResponse({ error: "Não foi possível concluir a análise. Tente novamente." }, 500);
  }
});
