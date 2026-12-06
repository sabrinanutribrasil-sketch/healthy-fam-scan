import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Heart, Leaf, Recycle, Sprout, TrendingDown, Award, ScanLine, Droplets, Factory, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useFamilyData } from "@/hooks/use-family-data";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  deriveEcoScore,
  deriveWasteAvoidedKg,
  derivePackaging,
  deriveMonthlyWaste,
  deriveCategoryCounts,
  receiptItems,
  MONTH_LABELS,
} from "@/lib/sustainability";

const SEASONAL_FOODS = [
  { month: "Out", foods: ["Mamão", "Laranja", "Abóbora", "Chuchu", "Beterraba"] },
  { month: "Nov", foods: ["Manga", "Maracujá", "Pêssego", "Cenoura", "Couve"] },
  { month: "Dez", foods: ["Melancia", "Cereja", "Uva", "Pepino", "Tomate"] },
];

const RECYCLING_GUIDE = [
  {
    title: "Papel e papelão",
    detail: "Caixas, sacolas de papel e guardanapos vão para a coleta seletiva, secos e limpos.",
    icon: Recycle,
  },
  {
    title: "Plástico",
    detail: "Garrafas, potes e envelopos: enxágue e seque antes de descartar, senão o lote inteiro é descartado.",
    icon: Droplets,
  },
  {
    title: "Vidro e metal",
    detail: "Potes de vidro, latas e tampas são recicláveis. Descarte separados e protegidos para não machucar ninguém.",
    icon: Factory,
  },
  {
    title: "Orgânicos",
    detail: "Restos de comida, cascas e talos vão para compostagem ou lixo orgânico — nunca misture com recicláveis.",
    icon: Sprout,
  },
  {
    title: "Óleo de cozinha usado",
    detail: "Nunca na pia ou no vaso sanitário. Guarde em garrafa PET e entregue em postos de coleta.",
    icon: Trash2,
  },
];

