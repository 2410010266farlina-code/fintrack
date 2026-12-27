
// ==========================================
// FINTRACK - PERSONAL FINANCE MANAGEMENT
// JavaScript Application
// ==========================================


// ==========================================
// 1. DATA DAN KONFIGURASI
// ==========================================

const KEY = 'fintrackPrototypeTransactions';

let transactions = [];

let flowChart;
let categoryChart;
let reportChart;

const money = n =>
    'Rp ' + Number(n).toLocaleString('id-ID');

async function loadTransactions() {

    try {

        const {
            data: { user },
            error: userError
        } = await supabaseClient.auth.getUser();

        if (userError || !user) {
            transactions = [];
            render();
            return;
        }

        const { data, error } = await supabaseClient
            .from('transactions')
            .select('*')
            .eq('user_id', user.id)
            .order('transaction_date', { ascending: false });

        if (error) {
            console.error('Gagal mengambil transaksi:', error);
            toast('Gagal memuat transaksi dari database');
            return;
        }

        transactions = data.map(item => ({
            id: item.id,
            title: item.title,
            amount: Number(item.amount),
            type: item.type,
            category: item.category,
            date: item.transaction_date,
            note: item.note || ''
        }));

        localStorage.setItem(
            KEY,
            JSON.stringify(transactions)
        );

        render();

    } catch (error) {

        console.error('Kesalahan memuat transaksi:', error);
        toast('Terjadi kesalahan saat memuat transaksi');

    }
}

const colors = [
    '#8aa8e8',
    '#a9d5c2',
    '#d8b7e8',
    '#f0c4d5',
    '#f3d6a5',
    '#a8c9e8',
    '#c4b6f0',
    '#cbd9e6'
];


// ==========================================
// 2. TANGGAL OTOMATIS
// ==========================================

const now = new Date();

const dateToday = new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
).toISOString().slice(0, 10);

// Mengisi tanggal transaksi otomatis
const dateInput = document.getElementById('date');

if (dateInput) {
    dateInput.value = dateToday;
}

// Menampilkan tanggal pada dashboard
const currentDateElement =
    document.getElementById('currentDate');

if (currentDateElement) {
    currentDateElement.textContent =
        new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }).format(now);
}


// ==========================================
// 3. PENYIMPANAN DATA
// ==========================================

function save() {
    localStorage.setItem(
        KEY,
        JSON.stringify(transactions)
    );

    render();
}


// ==========================================
// 4. PERHITUNGAN KEUANGAN
// ==========================================

function totals() {

    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((a, t) => a + Number(t.amount), 0);

    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((a, t) => a + Number(t.amount), 0);

    return {
        income,
        expense,
        balance: income - expense
    };
}


// ==========================================
// 5. RENDER DASHBOARD
// ==========================================

function render() {

    const t = totals();

    // Saldo
    ['balance', 'reportBalance'].forEach(id => {
        const el = document.getElementById(id);

        if (el) {
            el.textContent = money(t.balance);
        }
    });

    // Pemasukan
    ['income', 'reportIncome'].forEach(id => {
        const el = document.getElementById(id);

        if (el) {
            el.textContent = money(t.income);
        }
    });

    // Pengeluaran
    ['expense', 'reportExpense'].forEach(id => {
        const el = document.getElementById(id);

        if (el) {
            el.textContent = money(t.expense);
        }
    });

    // Transaksi terbaru
    const recentTransactions = transactions
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5);

    renderRows('recentList', recentTransactions);

    renderHistory();

    charts();
}


// ==========================================
// 6. TAMPILAN TRANSAKSI
// ==========================================

function row(t) {

    return `
        <div class="transaction-row">

            <div class="trans-icon ${t.type === 'income' ? 'income' : ''}">
                ${t.type === 'income' ? '↗' : '↘'}
            </div>

            <div class="trans-info">
                <b>${escapeHtml(t.title)}</b>

                <small>
                    ${escapeHtml(t.category)}
                    · ${escapeHtml(t.date)}
                    ${t.note ? ' · ' + escapeHtml(t.note) : ''}
                </small>
            </div>

            <div class="trans-amount ${t.type}">
                ${t.type === 'income' ? '+' : '−'}
                ${money(t.amount)}
            </div>

            <button
                class="text-btn"
                title="Hapus"
                onclick="deleteTx('${t.id}')">
                ×
            </button>

        </div>
    `;
}


// Menampilkan daftar transaksi

function renderRows(id, list) {

    const element = document.getElementById(id);

    if (!element) return;

    element.innerHTML = list.length
        ? list.map(row).join('')
        : '<div class="empty">Belum ada transaksi. Yuk, mulai catat keuanganmu!</div>';
}


// Mengamankan teks yang ditampilkan

function escapeHtml(s) {

    return String(s).replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}



// ==========================================
// 7. HAPUS TRANSAKSI
// ==========================================

