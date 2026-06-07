let transactions = [];
const STORAGE_KEY = "finance_dashboard";


const categoryColors = {
    "Alimentação": "#f97316",
    "Transporte": "#3b82f6",
    "Moradia": "#8b5cf6",
    "Lazer": "#ec489a",
    "Saúde": "#14b8a6",
    "Outros": "#94a3b8"
};

let expenseChart = null; 


function loadData() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        transactions = JSON.parse(stored);
    } else {
       
        transactions = [
            { id: Date.now()+1, descricao: "Salário", valor: 4500.00, tipo: "receita", categoria: "Outros", data: new Date().toISOString() },
            { id: Date.now()+2, descricao: "Almoço", valor: 45.90, tipo: "despesa", categoria: "Alimentação", data: new Date().toISOString() },
            { id: Date.now()+3, descricao: "Uber", valor: 32.50, tipo: "despesa", categoria: "Transporte", data: new Date().toISOString() },
            { id: Date.now()+4, descricao: "Aluguel", valor: 1200.00, tipo: "despesa", categoria: "Moradia", data: new Date().toISOString() }
        ];
        saveData();
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}


function updateSummary() {
    let totalReceitas = 0, totalDespesas = 0;
    transactions.forEach(t => {
        if (t.tipo === "receita") totalReceitas += t.valor;
        else totalDespesas += t.valor;
    });
    const saldo = totalReceitas - totalDespesas;
    document.getElementById("saldoTotal").innerText = formatCurrency(saldo);
    document.getElementById("totalReceitas").innerText = formatCurrency(totalReceitas);
    document.getElementById("totalDespesas").innerText = formatCurrency(totalDespesas);
}


function formatCurrency(value) {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}


function updateChart() {
    const despesasPorCategoria = {
        "Alimentação": 0,
        "Transporte": 0,
        "Moradia": 0,
        "Lazer": 0,
        "Saúde": 0,
        "Outros": 0
    };
    transactions.forEach(t => {
        if (t.tipo === "despesa" && despesasPorCategoria.hasOwnProperty(t.categoria)) {
            despesasPorCategoria[t.categoria] += t.valor;
        }
    });
    const labels = Object.keys(despesasPorCategoria);
    const dataValues = labels.map(cat => despesasPorCategoria[cat]);
    const backgroundColors = labels.map(cat => categoryColors[cat] || "#cccccc");

    if (expenseChart) {
        expenseChart.data.datasets[0].data = dataValues;
        expenseChart.data.datasets[0].backgroundColor = backgroundColors;
        expenseChart.update();
    } else {
        const ctx = document.getElementById('expenseChart').getContext('2d');
        expenseChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: dataValues,
                    backgroundColor: backgroundColors,
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.raw)}` } }
                }
            }
        });
    }
}


function renderTransactions() {
    const filtroTipo = document.getElementById("filtroTipo").value;
    const filtroCat = document.getElementById("filtroCategoria").value;
    let filtered = [...transactions];
    if (filtroTipo !== "todas") {
        filtered = filtered.filter(t => t.tipo === filtroTipo);
    }
    if (filtroCat !== "todas") {
        filtered = filtered.filter(t => t.categoria === filtroCat);
    }
    
    filtered.sort((a,b) => b.id - a.id);

    const container = document.getElementById("transactionsList");
    if (filtered.length === 0) {
        container.innerHTML = '<div class="empty-message">📭 Nenhuma transação encontrada.</div>';
        return;
    }
    let html = "";
    filtered.forEach(t => {
        const valorClass = t.tipo === "receita" ? "receita-valor" : "despesa-valor";
        const sinal = t.tipo === "receita" ? "+ " : "- ";
        html += `
            <div class="transaction-item" data-id="${t.id}">
                <div class="transaction-info">
                    <span class="transaction-desc">${escapeHtml(t.descricao)}</span>
                    <span class="transaction-cat">${t.categoria}</span>
                    <span class="transaction-value ${valorClass}">${sinal}${formatCurrency(t.valor)}</span>
                </div>
                <div class="transaction-actions">
                    <button class="btn-edit" data-id="${t.id}" title="Editar"><i class="fas fa-edit"></i></button>
                    <button class="btn-delete" data-id="${t.id}" title="Excluir"><i class="fas fa-trash-alt"></i></button>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;

   
    document.querySelectorAll(".btn-edit").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const id = parseInt(btn.getAttribute("data-id"));
            editTransaction(id);
        });
    });
    document.querySelectorAll(".btn-delete").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const id = parseInt(btn.getAttribute("data-id"));
            deleteTransaction(id);
        });
    });
}