const Sustainability = () => {
  const { scans, loading } = useFamilyData();

  if (loading) {
    return (
      <div className="p-5 space-y-6">
        <header className="flex items-center gap-3 pt-3">
          <Skeleton className="w-10 h-10 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-48" />
          </div>
        </header>
        <Skeleton className="h-52 w-full rounded-3xl" />
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-40 w-full rounded-3xl" />
      </div>
    );
  }

  const receiptScans = scans.filter((s) => s.scan_type === "receipt");
  const hasData = receiptScans.length > 0;

  const items = receiptScans.flatMap(receiptItems);
  const ecoScore = deriveEcoScore(items);
  const packaging = derivePackaging(items);
  const monthlyWaste = deriveMonthlyWaste(scans);
  const categoryCounts = deriveCategoryCounts(items);

  const totalItems = items.length;
  const avoidItems = receiptScans.reduce((sum, scan) => sum + scan.avoid_count, 0);
  const wasteAvoided = deriveWasteAvoidedKg(avoidItems);
  const ultraCount = items.filter((item) => item.nova_class === 4).length;

  const currentMonth = MONTH_LABELS[new Date().getMonth()];
  const maxCategoryCount = Math.max(...categoryCounts.map((c) => c.count), 1);
  const maxMonthlyWaste = Math.max(...monthlyWaste.map((m) => m.kg), 1);

  return (
    <div className="p-5 space-y-6 pb-6">
      <header className="flex items-center gap-3 pt-3">
        <Link to="/app" className="w-10 h-10 rounded-2xl bg-card shadow-soft flex items-center justify-center" aria-label="Voltar">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <p className="text-xs text-muted-foreground">Embalagens, reciclagem e desperdício</p>
          <h1 className="text-2xl font-display leading-tight">Sustentabilidade</h1>
        </div>
      </header>

      <section aria-labelledby="protein-context" className="space-y-4 border-y border-border py-5">
        <div className="flex items-center gap-2">
          <Heart className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <h2 id="protein-context" className="font-display text-xl">Proteína faz parte de uma alimentação saudável</h2>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Proteínas são essenciais para o crescimento, a manutenção dos músculos e a reparação dos tecidos.
          Carnes, peixes, ovos, leite, feijão e lentilha podem fazer parte da alimentação da família.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="border-l-2 border-accent pl-3">
            <p className="text-sm font-semibold">Saúde no prato</p>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              A qualidade nutricional depende do conjunto da alimentação, do preparo e das necessidades de cada pessoa — não só da origem da proteína.
            </p>
          </div>
          <div className="border-l-2 border-success pl-3">
            <p className="text-sm font-semibold">O que esta tela avalia</p>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              Aqui olhamos embalagens, reciclagem e desperdício. Nenhuma tela do app diz que um alimento é proibido
              ou classifica a proteína da família como certa ou errada.
            </p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Varie as fontes de proteína, planeje as porções e aproveite os alimentos sem desperdício.
          Para ajustar quantidades, procure orientação de um nutricionista.
        </p>
        <Button asChild variant="outline" className="max-w-full whitespace-normal h-auto min-h-10 py-2">
          <Link to="/app/perfil-nutricional">Ver perfil nutricional <ArrowRight className="h-4 w-4 shrink-0" /></Link>
        </Button>
      </section>

      {hasData ? (
        <>
          {/* Eco Score Hero */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-3xl p-6 shadow-glow"
            style={{ background: "linear-gradient(135deg, hsl(150 45% 45%), hsl(160 50% 38%))" }}
          >
            <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10" />
            <div className="absolute -left-6 -bottom-6 w-28 h-28 rounded-full bg-white/5" />
            <div className="relative text-white">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-80 mb-2">
                <Leaf className="w-3.5 h-3.5" /> Eco Score da família
              </div>
              <div className="flex items-end gap-3">
                <span className="text-7xl font-display leading-none">{ecoScore}</span>
                <div className="mb-2">
                  <p className="text-sm opacity-80">/ 100</p>
                </div>
              </div>
              <p className="text-sm opacity-90 mt-3">
                Baseado em {receiptScans.length} {receiptScans.length === 1 ? "escaneamento" : "escaneamentos"} · {totalItems} itens analisados
              </p>
              <p className="mt-2 text-sm opacity-90">
                Indicador de embalagem e desperdício, não uma nota de saúde. Ele não mede se a família consome proteína suficiente.
              </p>
              <div className="grid grid-cols-3 gap-2 mt-5">
                <div className="rounded-xl bg-white/15 backdrop-blur p-2.5">
                  <p className="text-[10px] uppercase opacity-70">Menos embalagem</p>
                  <p className="text-sm font-bold">{packaging.low} itens</p>
                </div>
                <div className="rounded-xl bg-white/15 backdrop-blur p-2.5">
                  <p className="text-[10px] uppercase opacity-70">Desperdício evitado</p>
                  <p className="text-sm font-bold">{wasteAvoided} kg</p>
                </div>
                <div className="rounded-xl bg-white/15 backdrop-blur p-2.5">
                  <p className="text-[10px] uppercase opacity-70">Ultraprocessados</p>
                  <p className="text-sm font-bold">{ultraCount}</p>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Impact metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-card rounded-2xl p-4 shadow-soft">
              <div className="w-9 h-9 rounded-xl bg-success/10 flex items-center justify-center mb-2">
                <Sprout className="w-4 h-4 text-success" />
              </div>
              <p className="text-xs text-muted-foreground">Itens com menos embalagem</p>
              <p className="text-lg font-bold">{packaging.low}</p>
              <p className="text-xs font-semibold text-success mt-0.5">
                {totalItems > 0 ? Math.round((packaging.low / totalItems) * 100) : 0}% do carrinho
              </p>
            </div>
            <div className="bg-card rounded-2xl p-4 shadow-soft">
              <div className="w-9 h-9 rounded-xl bg-destructive/10 flex items-center justify-center mb-2">
                <Factory className="w-4 h-4 text-destructive" />
              </div>
              <p className="text-xs text-muted-foreground">Ultraprocessados</p>
              <p className="text-lg font-bold">{ultraCount}</p>
              <p className="text-xs font-semibold text-destructive mt-0.5">
                {totalItems > 0 ? Math.round((ultraCount / totalItems) * 100) : 0}% do carrinho
              </p>
            </div>
            <div className="bg-card rounded-2xl p-4 shadow-soft">
              <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center mb-2">
                <Recycle className="w-4 h-4 text-accent" />
              </div>
              <p className="text-xs text-muted-foreground">Desperdício evitado</p>
              <p className="text-lg font-bold">{wasteAvoided} kg</p>
              <p className="text-xs text-muted-foreground mt-0.5">estimativa por item evitado</p>
            </div>
            <div className="bg-card rounded-2xl p-4 shadow-soft">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center mb-2">
                <Trash2 className="w-4 h-4 text-primary" />
              </div>
              <p className="text-xs text-muted-foreground">Itens embalados</p>
              <p className="text-lg font-bold">{packaging.packaged}</p>
              <p className="text-xs text-muted-foreground mt-0.5">geram embalagem para reciclar</p>
            </div>
          </div>

          {/* Monthly waste trend */}
          {monthlyWaste.length > 0 && (
            <section className="bg-card rounded-3xl p-5 shadow-soft">
              <div className="flex items-center justify-between mb-1">
                <h2 className="font-display text-xl">Desperdício evitado por mês</h2>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Kg estimados a partir dos itens que a família deixou de levar — não é uma pesagem real.
              </p>
              <div className="space-y-3">
                {monthlyWaste.map((month, i) => {
                  const widthPct = (month.kg / maxMonthlyWaste) * 100;
                  const previous = i > 0 ? monthlyWaste[i - 1].kg : month.kg;
                  const trend = month.kg - previous;
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold">{month.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{month.kg} kg</span>
                          {i > 0 && trend !== 0 && (
                            <span className={`flex items-center gap-0.5 ${trend > 0 ? "text-success" : "text-destructive"}`}>
                              <TrendingDown className={`w-3 h-3 ${trend < 0 ? "rotate-90" : ""}`} />
                              {Math.abs(Math.round(trend * 10) / 10)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${widthPct}%` }}
                          transition={{ duration: 0.5, delay: i * 0.1 }}
                          className="h-full rounded-full"
                          style={{ background: "linear-gradient(90deg, hsl(150 45% 45%), hsl(160 50% 38%))" }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Category breakdown */}
          {categoryCounts.length > 0 && (
            <section className="bg-card rounded-3xl p-5 shadow-soft">
              <h2 className="font-display text-xl mb-1">Itens por categoria</h2>
              <p className="text-xs text-muted-foreground mb-2">
                A etiqueta “menos embalagem” é uma estimativa pelo grupo do alimento — não diz se a categoria é saudável ou não.
              </p>
              <p className="text-xs text-muted-foreground mb-4">
                O app ainda não identifica o material de cada embalagem, então a reciclagem depende do descarte feito em casa.
              </p>
              <ul className="space-y-2.5">
                {categoryCounts.map((c) => {
                  const widthPct = (c.count / maxCategoryCount) * 100;
                  return (
                    <li key={c.category} className="flex items-center gap-3">
                      <span className="text-sm flex-1 min-w-0 break-words">{c.label}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                        c.lowPackaging ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"
                      }`}>
                        {c.lowPackaging ? "menos embalagem" : "mais embalagem"}
                      </span>
                      <span className="text-sm font-bold w-8 shrink-0 text-right text-foreground">{c.count}</span>
                      <div className="w-16 sm:w-24 shrink-0 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${widthPct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Recycling guide */}
          <section className="bg-card rounded-3xl p-5 shadow-soft">
            <div className="flex items-center gap-2 mb-3">
              <Recycle className="w-4 h-4 text-accent" />
              <h2 className="font-display text-xl">Como reciclar as embalagens</h2>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Orientações gerais para a coleta seletiva da sua cidade. O app não identifica o material de cada embalagem.
            </p>
            <ul className="space-y-3">
              {RECYCLING_GUIDE.map((entry) => (
                <li key={entry.title} className="flex gap-3">
                  <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0">
                    <entry.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{entry.title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{entry.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Sustainability seals */}
          <section className="bg-card rounded-3xl p-5 shadow-soft">
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-4 h-4 text-success" />
              <h2 className="font-display text-xl">Selos de sustentabilidade</h2>
            </div>
            <div className="space-y-2.5">
              {ecoScore >= 70 && (
                <div className="flex items-center gap-3 rounded-2xl bg-success/10 p-3">
                  <div className="w-10 h-10 rounded-xl bg-success/20 flex items-center justify-center">
                    <Leaf className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-success">Eco Família</p>
                    <p className="text-xs text-muted-foreground">Sua família faz compras com menos embalagem e menos desperdício</p>
                  </div>
                </div>
              )}
              {packaging.low > 20 && (
                <div className="flex items-center gap-3 rounded-2xl bg-success/10 p-3">
                  <div className="w-10 h-10 rounded-xl bg-success/20 flex items-center justify-center">
                    <Sprout className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-success">Carrinho Leve</p>
                    <p className="text-xs text-muted-foreground">{packaging.low} itens chegaram com pouca embalagem</p>
                  </div>
                </div>
              )}
              {ultraCount === 0 && totalItems > 0 && (
                <div className="flex items-center gap-3 rounded-2xl bg-success/10 p-3">
                  <div className="w-10 h-10 rounded-xl bg-success/20 flex items-center justify-center">
                    <Factory className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-success">Zero Ultraprocessados</p>
                    <p className="text-xs text-muted-foreground">Nenhum item ultraprocessado no carrinho</p>
                  </div>
                </div>
              )}
              {wasteAvoided > 5 && (
                <div className="flex items-center gap-3 rounded-2xl bg-accent/10 p-3">
                  <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                    <Recycle className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-accent">Anti-desperdício</p>
                    <p className="text-xs text-muted-foreground">{wasteAvoided} kg de desperdício evitado</p>
                  </div>
                </div>
              )}
              {ecoScore < 70 && ultraCount > 0 && (
                <div className="flex items-center gap-3 rounded-2xl bg-muted p-3">
                  <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                    <Leaf className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground">Continue melhorando</p>
                    <p className="text-xs text-muted-foreground">Reduza ultraprocessados para ganhar selos verdes</p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Seasonal foods */}
          <section className="bg-card rounded-3xl p-5 shadow-soft">
            <div className="flex items-center gap-2 mb-3">
              <Droplets className="w-4 h-4 text-primary" />
              <h2 className="font-display text-xl">Alimentos da época</h2>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Alimentos da estação costumam custar menos, ter mais sabor e chegar com menos embalagem.
            </p>
            <div className="space-y-3">
              {SEASONAL_FOODS.map((season) => (
                <div key={season.month}>
                  <p className="text-xs font-semibold text-muted-foreground mb-1.5">{season.month}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {season.foods.map((food) => (
                      <span
                        key={food}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                          season.month === currentMonth
                            ? "bg-success/15 text-success ring-1 ring-success"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {food}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Tips */}
          <section className="rounded-3xl p-5 border border-success/20 bg-gradient-to-br from-success/5 to-primary/5">
            <div className="flex items-center gap-2 mb-3">
              <Leaf className="w-4 h-4 text-success" />
              <h2 className="font-display text-xl">Dicas de sustentabilidade</h2>
            </div>
            <ul className="space-y-3 text-sm">
              <li className="flex gap-3">
                <Sprout className="w-4 h-4 text-success mt-0.5 shrink-0" />
                <span>Prefira feiras e alimentos in natura: vêm com menos embalagem e costumam custar menos.</span>
              </li>
              <li className="flex gap-3">
                <Recycle className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                <span>Reduza ultraprocessados: cada item evitado economiza cerca de 0,3 kg de desperdício de embalagens.</span>
              </li>
              <li className="flex gap-3">
                <Trash2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>Separe recicláveis secos e limpos: uma embalagem suja pode fazer o lote inteiro ir fora.</span>
              </li>
              <li className="flex gap-3">
                <Droplets className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>Feijão e lentilha são proteínas acessíveis e rendem muito — variar as fontes do cardápio ajuda a economizar e a desperdiçar menos.</span>
              </li>
            </ul>
          </section>
        </>
      ) : (
        <div className="space-y-6">
          <div className="bg-card rounded-3xl p-8 shadow-soft text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-success/10 flex items-center justify-center mx-auto">
              <Leaf className="w-8 h-8 text-success" />
            </div>
            <div>
              <h2 className="text-xl font-display mb-2">Nenhum escaneamento ainda</h2>
              <p className="text-sm text-muted-foreground">
                Escaneie sua primeira nota fiscal para ver quantas embalagens suas compras geram,
                quanto desperdício foi evitado e quais selos verdes a família conquista.
              </p>
            </div>
            <Link
              to="/app/escanear"
              className="inline-flex items-center gap-2 gradient-primary text-primary-foreground px-6 py-3 rounded-2xl font-semibold shadow-glow"
            >
              <ScanLine className="w-5 h-5" /> Escanear agora
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sustainability;