window.deleteTx = async id => {

    const confirmed = confirm(
        'Apakah kamu yakin ingin menghapus transaksi ini?'
    );

    if (!confirmed) return;

    try {

        const {
            data: { user },
            error: userError
        } = await supabaseClient.auth.getUser();

        if (userError || !user) {
            toast('Silakan login terlebih dahulu');
            return;
        }

        const { error } = await supabaseClient
            .from('transactions')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);

        if (error) {
            console.error('Gagal menghapus:', error);
            toast('Gagal menghapus transaksi dari database');
            return;
        }

        transactions = transactions.filter(
            t => String(t.id) !== String(id)
        );

        save();

        toast('Transaksi berhasil dihapus');

    } catch (error) {

        console.error('Kesalahan:', error);
        toast('Terjadi kesalahan saat menghapus transaksi');

    }
};



// ==========================================
// 8. RIWAYAT TRANSAKSI
// ==========================================

function renderHistory() {

    const searchElement =
        document.getElementById('search');

    const filterElement =
        document.getElementById('filter');

    const q = (searchElement?.value || '')
        .toLowerCase();

    const f = filterElement?.value || 'all';

    const list = transactions
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .filter(t => {

            const matchesType =
                f === 'all' || t.type === f;

            const matchesSearch =
                t.title.toLowerCase().includes(q) ||
                t.category.toLowerCase().includes(q);

            return matchesType && matchesSearch;
        });

    renderRows('historyList', list);
}


// ==========================================
// 9. GRAFIK KEUANGAN DINAMIS
// ==========================================