function escapeHtml(str) {
    if (!str) return "";
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}


function addTransaction(descricao, valor, tipo, categoria) {
    if (!descricao.trim()) {
        alert("Digite uma descrição.");
        return false;
    }
    if (isNaN(valor) || valor <= 0) {
        alert("Digite um valor positivo.");
        return false;
    }
    const novaTrans = {
        id: Date.now(),
        descricao: descricao.trim(),
        valor: parseFloat(valor),
        tipo: tipo,
        categoria: categoria,
        data: new Date().toISOString()
    };
    transactions.push(novaTrans);
    saveData();
    refreshUI();
    return true;
}


function editTransaction(id) {
    const trans = transactions.find(t => t.id === id);
    if (!trans) return;
    const novaDesc = prompt("Editar descrição:", trans.descricao);
    if (novaDesc === null) return;
    let novoValor = prompt("Editar valor (R$):", trans.valor);
    if (novoValor === null) return;
    novoValor = parseFloat(novoValor.replace(",", "."));
    if (isNaN(novoValor) || novoValor <= 0) {
        alert("Valor inválido!");
        return;
    }
    const novoTipo = trans.tipo === "receita" ? 
        confirm("Alterar para despesa? OK sim, Cancelar manter receita") ? "despesa" : "receita" : 
        confirm("Alterar para receita? OK sim, Cancelar manter despesa") ? "receita" : "despesa";
    let novaCategoria = trans.categoria;
    const novaCategoriaInput = prompt("Categoria (Alimentação, Transporte, Moradia, Lazer, Saúde, Outros):", trans.categoria);
    if (novaCategoriaInput && ["Alimentação","Transporte","Moradia","Lazer","Saúde","Outros"].includes(novaCategoriaInput)) {
        novaCategoria = novaCategoriaInput;
    }
    trans.descricao = novaDesc.trim();
    trans.valor = novoValor;
    trans.tipo = novoTipo;
    trans.categoria = novaCategoria;
    saveData();
    refreshUI();
}

function deleteTransaction(id) {
    if (confirm("Excluir esta transação permanentemente?")) {
        transactions = transactions.filter(t => t.id !== id);
        saveData();
        refreshUI();
    }
}


function resetAllData() {
    if (confirm("⚠️ Isso apagará todas as suas transações e restaurará dados de exemplo. Continuar?")) {
        transactions = [
            { id: Date.now()+1, descricao: "Salário", valor: 4500.00, tipo: "receita", categoria: "Outros", data: new Date().toISOString() },
            { id: Date.now()+2, descricao: "Almoço", valor: 45.90, tipo: "despesa", categoria: "Alimentação", data: new Date().toISOString() },
            { id: Date.now()+3, descricao: "Uber", valor: 32.50, tipo: "despesa", categoria: "Transporte", data: new Date().toISOString() },
            { id: Date.now()+4, descricao: "Aluguel", valor: 1200.00, tipo: "despesa", categoria: "Moradia", data: new Date().toISOString() }
        ];
        saveData();
        refreshUI();
    }
}

function refreshUI() {
    updateSummary();
    updateChart();
    renderTransactions();
}


function init() {
    loadData();
    refreshUI();

    document.getElementById("addTransacaoBtn").addEventListener("click", () => {
        const desc = document.getElementById("descricao").value;
        const valor = document.getElementById("valor").value;
        const tipo = document.getElementById("tipo").value;
        const categoria = document.getElementById("categoria").value;
        if (addTransaction(desc, valor, tipo, categoria)) {
            document.getElementById("descricao").value = "";
            document.getElementById("valor").value = "";
        }
    });

    document.getElementById("filtroTipo").addEventListener("change", () => renderTransactions());
    document.getElementById("filtroCategoria").addEventListener("change", () => renderTransactions());
    document.getElementById("resetDataBtn").addEventListener("click", resetAllData);
}

init();