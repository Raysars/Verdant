  import { createStateStore } from "./state/store.js";
  import { renderHtml, renderSyncStatus } from "./ui/render.js";

  (function () {
    "use strict";
    const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const AREAS = {
      trabalho: { title: "Trabalho", icon: "✦", color: "#e7efe2", description: "Foco, entregas e crescimento com passos possíveis.", subs: [["impacto", "Plano de Impacto / Aumento"], ["foco", "Registro de Foco / Entregas"]] },
      estudo: { title: "Estudo", icon: "⌁", color: "#e7e1ee", description: "Faculdade, concurso, inglês e leitura no seu ritmo.", subs: [["trilhas", "Cronograma por Trilha"], ["leitura", "Rastreador de Leitura"]] },
      academia: { title: "Academia", icon: "◌", color: "#f5e8cd", description: "Constância, força e cardio com metas ajustáveis.", subs: [["historico", "Histórico & Volume Muscular"], ["cardio", "Controle de Cardio"]] },
      saude: { title: "Saúde", icon: "✿", color: "#f3dfe2", description: "Cuidado contínuo, consultas, água e alimentação.", subs: [["alimentacao", "Alimentação"]] },
      financas: { title: "Organização Financeira", icon: "◈", color: "#dfece6", description: "Clareza sobre despesas, metas e o que está guardado.", subs: [] },
      hobbies: { title: "Hobbies", icon: "❋", color: "#f1e6d5", description: "Espaço para bicicleta, desenho e escrita.", subs: [["ideias", "Galeria de Ideias & Projetos"], ["diario", "Diário de Escrita"]] }
    };
    const SCHEMAS = {
      tasks: { title: "Tarefas", fields: [{ key: "title", label: "Tarefa", required: true }, { key: "area", label: "Área", type: "select", options: "areas", required: true }, { key: "date", label: "Data", type: "date" }, { key: "priority", label: "Prioridade", type: "select", options: ["Baixa", "Normal", "Alta"] }, { key: "notes", label: "Observações", type: "textarea" }], titleKey: "title", meta: r => [areaName(r.area), r.date && fmtDate(r.date), r.priority].filter(Boolean).join(" · "), done: true },
      steps: { title: "Passos pequenos", fields: [{ key: "title", label: "Passo", required: true }, { key: "area", label: "Área", type: "select", options: "areas", required: true }, { key: "date", label: "Data desejada", type: "date" }, { key: "notes", label: "Notas", type: "textarea" }], titleKey: "title", meta: r => [areaName(r.area), r.date && fmtDate(r.date), r.notes].filter(Boolean).join(" · "), done: true },
      habits: { title: "Hábitos", fields: [{ key: "title", label: "Hábito", required: true }, { key: "area", label: "Área", type: "select", options: "areas", required: true }, { key: "cadence", label: "Frequência", type: "select", options: ["Diária", "Semanal", "Mensal"], required: true }, { key: "target", label: "Meta por período", type: "number", required: true, min: 1 }, { key: "unit", label: "Unidade", placeholder: "vezes, páginas..." }], titleKey: "title", meta: r => `${r.cadence || "Diária"} · meta ${r.target || 1} ${r.unit || "vezes"}` },
      events: { title: "Eventos", fields: [{ key: "title", label: "Evento", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "time", label: "Horário", type: "time" }, { key: "area", label: "Área", type: "select", options: "areas" }, { key: "notes", label: "Detalhes", type: "textarea" }], titleKey: "title", meta: r => [r.time, r.date && fmtDate(r.date), areaName(r.area), r.notes].filter(Boolean).join(" · "), done: true },
      appointments: { title: "Consultas e exames", fields: [{ key: "title", label: "Consulta ou exame", required: true }, { key: "date", label: "Data", type: "date" }, { key: "time", label: "Horário", type: "time" }, { key: "professional", label: "Profissional / local" }, { key: "status", label: "Situação", type: "select", options: ["A agendar", "Agendada", "Realizada", "Remarcada"] }, { key: "notes", label: "Observações", type: "textarea" }], titleKey: "title", meta: r => [r.status || "A agendar", r.date && fmtDate(r.date), r.time, r.professional, r.notes].filter(Boolean).join(" · ") },
      water: { title: "Registros de água", fields: [{ key: "date", label: "Data", type: "date", required: true }, { key: "amount", label: "Garrafas", type: "number", min: 0, step: "0.5", required: true }, { key: "size", label: "Volume por garrafa (ml)", type: "number", min: 1 }, { key: "notes", label: "Observações" }], titleKey: "waterTitle", meta: r => `${r.amount || 0} garrafa(s) · ${r.date && fmtDate(r.date)}${r.size ? ` · ${Number(r.amount || 0) * Number(r.size)} ml` : ""}` },
      medicines: { title: "Medicamentos semanais", fields: [{ key: "title", label: "Medicamento", required: true }, { key: "days", label: "Dias da semana", placeholder: "seg, ter, qua (ou todos)", required: true }, { key: "time", label: "Horário", type: "time" }, { key: "notes", label: "Orientação / observações", type: "textarea" }], titleKey: "title", meta: r => `${r.days || "Dias não definidos"}${r.time ? ` · ${r.time}` : ""}${r.notes ? ` · ${r.notes}` : ""}` },
      healthNotes: { title: "Observações de saúde", fields: [{ key: "title", label: "Assunto", required: true }, { key: "date", label: "Data", type: "date" }, { key: "notes", label: "Observação", type: "textarea", required: true }], titleKey: "title", meta: r => [r.date && fmtDate(r.date), r.notes].filter(Boolean).join(" · ") },
      recipes: { title: "Receitas", fields: [{ key: "title", label: "Nome da receita", required: true }, { key: "ingredients", label: "Ingredientes (um por linha)", type: "textarea" }, { key: "notes", label: "Preparo / observações", type: "textarea" }], titleKey: "title", meta: r => [r.ingredients && `${r.ingredients.split(/\n/).filter(Boolean).length} ingrediente(s)`, r.notes].filter(Boolean).join(" · ") },
      mealPrep: { title: "Meal prep", fields: [{ key: "title", label: "Preparação", required: true }, { key: "date", label: "Data", type: "date" }, { key: "meals", label: "Refeições", type: "textarea" }, { key: "notes", label: "Observações", type: "textarea" }], titleKey: "title", meta: r => [r.date && fmtDate(r.date), r.meals, r.notes].filter(Boolean).join(" · "), done: true },
      menu: { title: "Cardápio da semana", fields: [{ key: "title", label: "Refeição", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "meal", label: "Momento", type: "select", options: ["Café da manhã", "Almoço", "Lanche", "Jantar", "Outro"] }, { key: "recipe", label: "Receita (opcional)" }, { key: "notes", label: "Observações" }], titleKey: "title", meta: r => [r.meal, r.date && fmtDate(r.date), r.recipe, r.notes].filter(Boolean).join(" · "), done: true },
      shopping: { title: "Lista de mercado", fields: [{ key: "title", label: "Item", required: true }, { key: "quantity", label: "Quantidade" }, { key: "price", label: "Valor (R$)", type: "number", min: 0, step: "0.01" }, { key: "date", label: "Data da compra", type: "date" }, { key: "source", label: "Receita / observação" }], titleKey: "title", meta: r => [r.quantity, r.price != null && money(r.price), r.date && fmtDate(r.date), r.source].filter(Boolean).join(" · "), done: true, doneLabel: "Comprado" },
      expenses: { title: "Despesas", fields: [{ key: "title", label: "Descrição", required: true }, { key: "category", label: "Categoria", type: "select", options: ["Fixa", "Variável", "Extra", "Lazer"] }, { key: "amount", label: "Valor (R$)", type: "number", min: 0, step: "0.01", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "notes", label: "Observações" }], titleKey: "title", meta: r => `${r.category || "Sem categoria"} · ${money(r.amount)} · ${r.date && fmtDate(r.date)}` },
      savingsGoals: { title: "Metas financeiras", fields: [{ key: "title", label: "Meta", required: true }, { key: "target", label: "Valor necessário (R$)", type: "number", min: 0, step: "0.01", required: true }, { key: "date", label: "Prazo", type: "date" }, { key: "notes", label: "Notas" }], titleKey: "title", meta: r => `${money(r.target)} necessários${r.date ? ` · até ${fmtDate(r.date)}` : ""}` },
      deposits: { title: "Cofrinho", fields: [{ key: "title", label: "Descrição do depósito", required: true }, { key: "amount", label: "Valor guardado (R$)", type: "number", min: 0, step: "0.01", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "goal", label: "Meta relacionada (opcional)" }], titleKey: "title", meta: r => `${money(r.amount)} · ${r.date && fmtDate(r.date)}${r.goal ? ` · ${r.goal}` : ""}` },
      workouts: { title: "Treinos", fields: [{ key: "title", label: "Treino / ficha", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "muscles", label: "Grupos musculares trabalhados" }, { key: "notes", label: "Ficha / observações", type: "textarea" }], titleKey: "title", meta: r => [r.date && fmtDate(r.date), r.muscles && `Músculos: ${r.muscles}`, r.notes].filter(Boolean).join(" · "), done: true },
      cardio: { title: "Cardio", fields: [{ key: "title", label: "Atividade", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "minutes", label: "Duração (min)", type: "number", min: 0 }, { key: "notes", label: "Observações" }], titleKey: "title", meta: r => [r.date && fmtDate(r.date), r.minutes && `${r.minutes} min`, r.notes].filter(Boolean).join(" · "), done: true },
      focus: { title: "Foco e entregas", fields: [{ key: "title", label: "Entrega / sessão", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "minutes", label: "Foco (min)", type: "number", min: 0 }, { key: "impact", label: "Impacto / resultado", type: "textarea" }], titleKey: "title", meta: r => [r.date && fmtDate(r.date), r.minutes && `${r.minutes} min de foco`, r.impact].filter(Boolean).join(" · "), done: true },
      impacts: { title: "Plano de impacto / aumento", fields: [{ key: "title", label: "Ação / evidência", required: true }, { key: "date", label: "Data", type: "date" }, { key: "impact", label: "Resultado esperado ou alcançado", type: "textarea" }, { key: "notes", label: "Próximo passo", type: "textarea" }], titleKey: "title", meta: r => [r.date && fmtDate(r.date), r.impact, r.notes].filter(Boolean).join(" · "), done: true },
      study: { title: "Estudos por trilha", fields: [{ key: "title", label: "Sessão / conteúdo", required: true }, { key: "track", label: "Trilha", type: "select", options: ["Faculdade", "Concurso", "Inglês"] }, { key: "date", label: "Data", type: "date", required: true }, { key: "minutes", label: "Tempo (min)", type: "number", min: 0 }, { key: "notes", label: "Notas" }], titleKey: "title", meta: r => [r.track, r.date && fmtDate(r.date), r.minutes && `${r.minutes} min`, r.notes].filter(Boolean).join(" · "), done: true },
      readings: { title: "Leituras", fields: [{ key: "title", label: "Livro / leitura", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "pages", label: "Páginas lidas", type: "number", min: 0, required: true }, { key: "notes", label: "Notas" }], titleKey: "title", meta: r => `${r.date && fmtDate(r.date)} · ${r.pages || 0} página(s)${r.notes ? ` · ${r.notes}` : ""}`, done: true },
      projects: { title: "Ideias e projetos", fields: [{ key: "title", label: "Ideia / projeto", required: true }, { key: "kind", label: "Tipo", type: "select", options: ["Bicicleta", "Desenho", "Escrita", "Outro"] }, { key: "date", label: "Data / prazo", type: "date" }, { key: "notes", label: "Descrição / próximo passo", type: "textarea" }], titleKey: "title", meta: r => [r.kind, r.date && fmtDate(r.date), r.notes].filter(Boolean).join(" · "), done: true },
      hobbyLogs: { title: "Atividades de hobbies", fields: [{ key: "title", label: "Atividade", type: "select", options: ["Bicicleta", "Desenho", "Escrita"], required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "minutes", label: "Duração (min, opcional)", type: "number", min: 0 }, { key: "notes", label: "Registro", type: "textarea" }], titleKey: "title", meta: r => [r.date && fmtDate(r.date), r.minutes && `${r.minutes} min`, r.notes].filter(Boolean).join(" · "), done: true },
      writing: { title: "Diário de escrita", fields: [{ key: "title", label: "Título / prompt", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "text", label: "Escrita", type: "textarea", required: true }, { key: "notes", label: "Notas" }], titleKey: "title", meta: r => `${r.date && fmtDate(r.date)} · ${(r.text || "").length} caracteres`, done: true },
      habitLogs: { title: "Registros de hábitos", fields: [{ key: "title", label: "Hábito", required: true }, { key: "area", label: "Área", type: "select", options: "areas", required: true }, { key: "date", label: "Data", type: "date", required: true }, { key: "amount", label: "Quantidade", type: "number", min: 0.1, step: "0.1", required: true }], titleKey: "title", meta: r => `${areaName(r.area)} · ${r.amount || 1} · ${r.date && fmtDate(r.date)}` }
    };
    const COLLECTION_AREAS = {
      tasks: "all", steps: "all", habits: "all", events: "all", habitLogs: "all",
      appointments: "saude", water: "saude", medicines: "saude", healthNotes: "saude",
      recipes: "alimentacao", mealPrep: "alimentacao", menu: "alimentacao", shopping: "alimentacao",
      expenses: "financas", savingsGoals: "financas", deposits: "financas",
      workouts: "academia", cardio: "academia", focus: "trabalho", impacts: "trabalho",
      study: "estudo", readings: "estudo", projects: "hobbies", hobbyLogs: "hobbies", writing: "hobbies"
    };
    const COLLECTIONS = {
      trabalho: ["steps", "tasks", "habits", "impacts", "focus"],
      estudo: ["steps", "tasks", "habits", "study", "readings"],
      academia: ["steps", "tasks", "habits", "workouts", "cardio"],
      saude: ["steps", "tasks", "habits", "appointments", "water", "medicines", "healthNotes"],
      alimentacao: ["recipes", "mealPrep", "menu", "shopping"],
      financas: ["expenses", "savingsGoals", "deposits"],
      hobbies: ["steps", "tasks", "habits", "projects", "hobbyLogs", "writing"]
    };
    const EMPTY_STATE = () => ({
      version: 1, tasks: [], steps: [], habits: [], habitLogs: [], events: [], appointments: [], water: [],
      medicines: [], healthNotes: [], recipes: [], mealPrep: [], menu: [], shopping: [], expenses: [],
      savingsGoals: [], deposits: [], workouts: [], cardio: [], focus: [], impacts: [], study: [],
      readings: [], projects: [], hobbyLogs: [], writing: []
    });
    let state, page = "home", subpage = "", calendarMode = "semana", calendarDate = today(), filterQuery = "", modalOpen = false;
    const app = document.getElementById("app");
    const modalRoot = document.getElementById("modal-root");
    let toastTimer = null;
    let notifiedThisMinute = "";
    let saveStatusText = "Conectando…";
    let saveStatus = "pending";
    const stateStore = createStateStore({
      normalizeState,
      emptyState: EMPTY_STATE,
      onStatus(status, message) {
        saveStatus = status;
        saveStatusText = message;
        renderSyncStatus(status, message);
      },
      onError(error) {
        showToast(`Sincronização: ${error.message}`, true);
      },
      onState(nextState) {
        state = nextState;
        renderPage();
      }
    });

    function today() { return dateKey(new Date()); }
    function dateKey(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
    function parseDate(value) { const p = (value || "").split("-").map(Number); return p.length === 3 ? new Date(p[0], p[1] - 1, p[2], 12) : new Date(); }
    function addDays(key, amount) { const d = parseDate(key); d.setDate(d.getDate() + amount); return dateKey(d); }
    function fmtDate(key, options) { if (!key) return ""; return parseDate(key).toLocaleDateString("pt-BR", options || { day: "2-digit", month: "short" }).replace(".", ""); }
    function monthLabel(key) { return parseDate(key).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }); }
    function money(value) { return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }
    function uid() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`; }
    function escapeHtml(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
    function areaName(key) { return AREAS[key] ? AREAS[key].title : key === "alimentacao" ? "Alimentação" : ""; }
    function getWeekStart(key) { const d = parseDate(key); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); return dateKey(d); }
    function periodDates(mode, key) {
      if (mode === "dia") return [key];
      if (mode === "semana") { const start = getWeekStart(key); return Array.from({ length: 7 }, (_, i) => addDays(start, i)); }
      const d = parseDate(key); const first = new Date(d.getFullYear(), d.getMonth(), 1, 12); const start = addDays(dateKey(first), -((first.getDay() + 6) % 7));
      return Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter(k => parseDate(k).getMonth() === d.getMonth());
    }
    function monthStart(key) { const d = parseDate(key); return dateKey(new Date(d.getFullYear(), d.getMonth(), 1, 12)); }
    function inRange(key, start, end) { return !!key && key >= start && key <= end; }
    function normalizeState(parsed) {
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Formato de dados inválido.");
      const fresh = EMPTY_STATE();
      Object.keys(fresh).forEach(key => { if (key === "version") return; fresh[key] = Array.isArray(parsed[key]) ? parsed[key] : []; });
      return fresh;
    }
    function showStateLoadError(error) {
      renderHtml(app, `<main style="padding:32px;font:14px system-ui;color:#7d3029"><h1>Não foi possível abrir seus dados</h1><p>O conteúdo salvo parece inválido ou indisponível. Para evitar substituir seus registros, a Central não carregou dados vazios automaticamente.</p><p>${escapeHtml(error.message)}</p></main>`);
    }
    function saveState(nextState) {
      return stateStore.saveState(nextState);
    }
    function showToast(text, error) {
      let el = document.getElementById("toast");
      if (!el) { el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
      el.className = `toast${error ? " error" : ""}`;
      el.textContent = text;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.remove(), 3400);
    }
    function normalizeText(value) { return String(value || "").toLowerCase().trim(); }
    function areaForCollection(key, record) {
      if (key === "tasks" || key === "steps" || key === "habits" || key === "habitLogs") return record.area || "";
      if (key === "study" || key === "readings") return "estudo";
      if (key === "focus" || key === "impacts") return "trabalho";
      if (key === "workouts" || key === "cardio") return "academia";
      if (key === "projects" || key === "writing" || key === "hobbyLogs") return "hobbies";
      if (["appointments", "water", "medicines", "healthNotes"].includes(key)) return "saude";
      if (["recipes", "mealPrep", "menu", "shopping"].includes(key)) return "alimentacao";
      if (["expenses", "deposits", "savingsGoals"].includes(key)) return "financas";
      return record.area || "";
    }
    function inCurrentMonth(key) { return !!key && key.slice(0, 7) === calendarDate.slice(0, 7); }
    function listFor(key, area) {
      return (state[key] || []).filter(record => !area || area === "all" || areaForCollection(key, record) === area);
    }
    function activeHabits(area) { return listFor("habits", area); }
    function logsForHabit(habit, start, end) {
      return state.habitLogs.filter(log => normalizeText(log.title) === normalizeText(habit.title) && log.area === habit.area && inRange(log.date, start, end));
    }
    function habitCount(habit, key) {
      if (habit.cadence === "Semanal") { const s = getWeekStart(key); return logsForHabit(habit, s, addDays(s, 6)).reduce((sum, r) => sum + Number(r.amount || 1), 0); }
      if (habit.cadence === "Mensal") return logsForHabit(habit, monthStart(key), dateKey(new Date(parseDate(key).getFullYear(), parseDate(key).getMonth() + 1, 0, 12))).reduce((sum, r) => sum + Number(r.amount || 1), 0);
      return logsForHabit(habit, key, key).reduce((sum, r) => sum + Number(r.amount || 1), 0);
    }
    function habitGoal(habit) { return Math.max(1, Number(habit.target) || 1); }
    function completionForArea(area) {
      const items = [...listFor("steps", area), ...listFor("tasks", area), ...listFor("habits", area)];
      if (!items.length) return 0;
      const done = items.reduce((sum, item) => {
        if (item.done) return sum + 1;
        if (item.cadence) return sum + Math.min(habitCount(item, today()) / habitGoal(item), 1);
        return sum;
      }, 0);
      return Math.round(done / items.length * 100);
    }
    function countCompleted(tasks, start, end) { return tasks.filter(x => x.done && inRange(x.date, start, end)).length; }
    function buildAgenda(date) {
      const items = [];
      state.events.filter(x => x.date === date).forEach(x => items.push({ time: x.time, title: x.title, area: areaName(x.area), type: "Evento", notes: x.notes, done: x.done, key: "events", id: x.id }));
      state.appointments.filter(x => x.date === date).forEach(x => items.push({ time: x.time, title: x.title, area: "Saúde", type: "Consulta / exame", notes: x.professional || x.status, key: "appointments", id: x.id }));
      state.tasks.filter(x => x.date === date).forEach(x => items.push({ title: x.title, area: areaName(x.area), type: "Tarefa", done: x.done, key: "tasks", id: x.id }));
      state.steps.filter(x => x.date === date).forEach(x => items.push({ title: x.title, area: areaName(x.area), type: "Passo", done: x.done, key: "steps", id: x.id }));
      state.workouts.filter(x => x.date === date).forEach(x => items.push({ title: x.title, area: "Academia", type: "Treino", done: x.done, key: "workouts", id: x.id }));
      state.cardio.filter(x => x.date === date).forEach(x => items.push({ title: x.title, area: "Academia", type: "Cardio", done: x.done, key: "cardio", id: x.id }));
      state.habitLogs.filter(x => x.date === date).forEach(x => items.push({ title: x.title, area: areaName(x.area), type: `Hábito · ${x.amount || 1}`, key: "habitLogs", id: x.id }));
      state.medicines.filter(m => medicineScheduled(m, date)).forEach(m => items.push({ title: `Medicamento: ${m.title}`, area: "Saúde", type: "Lembrete", notes: m.time || "", key: "medicines", id: m.id }));
      state.menu.filter(x => x.date === date).forEach(x => items.push({ title: x.title, area: "Alimentação", type: x.meal || "Cardápio", done: x.done, key: "menu", id: x.id }));
      [["focus", "Foco / entrega"], ["impacts", "Impacto profissional"], ["study", "Estudo"], ["readings", "Leitura"], ["writing", "Escrita"], ["hobbyLogs", "Hobby"], ["water", "Água"], ["mealPrep", "Meal prep"], ["shopping", "Mercado"], ["expenses", "Despesa"], ["deposits", "Cofrinho"], ["healthNotes", "Observação de saúde"]].forEach(([key, type]) => {
        (state[key] || []).filter(x => x.date === date).forEach(x => items.push({ title: x.title || (key === "water" ? `${x.amount || 0} garrafa(s)` : type), area: areaName(areaForCollection(key, x)), type, notes: x.notes || x.impact || "", done: x.done, key, id: x.id }));
      });
      return items.sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
    }
    function medicineScheduled(m, date) {
      if (!m.days) return false;
      const day = WEEKDAYS[parseDate(date).getDay()].toLowerCase();
      const words = normalizeText(m.days).split(/[,;\s]+/).filter(Boolean);
      return words.includes("todos") || words.includes("diario") || words.includes("diária") || words.includes("diaria") || words.some(w => w.slice(0, 3) === day.toLowerCase().slice(0, 3));
    }
    function checkMedicineNotifications() {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const now = new Date(); const date = dateKey(now); const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const minuteKey = `${date} ${hm}`;
      if (notifiedThisMinute === minuteKey) return;
      notifiedThisMinute = minuteKey;
      state.medicines.filter(m => medicineScheduled(m, date) && m.time === hm).forEach(m => {
        try { new Notification("Lembrete de medicamento", { body: m.title, tag: `${m.id}-${date}-${hm}` }); }
        catch (error) { showToast(`Não foi possível mostrar a notificação: ${error.message}`, true); }
      });
    }
    function navButton(key, icon, label, sub) {
      const active = page === key || (sub && page === sub);
      return `<button class="nav-item${active ? " active" : ""}${sub ? " nav-sub" : ""}" data-page="${escapeHtml(key)}">${!sub ? `<span class="nav-icon">${icon}</span>` : ""}${escapeHtml(label)}</button>`;
    }
    function renderShell() {
      const title = page === "home" ? "Início" : page === "agenda" ? "Agenda conectada" : page === "alimentacao" ? "Alimentação" : (AREAS[page] && AREAS[page].title) || "Central";
      renderHtml(app, `
        <aside class="sidebar" id="sidebar">
          <div class="brand"><div class="brand-mark">✿</div><div><strong>Verdant</strong><small>2027 · espaço da Raysa</small></div></div>
          <div class="nav-label">Visão geral</div>
          <nav class="nav-list">${navButton("home", "⌂", "Página inicial")}${navButton("agenda", "▦", "Agenda conectada")}</nav>
          <div class="nav-label">Minhas pastas</div>
          <nav class="nav-list">${Object.keys(AREAS).map(k => navButton(k, AREAS[k].icon, AREAS[k].title)).join("")}</nav>
          <div class="sidebar-foot"><div class="identity-note">“Organizada e menos ansiosa por falta de controle, um passo de cada vez.”<small>Visão de identidade · 2027</small></div></div>
        </aside>
        <main class="main">
          <div class="topbar">
            <div style="display:flex;align-items:center;gap:9px"><button class="icon-button mobile-menu" id="menu-toggle" aria-label="Abrir menu">☰</button><span class="crumb">${escapeHtml(title)} <span style="color:#abb4ac">/</span> Raysa</span></div>
            <div class="top-actions"><span class="today-pill">${new Date().toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span><button class="button small" id="export-data">Exportar dados</button><button class="button small" id="import-data">Importar</button><input type="file" id="import-file" accept="application/json,.json" hidden></div>
          </div>
          <div id="view"></div>
          <div class="footer-note"><span id="save-status" class="sync-status" data-status="${saveStatus}" role="status" aria-live="polite">${escapeHtml(saveStatusText)}</span> · Cópia local com sincronização pela API quando disponível.</div>
        </main>`);
      app.querySelectorAll("[data-page]").forEach(btn => btn.addEventListener("click", () => navigate(btn.dataset.page)));
      document.getElementById("menu-toggle").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
      document.getElementById("export-data").addEventListener("click", exportData);
      document.getElementById("import-data").addEventListener("click", () => document.getElementById("import-file").click());
      document.getElementById("import-file").addEventListener("change", importData);
      renderPage();
    }
    function navigate(next, sub) {
      page = next; subpage = sub || "";
      if (next === "alimentacao") subpage = "alimentacao";
      filterQuery = "";
      renderShell();
      const sidebar = document.getElementById("sidebar");
      if (sidebar) sidebar.classList.remove("open");
    }
    function renderPage() {
      const root = document.getElementById("view");
      if (!root) return;
      if (page === "home") renderHtml(root, renderHome());
      else if (page === "agenda") renderHtml(root, renderAgenda());
      else renderHtml(root, renderAreaPage(page));
      bindPageEvents(root);
    }
    function pageHeader(kicker, title, subtitle, actions) {
      return `<div class="section-heading" style="margin:0 0 20px;align-items:flex-end"><div><div class="eyebrow">${escapeHtml(kicker)}</div><h1 class="page-title">${escapeHtml(title)}</h1><p class="page-subtitle">${escapeHtml(subtitle)}</p></div><div class="toolbar">${actions || ""}</div></div>`;
    }
    function renderHome() {
      const date = today(), agenda = buildAgenda(date);
      const completedToday = state.tasks.filter(x => x.date === date && x.done).length + state.steps.filter(x => x.date === date && x.done).length;
      const waterToday = state.water.filter(x => x.date === date).reduce((s, x) => s + Number(x.amount || 0), 0);
      const monthExpenses = state.expenses.filter(x => inCurrentMonth(x.date)).reduce((s, x) => s + Number(x.amount || 0), 0);
      const activeToday = activeHabits("all").filter(h => h.cadence === "Diária");
      const habitsMet = activeToday.filter(h => habitCount(h, date) >= habitGoal(h)).length;
      const priorityCards = Object.keys(AREAS).map(key => {
        const a = AREAS[key], progress = completionForArea(key);
        return `<div class="card priority-card" data-page="${key}"><div class="folder-head"><span class="folder-icon" style="background:${a.color}">${a.icon}</span><strong>${escapeHtml(a.title)}</strong></div><p>${escapeHtml(a.description)}</p><div class="progress-row"><div class="progress"><span style="width:${progress}%"></span></div><b>${progress}%</b></div></div>`;
      }).join("");
      return `
        <div class="hero"><div class="hero-copy"><div class="eyebrow">Sua central · 2027</div><h1>Bom dia, Raysa.</h1><p>${new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · Um dia de cada vez, com clareza no que importa.</p></div><div class="hero-flower">✿</div></div>
        <div class="quick-actions">
          <button class="button primary" data-action="new-task">＋ Nova tarefa</button>
          <button class="button soft" data-action="water">＋ Registrar água</button>
          <button class="button soft" data-action="expense">＋ Lançar gasto</button>
          <button class="button soft" data-action="appointment">＋ Adicionar consulta</button>
          <button class="button" data-action="event">＋ Novo evento</button>
        </div>
        <div class="grid stats">
          ${stat("Concluído hoje", completedToday, "Tarefas e passos", "✓")}
          ${stat("Hábitos diários", `${habitsMet}/${activeToday.length}`, "Metas de hoje atingidas", "✿")}
          ${stat("Garrafas hoje", waterToday, "Registros de água", "◌")}
          ${stat("Despesas no mês", money(monthExpenses), "Lançamentos deste mês", "◈")}
        </div>
        <div class="section-heading"><div><h2>Meu Dia</h2><p>Agenda conectada e metas ativas</p></div><button class="button small" data-page="agenda">Abrir agenda →</button></div>
        <div class="today-layout">
          <div class="card"><div class="collection-head" style="margin-top:0"><h3>Hoje · ${fmtDate(date, { day: "numeric", month: "long" })}</h3><button class="button small" data-action="event">＋ Evento</button></div>${agendaMarkup(agenda)}</div>
          <div class="card"><div class="collection-head" style="margin-top:0"><h3>Metas diárias ativas</h3><button class="button small" data-page="saude">Ver áreas</button></div>${activeToday.length ? activeToday.map(h => habitCard(h, date)).join("") : `<div class="empty">Nenhuma meta diária cadastrada. Crie um hábito em uma das pastas para acompanhar seu dia.</div>`}</div>
        </div>
        <div class="section-heading"><div><h2>Progresso por prioridade</h2><p>Progresso baseado nos passos, tarefas e hábitos cadastrados</p></div></div>
        <div class="grid priority">${priorityCards}</div>
        <div class="section-heading"><div><h2>Suas pastinhas</h2><p>Abra uma área para planejar e registrar</p></div></div>
        <div class="folder-grid">${Object.keys(AREAS).map(key => `<button class="folder-link" style="background:${AREAS[key].color}" data-page="${key}"><span>${AREAS[key].icon}</span><strong>${escapeHtml(AREAS[key].title)}</strong><small>${escapeHtml(AREAS[key].description)}</small></button>`).join("")}</div>`;
    }
    function stat(label, value, foot, icon) { return `<div class="card stat-card"><div class="stat-top"><span>${escapeHtml(label)}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${escapeHtml(value)}</div><div class="stat-foot">${escapeHtml(foot)}</div></div>`; }
    function agendaMarkup(items) {
      if (!items.length) return `<div class="empty">Seu dia está sem itens na agenda. Você pode adicionar uma tarefa, consulta ou evento pelos atalhos.</div>`;
      return `<div class="agenda-list">${items.map(x => `<div class="agenda-item"><span class="time-marker">${escapeHtml(x.time || "—")}</span><div class="agenda-copy"><strong>${escapeHtml(x.title)}${x.done ? " · concluído" : ""}</strong><small>${escapeHtml([x.type, x.area, x.notes].filter(Boolean).join(" · "))}</small></div></div>`).join("")}</div>`;
    }
    function habitCard(habit, date) {
      const count = habitCount(habit, date), goal = habitGoal(habit), pct = Math.min(100, Math.round(count / goal * 100));
      return `<div style="padding:9px 0;border-bottom:1px solid #eef0e9"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><strong style="font-size:11px">${escapeHtml(habit.title)}</strong><div class="record-meta">${escapeHtml(`${count}/${goal} ${habit.unit || "vezes"} · ${habit.cadence}`)}</div></div><button class="button small soft" data-habit="${escapeHtml(habit.id)}">＋ Marcar</button></div><div class="progress" style="margin-top:8px"><span style="width:${pct}%"></span></div></div>`;
    }
    function areaGoalProgress(area, mode, key) {
      const start = mode === "dia" ? key : mode === "semana" ? getWeekStart(key) : monthStart(key);
      const end = mode === "dia" ? key : mode === "semana" ? addDays(start, 6) : dateKey(new Date(parseDate(key).getFullYear(), parseDate(key).getMonth() + 1, 0, 12));
      const tasks = [...listFor("tasks", area), ...listFor("steps", area)];
      const assigned = tasks.filter(x => inRange(x.date, start, end)).length;
      const completed = countCompleted(tasks, start, end);
      const habits = activeHabits(area);
      const habitProgress = habits.reduce((sum, h) => {
        const n = logsForHabit(h, start, end).reduce((s, l) => s + Number(l.amount || 1), 0);
        const days = Math.round((parseDate(end) - parseDate(start)) / 86400000) + 1;
        const weekCount = Math.ceil((days + ((parseDate(start).getDay() + 6) % 7)) / 7);
        const monthCount = (parseDate(end).getFullYear() - parseDate(start).getFullYear()) * 12 + parseDate(end).getMonth() - parseDate(start).getMonth() + 1;
        const target = habitGoal(h) * (h.cadence === "Diária" ? days : h.cadence === "Semanal" ? weekCount : monthCount);
        return sum + Math.min(n / target, 1);
      }, 0);
      const taskDenominator = assigned || 0;
      const achieved = completed + habitProgress;
      const total = taskDenominator + habits.length;
      return { assigned, completed, habits: habits.length, habitProgress, percent: total ? Math.round(achieved / total * 100) : 0 };
    }
    function renderPeriodControl() {
      return `<div class="toolbar"><div class="period-switch">${[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]].map(([v, label]) => `<button data-mode="${v}" class="${calendarMode === v ? "active" : ""}">${label}</button>`).join("")}</div><input class="date-control" type="date" id="calendar-date" value="${escapeHtml(calendarDate)}"></div>`;
    }
    function renderAgenda() {
      const period = periodDates(calendarMode, calendarDate);
      const start = calendarMode === "dia" ? calendarDate : calendarMode === "semana" ? getWeekStart(calendarDate) : monthStart(calendarDate);
      const end = calendarMode === "dia" ? calendarDate : calendarMode === "semana" ? addDays(start, 6) : dateKey(new Date(parseDate(calendarDate).getFullYear(), parseDate(calendarDate).getMonth() + 1, 0, 12));
      const tasks = [...state.tasks, ...state.steps].filter(x => inRange(x.date, start, end));
      const completed = countCompleted(tasks, start, end);
      const logs = state.habitLogs.filter(x => inRange(x.date, start, end));
      const appointments = state.appointments.filter(x => inRange(x.date, start, end));
      const events = state.events.filter(x => inRange(x.date, start, end));
      const periodCount = period.reduce((sum, date) => sum + buildAgenda(date).length, 0);
      let body;
      if (calendarMode === "dia") body = `<div class="card"><div class="collection-head" style="margin-top:0"><h3>${fmtDate(calendarDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h3><button class="button small" data-action="event">＋ Evento</button></div>${agendaMarkup(buildAgenda(calendarDate))}</div>`;
      else if (calendarMode === "semana") body = `<div class="week-grid">${period.map(date => {
        const list = buildAgenda(date);
        return `<button class="day-card ${date === today() ? "today" : ""} ${date === calendarDate ? "selected" : ""}" data-select-date="${date}"><strong>${fmtDate(date, { weekday: "short" })}</strong><small>${fmtDate(date, { day: "numeric", month: "short" })}</small><div class="day-dots">${list.slice(0, 10).map((_, i) => `<span class="day-dot" style="opacity:${.45 + (i % 4) * .13}"></span>`).join("")}</div><small style="display:block;margin-top:8px">${list.length ? `${list.length} item(ns)` : "Livre"}</small></button>`;
      }).join("")}</div><div class="card" style="margin-top:14px"><div class="collection-head" style="margin-top:0"><h3>Selecionado: ${fmtDate(calendarDate, { weekday: "long", day: "numeric", month: "long" })}</h3><button class="button small" data-action="event">＋ Evento</button></div>${agendaMarkup(buildAgenda(calendarDate))}</div>`;
      else {
        const d = parseDate(calendarDate), monthDays = periodDates("mes", calendarDate), pad = (parseDate(monthDays[0]).getDay() + 6) % 7;
        const cells = Array.from({ length: pad }, () => `<div></div>`).concat(monthDays.map(date => {
          const list = buildAgenda(date);
          return `<button class="month-day ${date === today() ? "today" : ""} ${date === calendarDate ? "selected" : ""}" data-select-date="${date}"><span>${parseDate(date).getDate()}</span>${list.length ? `<small>${list.length} item(ns)</small>` : ""}</button>`;
        }));
        body = `<div class="card"><div class="collection-head" style="margin-top:0"><h3 style="text-transform:capitalize">${escapeHtml(monthLabel(calendarDate))}</h3><button class="button small" data-action="event">＋ Evento</button></div><div class="month-grid">${["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"].map(x => `<div class="weekday-head">${x}</div>`).join("")}${cells.join("")}</div></div><div class="card" style="margin-top:14px"><div class="collection-head" style="margin-top:0"><h3>Selecionado: ${fmtDate(calendarDate, { weekday: "long", day: "numeric", month: "long" })}</h3></div>${agendaMarkup(buildAgenda(calendarDate))}</div>`;
      }
      return `${pageHeader("Tempo com intenção", "Agenda conectada", "Tarefas, hábitos registrados, consultas, medicamentos, treinos, eventos e cardápio em um só lugar.", renderPeriodControl())}
        <div class="grid stats">${stat("Itens na agenda", periodCount, "Registros datados no período", "▦")}${stat("Tarefas concluídas", `${completed}/${tasks.length}`, "Passos e tarefas datados", "✓")}${stat("Hábitos registrados", logs.length, "Marcações no período", "✿")}${stat("Consultas / exames", appointments.length, "No período selecionado", "✿")}</div>
        <div class="section-heading"><div><h2>${calendarMode === "dia" ? "Visão do dia" : calendarMode === "semana" ? "Visão da semana" : "Visão do mês"}</h2><p>${escapeHtml(fmtDate(start))}${start !== end ? ` — ${escapeHtml(fmtDate(end))}` : ""}</p></div><button class="button small" data-action="new-task">＋ Tarefa</button></div>${body}`;
    }
    function renderAreaPage(area) {
      if (area === "alimentacao") return renderFoodPage();
      if (!AREAS[area]) return `<div class="notice pink">Esta área não foi encontrada.</div>`;
      const a = AREAS[area];
      const sub = subpage;
      const introActions = `<button class="button primary" data-action="add-step" data-area="${area}">＋ Novo passo</button><button class="button" data-action="new-task" data-area="${area}">＋ Tarefa</button>`;
      let extra = "";
      if (area === "trabalho" && sub === "impacto") extra = collection("impacts", "trabalho");
      else if (area === "trabalho" && sub === "foco") extra = collection("focus", "trabalho");
      else if (area === "estudo" && sub === "trilhas") extra = `<div class="notice green">Organize sessões em Faculdade, Concurso e Inglês. Os registros também alimentam a agenda e os resumos semanais e mensais.</div>${collection("study", "estudo")}`;
      else if (area === "estudo" && sub === "leitura") extra = `<div class="notice">Referência editável: meta de leitura de pelo menos 5 páginas, 3 vezes por semana. Crie um hábito de leitura semanal e registre as páginas lidas.</div>${readingSummary()}${collection("readings", "estudo")}`;
      else if (area === "academia" && sub === "historico") extra = `${workoutSummary()}${collection("workouts", "academia")}`;
      else if (area === "academia" && sub === "cardio") extra = `<div class="notice">Meta de referência: 3 sessões de cardio por semana + 1 sessão extra opcional.</div>${cardioSummary()}${collection("cardio", "academia")}`;
      else if (area === "saude") extra = healthContent();
      else if (area === "financas") extra = financeContent();
      else if (area === "hobbies" && sub === "ideias") extra = collection("projects", "hobbies");
      else if (area === "hobbies" && sub === "diario") extra = writingSummary() + collection("writing", "hobbies");
      else extra = areaOverview(area);
      const activeTab = sub || "visao";
      const subButtons = a.subs.length ? `<div class="subnav"><button class="${activeTab === "visao" ? "active" : ""}" data-sub="">Visão geral</button>${a.subs.map(([k, label]) => `<button class="${activeTab === k ? "active" : ""}" data-sub="${k}">${escapeHtml(label)}</button>`).join("")}</div>` : "";
      let overview = `<div class="card"><div class="metric-strip area-period">${areaMetricMarkup(area)}</div></div>`;
      const common = (sub && sub !== "visao") ? "" : `<div class="grid two"><div>${collection("steps", area)}</div><div>${collection("tasks", area)}</div></div><div class="grid two"><div>${habitSection(area)}</div><div>${areaSpecificMini(area)}</div></div>`;
      return `${pageHeader("Pasta de prioridade", a.title, a.description, introActions)}${subButtons}${overview}${sub && sub !== "visao" ? extra : common}<div style="margin-top:16px">${sub && sub !== "visao" ? `<div class="section-heading"><h2>Metas e organização da área</h2></div><div class="grid two">${collection("steps", area)}${collection("tasks", area)}</div>` : extraCollections(area)}</div>`;
    }
    function areaMetricMarkup(area) {
      const count = completionForArea(area);
      return `<div class="metric"><small>Progresso geral</small><strong>${count}%</strong><div class="progress"><span style="width:${count}%"></span></div></div>${["dia","semana","mes"].map(mode => { const label = mode === "dia" ? "Registros hoje" : mode === "semana" ? "Registros na semana" : "Registros no mês"; return `<div class="metric"><small>${label}</small><strong>${areaActivityCount(area, mode, today())}</strong></div>`; }).join("")}`;
    }
    function areaActivityCount(area, mode, key) {
      const start = mode === "dia" ? key : mode === "semana" ? getWeekStart(key) : monthStart(key);
      const end = mode === "dia" ? key : mode === "semana" ? addDays(start, 6) : dateKey(new Date(parseDate(key).getFullYear(), parseDate(key).getMonth() + 1, 0, 12));
      return Object.keys(SCHEMAS).reduce((total, collectionKey) => total + (state[collectionKey] || []).filter(record => areaForCollection(collectionKey, record) === area && inRange(record.date, start, end)).length, 0);
    }
    function areaOverview(area) {
      if (area === "trabalho") return `${collection("impacts", "trabalho")}${collection("focus", "trabalho")}`;
      if (area === "estudo") return `${collection("study", "estudo")}${readingSummary()}${collection("readings", "estudo")}`;
      if (area === "academia") return `${workoutSummary()}${collection("workouts", "academia")}${cardioSummary()}${collection("cardio", "academia")}`;
      if (area === "hobbies") return `${collection("projects", "hobbies")}${hobbySummary()}${collection("hobbyLogs", "hobbies")}${writingSummary()}${collection("writing", "hobbies")}`;
      return "";
    }
    function extraCollections(area) {
      if (area === "trabalho") return `<div class="grid two">${collection("impacts", "trabalho")}${collection("focus", "trabalho")}</div>`;
      if (area === "estudo") return `<div class="grid two">${collection("study", "estudo")}${collection("readings", "estudo")}</div>`;
      if (area === "academia") return `<div class="grid two">${collection("workouts", "academia")}${collection("cardio", "academia")}</div>`;
      if (area === "saude") return healthContent();
      if (area === "financas") return financeContent();
      if (area === "hobbies") return `<div class="grid two">${collection("projects", "hobbies")}${collection("hobbyLogs", "hobbies")}</div>${collection("writing", "hobbies")}`;
      return "";
    }
    function collection(key, area, opts) {
      opts = opts || {};
      const schema = SCHEMAS[key];
      let items = (state[key] || []).filter(r => !area || area === "all" || areaForCollection(key, r) === area);
      if (filterQuery) items = items.filter(r => JSON.stringify(r).toLowerCase().includes(filterQuery.toLowerCase()));
      const heading = opts.title || schema.title;
      const addButton = opts.hideAdd ? "" : `<button class="button small" data-add="${key}" data-area="${area || ""}">＋ Adicionar</button>`;
      return `<section class="card" style="margin-bottom:13px"><div class="collection-head" style="margin-top:0"><div><h3>${escapeHtml(heading)}</h3><small>${items.length} registro(s)</small></div>${addButton}</div>${items.length ? `<div class="item-list">${items.slice().sort(sortRecords).map(r => recordMarkup(key, r)).join("")}</div>` : `<div class="empty">Ainda não há registros. Adicione o primeiro item quando quiser.</div>`}</section>`;
    }
    function sortRecords(a, b) { return (a.date || "").localeCompare(b.date || "") || String(a.title || "").localeCompare(String(b.title || ""), "pt-BR"); }
    function recordMarkup(key, record) {
      const schema = SCHEMAS[key], title = key === "water" ? `${record.amount || 0} garrafa(s)` : record[schema.titleKey] || schema.title;
      const meta = schema.meta ? schema.meta(record) : "";
      const isDone = schema.done ? !!record.done : false;
      const extra = key === "habits" ? `<button class="button small soft" data-habit="${escapeHtml(record.id)}">＋ Marcar hoje</button>` : "";
      const recipeAction = key === "recipes" ? `<button class="button small soft" data-generate-recipe="${escapeHtml(record.id)}">＋ Mercado</button>` : "";
      return `<div class="record">${schema.done ? `<input class="check" type="checkbox" aria-label="${record.done ? "Reabrir" : (schema.doneLabel || "Concluir")}" data-toggle="${key}" data-id="${escapeHtml(record.id)}" ${record.done ? "checked" : ""}>` : ""}<div class="record-main"><div class="record-title ${isDone ? "done" : ""}">${escapeHtml(title)}</div><div class="record-meta">${escapeHtml(meta)}</div>${record.kind || record.track ? `<span class="badge">${escapeHtml(record.kind || record.track)}</span>` : ""}</div><div class="record-actions">${extra}${recipeAction}<button class="button small" aria-label="Editar" data-edit="${key}" data-id="${escapeHtml(record.id)}">Editar</button><button class="button small danger" aria-label="Apagar" data-delete="${key}" data-id="${escapeHtml(record.id)}">×</button></div></div>`;
    }
    function habitSection(area) {
      const habits = activeHabits(area);
      return `<section class="card" style="margin-bottom:13px"><div class="collection-head" style="margin-top:0"><div><h3>Hábitos</h3><small>Metas diárias, semanais ou mensais</small></div><button class="button small" data-add="habits" data-area="${area}">＋ Hábito</button></div>${habits.length ? `<div class="item-list">${habits.map(h => `<div class="record"><div class="record-main"><div class="record-title">${escapeHtml(h.title)}</div><div class="record-meta">${escapeHtml(`${habitCount(h, today())}/${habitGoal(h)} ${h.unit || "vezes"} · ${h.cadence}`)}</div><div class="progress" style="margin-top:8px"><span style="width:${Math.min(100, habitCount(h, today()) / habitGoal(h) * 100)}%"></span></div></div><div class="record-actions"><button class="button small soft" data-habit="${escapeHtml(h.id)}">＋ Marcar</button><button class="button small" data-edit="habits" data-id="${escapeHtml(h.id)}">Editar</button><button class="button small danger" data-delete="habits" data-id="${escapeHtml(h.id)}">×</button></div></div>`).join("")}</div>` : `<div class="empty">Cadastre hábitos com metas diárias, semanais ou mensais. Os registros alimentam os resumos e a agenda.</div>`}</section>${collection("habitLogs", area)}`;
    }
    function areaSpecificMini(area) {
      if (area === "trabalho") return `<div class="card"><div class="collection-head" style="margin-top:0"><h3>Foco & motivação</h3><button class="button small" data-add="focus">＋ Registrar</button></div><div class="empty">Registre tempo de foco e entregas para visualizar consistência e impacto.</div></div>`;
      if (area === "estudo") return `<div class="card"><div class="collection-head" style="margin-top:0"><h3>Trilhas</h3><button class="button small" data-add="study">＋ Sessão</button></div><div class="empty">Faculdade · Concurso · Inglês — sessões registradas por data.</div></div>`;
      if (area === "academia") return `<div class="card"><div class="metric-strip"><div class="metric"><small>Treinos nesta semana</small><strong>${state.workouts.filter(x => x.date >= getWeekStart(today()) && x.date <= addDays(getWeekStart(today()), 6)).length}/5</strong></div><div class="metric"><small>Cardio nesta semana</small><strong>${state.cardio.filter(x => x.date >= getWeekStart(today()) && x.date <= addDays(getWeekStart(today()), 6)).length}/3</strong></div></div><div class="notice" style="margin-bottom:0">Metas de referência editáveis no seu planejamento: 5 treinos e 3 cardios/semana (+1 extra opcional).</div></div>`;
      if (area === "saude") return `<div class="card"><div class="collection-head" style="margin-top:0"><h3>Cuidados de hoje</h3><button class="button small" data-action="water">＋ Água</button></div><div class="metric-strip"><div class="metric"><small>Garrafas hoje</small><strong>${state.water.filter(x => x.date === today()).reduce((s,x)=>s+Number(x.amount||0),0)}</strong></div><div class="metric"><small>Medicamentos previstos</small><strong>${state.medicines.filter(m => medicineScheduled(m, today())).length}</strong></div></div></div>`;
      if (area === "financas") return `<div class="card"><div class="notice green">Visibilidade sem julgamento: registre valores reais quando estiver pronta. Nenhum valor pessoal foi pré-preenchido.</div></div>`;
      return `<div class="card"><div class="metric-strip"><div class="metric"><small>Bicicleta nesta semana</small><strong>${hobbyCount("Bicicleta", "semana")}</strong></div><div class="metric"><small>Desenho nesta semana</small><strong>${hobbyCount("Desenho", "semana")}</strong></div><div class="metric"><small>Escrita hoje</small><strong>${state.writing.filter(x => x.date === today()).length}</strong></div></div></div>`;
    }
    function healthContent() {
      const water = state.water.filter(x => x.date === today()).reduce((s, x) => s + Number(x.amount || 0), 0);
      const dueMeds = state.medicines.filter(m => medicineScheduled(m, today()));
      return `<div class="grid two"><div class="card"><div class="collection-head" style="margin-top:0"><h3>Consultas, exames e agendamentos</h3><button class="button small" data-add="appointments">＋ Consulta</button></div>${collection("appointments", "saude", { hideAdd: true })}</div><div><div class="card"><div class="collection-head" style="margin-top:0"><h3>Água · hoje</h3><button class="button small soft" data-action="water">＋ Garrafinha</button></div><div class="metric-strip"><div class="metric"><small>Garrafas registradas</small><strong>${water}</strong></div><div class="metric"><small>Volume conhecido</small><strong>${volumeWaterToday()}</strong></div></div></div>${collection("water", "saude")}</div></div>
        <div class="section-heading"><div><h2>Medicamento semanal</h2><p>Lembrete visual nos dias configurados. Notificação de navegador opcional.</p></div><div class="toolbar"><button class="button small" data-action="notifications">Ativar notificações</button><button class="button small" data-add="medicines">＋ Medicamento</button></div></div>
        ${dueMeds.length ? `<div class="notice pink">Lembrete de hoje: ${dueMeds.map(m => `${escapeHtml(m.title)}${m.time ? ` às ${escapeHtml(m.time)}` : ""}`).join(" · ")}</div>` : `<div class="notice green">Nenhum lembrete de medicamento configurado para hoje. Você pode definir dias e horário em um registro.</div>`}
        ${collection("medicines", "saude")}${collection("healthNotes", "saude")}
        <div class="section-heading"><div><h2>Alimentação</h2><p>Meal prep, receitas, cardápio e mercado integrados.</p></div><button class="button small primary" data-page="alimentacao">Abrir alimentação →</button></div>`;
    }
    function volumeWaterToday() {
      const ml = state.water.filter(x => x.date === today()).reduce((s, x) => s + Number(x.amount || 0) * Number(x.size || 0), 0);
      return ml ? `${(ml / 1000).toLocaleString("pt-BR")} L` : "—";
    }
    function renderFoodPage() {
      const monthSpend = state.shopping.filter(x => x.done && inCurrentMonth(x.date)).reduce((s, x) => s + Number(x.price || 0), 0);
      const budget = 400, remaining = Math.max(0, budget - monthSpend);
      return `${pageHeader("Cuidado que nutre", "Alimentação", "Meal prep, receitas, cardápio da semana e compras em um só lugar.", `<button class="button primary" data-add="recipes">＋ Nova receita</button>`)}
        <div class="card" style="margin-bottom:14px"><div class="section-heading" style="margin:0 0 10px"><div><h2>Orçamento mensal de mercado</h2><p>Referência configurada: R$ 400,00 · considerando itens marcados como comprados</p></div></div><div class="metric-strip"><div class="metric"><small>Gasto neste mês</small><strong>${money(monthSpend)}</strong></div><div class="metric"><small>Quanto falta</small><strong>${money(remaining)}</strong></div><div class="metric"><small>Orçamento</small><strong>${money(budget)}</strong></div></div><div class="progress" style="margin-top:13px;height:8px"><span style="width:${Math.min(100, monthSpend / budget * 100)}%;background:${monthSpend > budget ? "#c56d59" : "#7ba184"}"></span></div></div>
        <div class="grid two">${collection("mealPrep", "alimentacao")}${collection("recipes", "alimentacao")}</div>
        <div class="section-heading"><div><h2>Cardápio da semana</h2><p>Itens com data também aparecem na agenda conectada.</p></div><button class="button small" data-add="menu">＋ Refeição</button></div>${collection("menu", "alimentacao", { hideAdd: true })}
        <div class="section-heading"><div><h2>Lista de mercado</h2><p>Adicione itens manualmente ou gere a lista a partir de uma receita.</p></div><button class="button small" data-add="shopping">＋ Item</button></div>${collection("shopping", "alimentacao", { hideAdd: true })}`;
    }
    function financeContent() {
      const current = state.expenses.filter(x => inCurrentMonth(x.date));
      const total = current.reduce((s, x) => s + Number(x.amount || 0), 0);
      const categoryTotal = name => current.filter(x => x.category === name).reduce((s, x) => s + Number(x.amount || 0), 0);
      const saved = state.deposits.reduce((s, x) => s + Number(x.amount || 0), 0);
      const targets = state.savingsGoals.reduce((s, x) => s + Number(x.target || 0), 0);
      const balance = saved - total;
      return `<div class="grid stats">${stat("Despesas do mês", money(total), "Registros no mês atual", "◈")}${stat("Saldo registrado", money(balance), "Guardado total − despesas do mês", "＋")}${stat("No cofrinho", money(saved), "Depósitos registrados", "▣")}${stat("Metas financeiras", money(targets), "Valor necessário somado", "◎")}</div>
        <div class="section-heading"><div><h2>Despesas por tipo</h2><p>Fixas, variáveis, extras e lazer · mês atual</p></div><button class="button small primary" data-add="expenses">＋ Lançar despesa</button></div>
        <div class="metric-strip" style="margin-bottom:14px">${["Fixa","Variável","Extra","Lazer"].map(c => `<div class="metric"><small>${c}</small><strong>${money(categoryTotal(c))}</strong></div>`).join("")}</div>
        ${collection("expenses", "financas")}
        <div class="grid two"><div>${collection("savingsGoals", "financas")}${state.savingsGoals.map(g => { const amount = state.deposits.filter(d => d.goal && normalizeText(d.goal) === normalizeText(g.title)).reduce((s,d)=>s+Number(d.amount||0),0); const pc = g.target ? Math.min(100, amount / Number(g.target) * 100) : 0; return `<div class="card" style="margin-bottom:12px"><div class="progress-row"><strong>${escapeHtml(g.title)}</strong><span>${Math.round(pc)}%</span></div><div class="progress" style="margin-top:8px"><span style="width:${pc}%"></span></div><div class="record-meta">${money(amount)} de ${money(g.target)}</div></div>`; }).join("")}</div>${collection("deposits", "financas")}</div>`;
    }
    function workoutSummary() {
      const start = getWeekStart(today()), end = addDays(start, 6), sessions = state.workouts.filter(x => inRange(x.date, start, end));
      const muscle = {};
      sessions.forEach(x => String(x.muscles || "").split(/[,;/]/).map(s => s.trim()).filter(Boolean).forEach(m => muscle[m] = (muscle[m] || 0) + 1));
      const list = Object.keys(muscle).sort((a,b) => muscle[b] - muscle[a]).map(x => `${x} (${muscle[x]})`).join(" · ");
      return `<div class="card" style="margin-bottom:13px"><div class="metric-strip"><div class="metric"><small>Treinos nesta semana</small><strong>${sessions.length}/5</strong></div><div class="metric"><small>Meta de frequência</small><strong>${Math.min(100, Math.round(sessions.length / 5 * 100))}%</strong></div><div class="metric"><small>Mais trabalhados</small><strong style="font:500 13px Inter">${escapeHtml(list || "Sem registros")}</strong></div></div><div class="progress" style="margin-top:10px"><span style="width:${Math.min(100, sessions.length / 5 * 100)}%"></span></div></div>`;
    }
    function cardioSummary() {
      const start = getWeekStart(today()), end = addDays(start, 6), n = state.cardio.filter(x => inRange(x.date, start, end)).length;
      return `<div class="card" style="margin-bottom:13px"><div class="metric-strip"><div class="metric"><small>Sessões nesta semana</small><strong>${n}/3</strong></div><div class="metric"><small>Até a meta base</small><strong>${Math.max(0, 3-n)}</strong></div><div class="metric"><small>Extra opcional</small><strong>${n > 3 ? `${n-3} concluído(s)` : "1 disponível"}</strong></div></div><div class="progress" style="margin-top:10px"><span style="width:${Math.min(100, n / 3 * 100)}%"></span></div></div>`;
    }
    function readingSummary() {
      const start = getWeekStart(today()), end = addDays(start, 6), reads = state.readings.filter(x => inRange(x.date, start, end));
      const pages = reads.reduce((s,x)=>s+Number(x.pages||0),0);
      return `<div class="card" style="margin-bottom:13px"><div class="metric-strip"><div class="metric"><small>Páginas nesta semana</small><strong>${pages}/15+</strong></div><div class="metric"><small>Sessões de leitura</small><strong>${reads.length}/3</strong></div><div class="metric"><small>Meta de referência</small><strong>5 páginas · 3x</strong></div></div><div class="progress" style="margin-top:10px"><span style="width:${Math.min(100, pages / 15 * 100)}%"></span></div></div>`;
    }
    function hobbyCount(title, mode) {
      const start = mode === "dia" ? today() : mode === "semana" ? getWeekStart(today()) : monthStart(today());
      const end = mode === "dia" ? start : mode === "semana" ? addDays(start, 6) : dateKey(new Date(parseDate(start).getFullYear(), parseDate(start).getMonth()+1, 0, 12));
      return state.hobbyLogs.filter(x => x.title === title && inRange(x.date, start, end)).length;
    }
    function hobbySummary() {
      return `<div class="card" style="margin-bottom:13px"><div class="metric-strip"><div class="metric"><small>Bicicleta · semana</small><strong>${hobbyCount("Bicicleta","semana")}/1</strong></div><div class="metric"><small>Desenho · semana</small><strong>${hobbyCount("Desenho","semana")}/1</strong></div><div class="metric"><small>Escrita · hoje</small><strong>${state.writing.filter(x => x.date === today()).length}</strong></div></div><div class="notice" style="margin-bottom:0">Metas de referência: bicicleta e desenho ao menos 1x por semana; escrita diária. Ajuste livremente criando hábitos.</div></div>`;
    }
    function writingSummary() {
      const count = state.writing.filter(x => x.date === today()).length;
      return `<div class="card" style="margin-bottom:13px"><div class="metric-strip"><div class="metric"><small>Entradas de hoje</small><strong>${count}</strong></div><div class="metric"><small>Meta</small><strong>Diária</strong></div><div class="metric"><small>Caract. hoje</small><strong>${state.writing.filter(x => x.date === today()).reduce((s,x)=>s+(x.text||"").length,0)}</strong></div></div></div>`;
    }
    function bindPageEvents(root) {
      root.querySelectorAll("[data-page]").forEach(btn => btn.addEventListener("click", () => navigate(btn.dataset.page)));
      root.querySelectorAll("[data-sub]").forEach(btn => btn.addEventListener("click", () => { subpage = btn.dataset.sub || ""; renderPage(); }));
      root.querySelectorAll("[data-add]").forEach(btn => btn.addEventListener("click", () => openEditor(btn.dataset.add, null, btn.dataset.area || "")));
      root.querySelectorAll("[data-edit]").forEach(btn => btn.addEventListener("click", () => openEditor(btn.dataset.edit, btn.dataset.id)));
      root.querySelectorAll("[data-delete]").forEach(btn => btn.addEventListener("click", () => deleteRecord(btn.dataset.delete, btn.dataset.id)));
      root.querySelectorAll("[data-toggle]").forEach(input => input.addEventListener("change", () => toggleRecord(input.dataset.toggle, input.dataset.id, input.checked)));
      root.querySelectorAll("[data-habit]").forEach(btn => btn.addEventListener("click", () => logHabit(btn.dataset.habit)));
      root.querySelectorAll("[data-action]").forEach(btn => btn.addEventListener("click", () => runAction(btn.dataset.action, btn.dataset.area || "")));
      root.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", () => { calendarMode = btn.dataset.mode; renderPage(); }));
      const dateInput = root.querySelector("#calendar-date");
      if (dateInput) dateInput.addEventListener("change", () => { calendarDate = dateInput.value || today(); renderPage(); });
      root.querySelectorAll("[data-select-date]").forEach(btn => btn.addEventListener("click", () => { calendarDate = btn.dataset.selectDate; renderPage(); }));
      root.querySelectorAll("[data-generate-recipe]").forEach(btn => btn.addEventListener("click", () => generateShopping(btn.dataset.generateRecipe)));
      root.querySelectorAll("[data-search]").forEach(input => input.addEventListener("input", () => { filterQuery = input.value; renderPage(); const fresh = document.querySelector("[data-search]"); if (fresh) { fresh.focus(); fresh.setSelectionRange(filterQuery.length, filterQuery.length); } }));
    }
    function runAction(action, area) {
      if (action === "new-task") openEditor("tasks", null, area || defaultArea());
      else if (action === "water") openEditor("water", null, "saude", { date: today(), amount: 1 });
      else if (action === "expense") openEditor("expenses", null, "financas", { date: today() });
      else if (action === "appointment") openEditor("appointments", null, "saude");
      else if (action === "event") openEditor("events", null, area || defaultArea(), { date: today() });
      else if (action === "add-step") openEditor("steps", null, area || defaultArea());
      else if (action === "notifications") enableNotifications();
    }
    function defaultArea() { return AREAS[page] ? page : ""; }
    function openEditor(key, id, area, defaults) {
      const schema = SCHEMAS[key];
      if (!schema) { showToast("Este tipo de registro não está disponível.", true); return; }
      const record = id ? state[key].find(r => r.id === id) : null;
      if (id && !record) { showToast("O registro não foi encontrado.", true); return; }
      const seed = Object.assign({}, record || {}, defaults || {});
      if (area && !seed.area && ["tasks", "steps", "habits", "habitLogs"].includes(key)) seed.area = area;
      if (["tasks", "steps", "habits", "events"].includes(key) && !seed.area && !record) seed.area = area || defaultArea();
      if (["water", "expenses", "events", "menu", "workouts", "cardio", "focus", "study", "readings", "writing", "hobbyLogs"].includes(key) && !seed.date) seed.date = today();
      if (key === "habits" && !seed.cadence) { seed.cadence = "Diária"; seed.target = 1; seed.unit = "vezes"; }
      if (key === "water" && seed.amount == null) seed.amount = 1;
      modalOpen = true;
      renderHtml(modalRoot, `<div class="modal-backdrop" id="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-top"><div><div class="eyebrow">${record ? "Editar registro" : "Novo registro"}</div><h2 id="modal-title">${escapeHtml(schema.title)}</h2></div><button type="button" class="icon-button" id="modal-close" aria-label="Fechar">×</button></div><form id="record-form"><div class="field-grid">${schema.fields.map(field => renderField(field, seed)).join("")}</div><div class="modal-actions"><button type="button" class="button" id="modal-cancel">Cancelar</button><button type="submit" class="button primary">Salvar</button></div></form></section></div>`);
      document.getElementById("modal-close").addEventListener("click", closeModal);
      document.getElementById("modal-cancel").addEventListener("click", closeModal);
      document.getElementById("modal-backdrop").addEventListener("click", e => { if (e.target.id === "modal-backdrop") closeModal(); });
      document.getElementById("record-form").addEventListener("submit", e => {
        e.preventDefault();
        const form = new FormData(e.currentTarget), next = {};
        schema.fields.forEach(f => {
          const value = form.get(f.key);
          if (f.type === "number") next[f.key] = value === "" ? "" : Number(value);
          else next[f.key] = typeof value === "string" ? value.trim() : "";
        });
        const finalRecord = Object.assign({}, record || {}, next, { id: record ? record.id : uid() });
        if (record) state[key] = state[key].map(r => r.id === id ? finalRecord : r);
        else state[key].push(finalRecord);
        if (key === "appointments" && !finalRecord.status) finalRecord.status = finalRecord.date ? "Agendada" : "A agendar";
        if (key === "tasks" || key === "steps" || key === "events" || key === "menu" || key === "workouts" || key === "cardio" || key === "focus" || key === "study" || key === "readings" || key === "writing" || key === "hobbyLogs" || key === "water" || key === "expenses") finalRecord.done = record ? !!record.done : false;
        saveState(state); closeModal(); renderPage(); showToast(record ? "Alterações salvas." : "Item adicionado.");
      });
      const focus = modalRoot.querySelector("input:not([type=checkbox]), textarea, select");
      if (focus) focus.focus();
    }
    function renderField(field, record) {
      const value = record[field.key] == null ? "" : record[field.key];
      const type = field.type || "text";
      let control;
      if (type === "textarea") control = `<textarea name="${field.key}" ${field.required ? "required" : ""} placeholder="${escapeHtml(field.placeholder || "")}">${escapeHtml(value)}</textarea>`;
      else if (type === "select") {
        const options = field.options === "areas" ? Object.keys(AREAS).map(k => [k, AREAS[k].title]) : field.options.map(x => [x,x]);
        control = `<select name="${field.key}" ${field.required ? "required" : ""}><option value="">Selecione</option>${options.map(([v,label]) => `<option value="${escapeHtml(v)}" ${String(value) === String(v) ? "selected" : ""}>${escapeHtml(label)}</option>`).join("")}</select>`;
      } else control = `<input name="${field.key}" type="${type}" value="${escapeHtml(value)}" ${field.required ? "required" : ""} ${field.min != null ? `min="${field.min}"` : ""} ${field.step ? `step="${field.step}"` : ""} placeholder="${escapeHtml(field.placeholder || "")}">`;
      const wide = type === "textarea" || field.key === "title" || field.key === "notes" || field.key === "ingredients" || field.key === "text";
      return `<div class="field ${wide ? "full" : ""}"><label for="field-${field.key}">${escapeHtml(field.label)}</label>${control}</div>`;
    }
    function closeModal() { modalOpen = false; renderHtml(modalRoot, ""); }
    function deleteRecord(key, id) {
      const record = (state[key] || []).find(r => r.id === id);
      if (!record) return;
      const name = record.title || SCHEMAS[key].title;
      if (!window.confirm(`Apagar "${name}"? Esta ação não pode ser desfeita.`)) return;
      state[key] = state[key].filter(r => r.id !== id);
      saveState(state); renderPage(); showToast("Item apagado.");
    }
    function toggleRecord(key, id, done) {
      const record = state[key].find(r => r.id === id);
      if (!record) return;
      record.done = done; saveState(state); renderPage();
    }
    function logHabit(id) {
      const habit = state.habits.find(h => h.id === id);
      if (!habit) return;
      state.habitLogs.push({ id: uid(), title: habit.title, area: habit.area, date: today(), amount: 1 });
      saveState(state); renderPage(); showToast(`Hábito registrado: ${habit.title}`);
    }
    function generateShopping(recipeId) {
      const recipe = state.recipes.find(r => r.id === recipeId);
      if (!recipe) return;
      const ingredients = String(recipe.ingredients || "").split(/\n/).map(x => x.trim()).filter(Boolean);
      if (!ingredients.length) { showToast("Adicione ingredientes à receita antes de gerar a lista.", true); return; }
      ingredients.forEach(item => state.shopping.push({ id: uid(), title: item, source: recipe.title, done: false }));
      saveState(state); renderPage(); showToast(`${ingredients.length} item(ns) adicionados à lista.`);
    }
    function enableNotifications() {
      if (!("Notification" in window)) { showToast("Este navegador não oferece notificações.", true); return; }
      if (!window.isSecureContext && location.hostname !== "localhost") { showToast("Notificações exigem HTTPS ou localhost; o destaque visual continua disponível.", true); return; }
      Notification.requestPermission().then(permission => {
        if (permission === "granted") { showToast("Notificações ativadas enquanto a Central estiver aberta."); checkMedicineNotifications(); }
        else if (permission === "denied") showToast("Permissão negada. Os lembretes continuam destacados no app.", true);
        else showToast("Permissão não concedida. Os lembretes continuam destacados no app.");
      }).catch(error => showToast(`Não foi possível solicitar permissão: ${error.message}`, true));
    }
    function exportData() {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = url; link.download = `central-raysa-${today()}.json`; link.click(); URL.revokeObjectURL(url);
      showToast("Cópia dos seus dados exportada.");
    }
    function importData(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onerror = () => showToast("Não foi possível ler o arquivo selecionado.", true);
      reader.onload = () => {
        try {
          const imported = JSON.parse(String(reader.result || ""));
          if (!imported || typeof imported !== "object" || !Object.keys(EMPTY_STATE()).every(key => key === "version" || Array.isArray(imported[key]))) throw new Error("O arquivo não tem o formato de backup da Central.");
          const next = EMPTY_STATE(); Object.keys(next).forEach(key => { if (key !== "version") next[key] = imported[key]; });
          if (!window.confirm("Importar substituirá os dados atuais desta Central. Deseja continuar?")) return;
          state = next;
          const savedLocally = saveState(state);
          renderPage();
          if (savedLocally) showToast("Backup importado; sincronização iniciada.");
        } catch (error) { showToast(`Importação não concluída: ${error.message}`, true); }
        finally { event.target.value = ""; }
      };
      reader.readAsText(file);
    }
    async function initialize() {
      try {
        state = await stateStore.loadState();
        renderShell();
        window.addEventListener("online", () => stateStore.syncPending());
        window.setInterval(checkMedicineNotifications, 15000);
      } catch (error) {
        showStateLoadError(error);
      }
    }
    initialize();
  })();