function charts() {

    if (typeof Chart === 'undefined') return;

    // Mengambil enam bulan terakhir
    const currentMonth = new Date();

    const months = [];

    for (let i = 5; i >= 0; i--) {

        const date = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth() - i,
            1
        );

        const year = date.getFullYear();
        const month = date.getMonth();

        months.push({
            year,
            month,

            key: `${year}-${String(month + 1).padStart(2, '0')}`,

            label: new Intl.DateTimeFormat('id-ID', {
                month: 'short'
            }).format(date)
        });
    }

    // Menghitung pemasukan per bulan
    const incomes = months.map(m => {

        return transactions
            .filter(t => {

                const d = new Date(t.date + 'T00:00:00');

                return (
                    t.type === 'income' &&
                    d.getFullYear() === m.year &&
                    d.getMonth() === m.month
                );

            })
            .reduce((s, t) => s + Number(t.amount), 0);
    });

    // Menghitung pengeluaran per bulan
    const expenses = months.map(m => {

        return transactions
            .filter(t => {

                const d = new Date(t.date + 'T00:00:00');

                return (
                    t.type === 'expense' &&
                    d.getFullYear() === m.year &&
                    d.getMonth() === m.month
                );

            })
            .reduce((s, t) => s + Number(t.amount), 0);
    });


    // Grafik arus keuangan

    const flowCanvas =
        document.getElementById('flowChart');

    if (flowCanvas) {

        if (flowChart) {
            flowChart.destroy();
        }

        flowChart = new Chart(flowCanvas, {

            type: 'bar',

            data: {
                labels: months.map(m => m.label),

                datasets: [
                    {
                        label: 'Pemasukan',
                        data: incomes,
                        backgroundColor: '#a9d5c2',
                        borderRadius: 6
                    },
                    {
                        label: 'Pengeluaran',
                        data: expenses,
                        backgroundColor: '#d9b8e8',
                        borderRadius: 6
                    }
                ]
            },

            options: {
                responsive: true,

                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        labels: {
                            boxWidth: 10,
                            font: {
                                size: 11
                            }
                        }
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true,

                        grid: {
                            color: '#f1f3f8'
                        },

                        ticks: {
                            font: {
                                size: 10
                            }
                        }
                    },

                    x: {
                        grid: {
                            display: false
                        },

                        ticks: {
                            font: {
                                size: 10
                            }
                        }
                    }
                }
            }
        });
    }


    // Mengelompokkan pengeluaran berdasarkan kategori

    const cats = {};

    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {

            cats[t.category] =
                (cats[t.category] || 0) +
                Number(t.amount);

        });

    const labels = Object.keys(cats);

    const data = Object.values(cats);


    // Grafik kategori dashboard

    const categoryCanvas =
        document.getElementById('categoryChart');

    if (categoryCanvas) {

        if (categoryChart) {
            categoryChart.destroy();
        }

        categoryChart = new Chart(categoryCanvas, {

            type: 'doughnut',

            data: {
                labels,

                datasets: [{
                    data,

                    backgroundColor: colors,

                    borderWidth: 3,

                    borderColor: '#ffffff'
                }]
            },

            options: {
                responsive: true,

                cutout: '68%',

                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }


    // Legenda kategori

    const legend =
        document.getElementById('legend');

    if (legend) {

        legend.innerHTML = labels.length

            ? labels.map((l, i) => `
                <span>
                    <i
                        class="legend-dot"
                        style="background:${colors[i % colors.length]}">
                    </i>
                    ${escapeHtml(l)}
                </span>
            `).join('')

            : '<span class="empty">Belum ada data kategori</span>';
    }


    // Grafik kategori laporan

    const reportCanvas =
        document.getElementById('reportCategory');

    if (reportCanvas) {

        if (reportChart) {
            reportChart.destroy();
        }

        reportChart = new Chart(reportCanvas, {

            type: 'doughnut',

            data: {
                labels,

                datasets: [{
                    data,

                    backgroundColor: colors,

                    borderWidth: 3,

                    borderColor: '#ffffff'
                }]
            },

            options: {
                responsive: true,

                cutout: '60%',

                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
}


// ==========================================
// 10. NOTIFIKASI
// ==========================================

function toast(msg) {

    const el = document.getElementById('toast');

    if (!el) return;

    el.textContent = msg;

    el.classList.add('show');

    setTimeout(() => {
        el.classList.remove('show');
    }, 2200);
}


// ==========================================
// 11. NAVIGASI HALAMAN
// ==========================================

document.querySelectorAll('.nav-item').forEach(b => {

    b.addEventListener('click', () => {
        go(b.dataset.page);
    });

});


document.querySelectorAll('[data-goto]').forEach(b => {

    b.addEventListener('click', () => {
        go(b.dataset.goto);
    });

});


const addTop =
    document.getElementById('addTop');

if (addTop) {

    addTop.addEventListener('click', () => {
        go('transactions');
    });

}


function go(page) {

    document.querySelectorAll('.page').forEach(p => {
        p.classList.remove('active');
    });

    const targetPage = document.getElementById(page);

    if (!targetPage) return;

    targetPage.classList.add('active');

    document.querySelectorAll('.nav-item').forEach(b => {

        b.classList.toggle(
            'active',
            b.dataset.page === page
        );

    });

    const names = {
        dashboard: 'Dashboard',
        transactions: 'Transaksi',
        history: 'Riwayat',
        reports: 'Laporan'
    };

    const pageTitle =
        document.getElementById('pageTitle');

    if (pageTitle) {
        pageTitle.textContent = names[page] || page;
    }

    if (page === 'history') {
        renderHistory();
    }
}


// ==========================================
// 12. PILIH JENIS TRANSAKSI
// ==========================================

document.querySelectorAll('.type-btn').forEach(b => {

    b.addEventListener('click', () => {

        document.querySelectorAll('.type-btn').forEach(x => {
            x.classList.remove('selected');
        });

        b.classList.add('selected');

        document.getElementById('type').value =
            b.dataset.type;

    });

});


// ==========================================
// 13. TAMBAH TRANSAKSI
// ==========================================


const transactionForm =
    document.getElementById('transactionForm');

if (transactionForm) {

    transactionForm.addEventListener('submit', async e => {

        e.preventDefault();

        const title =
            document.getElementById('title').value.trim();

        const amount =
            Number(document.getElementById('amount').value);

        const type =
            document.getElementById('type').value;

        const category =
            document.getElementById('category').value;

        const date =
            document.getElementById('date').value;

        const note =
            document.getElementById('note').value.trim();

        // Validasi data transaksi
        if (!title || !amount || amount <= 0 || !date) {
            toast('Mohon lengkapi data transaksi');
            return;
        }

        try {

            // Periksa akun yang sedang login
            const {
                data: { user },
                error: userError
            } = await supabaseClient.auth.getUser();

            if (userError || !user) {
                toast('Silakan login terlebih dahulu');
                return;
            }

            // Kirim transaksi ke Supabase
            const { data, error } = await supabaseClient
                .from('transactions')
                .insert({
                    user_id: user.id,
                    title: title,
                    amount: amount,
                    type: type,
                    category: category,
                    transaction_date: date,
                    note: note
                })
                .select()
                .single();

            if (error) {
                console.error(
    'Supabase error:',
    JSON.stringify(error, null, 2)
);
                toast('Gagal menyimpan transaksi ke database');
                return;
            }

            // Masukkan data dari Supabase ke aplikasi
            transactions.push({
                id: data.id,
                title: data.title,
                amount: Number(data.amount),
                type: data.type,
                category: data.category,
                date: data.transaction_date,
                note: data.note || ''
            });

            // Simpan salinan lokal dan perbarui dashboard
            save();

            // Reset form
            e.target.reset();

            document.getElementById('date').value =
                dateToday;

            document.querySelectorAll('.type-btn').forEach(x => {
                x.classList.remove('selected');
            });

            const expenseButton =
                document.querySelector('[data-type="expense"]');

            if (expenseButton) {
                expenseButton.classList.add('selected');
            }

            document.getElementById('type').value =
                'expense';

            go('dashboard');

            toast('Transaksi berhasil disimpan');

        } catch (error) {

            console.error('Kesalahan:', error);
            toast('Terjadi kesalahan saat menyimpan transaksi');

        }

    });

}



// ==========================================
// 14. PENCARIAN DAN FILTER
// ==========================================

const searchInput =
    document.getElementById('search');

if (searchInput) {

    searchInput.addEventListener('input', renderHistory);

}


const filterInput =
    document.getElementById('filter');

if (filterInput) {

    filterInput.addEventListener('change', renderHistory);

}


// ==========================================
// 15. INISIALISASI APLIKASI
// ==========================================

loadTransactions();