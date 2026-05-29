// ==========================================
// 1. STATE MANAGEMENT & LOCAL STORAGE SETUP
// ==========================================
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let budgetLimit = parseFloat(localStorage.getItem('budgetLimit')) || 0;
let isDarkMode = localStorage.getItem('darkMode') === 'true';

let spendingChart = null;

// SELEKSI ELEMEN DOM
const transactionForm = document.getElementById('transaction-form');
const itemNameInput = document.getElementById('item-name');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const transactionDateInput = document.getElementById('transaction-date');

const transactionList = document.getElementById('transaction-list');
const totalBalanceDisplay = document.getElementById('total-balance');
const monthlySummaryList = document.getElementById('monthly-summary-list');

const themeToggle = document.getElementById('theme-toggle');
const budgetLimitInput = document.getElementById('budget-limit');
const balanceCard = document.getElementById('balance-card');
const limitWarning = document.getElementById('limit-warning');

// Set Tanggal default formulir ke hari ini agar memudahkan user
transactionDateInput.value = new Date().toISOString().split('T')[0];

// ==========================================
// 2. FUNGSI UTAMA UNTUK UPDATE APLIKASI
// ==========================================
function updateApp() {
    renderList();
    calculateBalance();
    renderMonthlySummary();
    updateChart();
    
    // Simpan data state ke Local Storage
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// A. Menampilkan Daftar Transaksi
function renderList() {
    transactionList.innerHTML = '';
    if (transactions.length === 0) {
        transactionList.innerHTML = '<li style="text-align:center; color:#888; padding:10px;">No transactions yet.</li>';
        return;
    }

    // Urutkan transaksi terbaru berada di posisi paling atas
    const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

    sortedTransactions.forEach((transaction) => {
        const li = document.createElement('li');
        li.classList.add('transaction-item');

        // Memformat tampilan tanggal agar lebih manis dilihat (DD MMM YYYY)
        const dateObj = new Date(transaction.date);
        const formattedDate = dateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

        li.innerHTML = `
            <div class="item-info">
                <span class="item-name">${transaction.name}</span>
                <span class="item-amount">$${transaction.amount.toFixed(2)}</span>
                <span class="item-category">${transaction.category}</span>
                <span class="item-date">${formattedDate}</span>
            </div>
            <button class="delete-btn" onclick="deleteTransaction(${transaction.id})">Delete</button>
        `;
        transactionList.appendChild(li);
    });
}

// B. Menghitung Saldo & Fitur Tantangan 2: Deteksi Batasan Anggaran
function calculateBalance() {
    const total = transactions.reduce((sum, t) => sum + t.amount, 0);
    totalBalanceDisplay.textContent = `$${total.toFixed(2)}`;

    // Validasi pengecekan limit
    if (budgetLimit > 0 && total > budgetLimit) {
        balanceCard.classList.add('over-limit');
        limitWarning.textContent = `⚠️ Warning: Spending has exceeded your limit of $${budgetLimit.toFixed(2)}!`;
    } else {
        balanceCard.classList.remove('over-limit');
        limitWarning.textContent = '';
    }
}

// C. Fitur Tantangan 3: Pembuatan Ringkasan Bulanan (Monthly Summary View)
function renderMonthlySummary() {
    monthlySummaryList.innerHTML = '';
    
    if (transactions.length === 0) {
        monthlySummaryList.innerHTML = '<p style="text-align:center; color:#888; font-size:13px;">No monthly history available.</p>';
        return;
    }

    // Mengelompokkan total pengeluaran berdasarkan Bulan dan Tahun
    const summaryData = {};
    transactions.forEach(t => {
        const dateObj = new Date(t.date);
        // Membuat key unik, contoh: "January 2026"
        const monthYear = dateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        summaryData[monthYear] = (summaryData[monthYear] || 0) + t.amount;
    });

    // Menggambar baris ringkasan ke dalam HTML
    Object.keys(summaryData).forEach(monthYear => {
        const div = document.createElement('div');
        div.classList.add('summary-item');
        div.innerHTML = `
            <span class="summary-month">${monthYear}</span>
            <span class="summary-total">$${summaryData[monthYear].toFixed(2)}</span>
        `;
        monthlySummaryList.appendChild(div);
    });
}

// D. Memperbarui Pie Chart (Chart.js)
function updateChart() {
    if (typeof Chart === 'undefined') return;

    const categoriesData = { Food: 0, Transport: 0, Fun: 0 };
    transactions.forEach(t => {
        if (categoriesData[t.category] !== undefined) {
            categoriesData[t.category] += t.amount;
        }
    });

    const ctx = document.getElementById('spending-chart').getContext('2d');
    if (spendingChart) {
        spendingChart.destroy();
    }

    // Kustomisasi warna teks grafik mengikuti mode layar agar terbaca
    const textColors = document.body.classList.contains('dark-mode') ? '#ffffff' : '#333333';

    spendingChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(categoriesData),
            datasets: [{
                data: Object.values(categoriesData),
                backgroundColor: ['#2ecc71', '#3498db', '#e67e22'],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textColors }
                }
            }
        }
    });
}

// ==========================================
// 3. LOGIKA INTERAKSI & EVENT LISTENERS
// ==========================================

// Event: Submit formulir transaksi baru
transactionForm.addEventListener('submit', function(e) {
    e.preventDefault();

    if (!itemNameInput.value.trim() || !amountInput.value || !categoryInput.value || !transactionDateInput.value) {
        alert('Please fill out all fields!');
        return;
    }

    const newTransaction = {
        id: Date.now(),
        name: itemNameInput.value.trim(),
        amount: parseFloat(amountInput.value),
        category: categoryInput.value,
        date: transactionDateInput.value // Menyimpan string tanggal (YYYY-MM-DD)
    };

    transactions.push(newTransaction);
    updateApp();
    
    // Reset form dan kembalikan tanggal default ke hari ini
    transactionForm.reset();
    transactionDateInput.value = new Date().toISOString().split('T')[0];
});

// Event: Aksi menghapus transaksi berdasarkan ID
window.deleteTransaction = function(id) {
    transactions = transactions.filter(t => t.id !== id);
    updateApp();
};

// Fitur Tantangan 1: Handler Tombol Toggle Dark Mode
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const darkActive = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', darkActive);
    themeToggle.textContent = darkActive ? "☀️ Light Mode" : "🌙 Dark Mode";
    updateChart(); // Refresh grafik agar warna label teks menyesuaikan background
});

// Fitur Tantangan 2: Handler Input Batasan Pengeluaran
budgetLimitInput.addEventListener('input', (e) => {
    budgetLimit = parseFloat(e.target.value) || 0;
    localStorage.setItem('budgetLimit', budgetLimit);
    calculateBalance();
});

// ==========================================
// 4. INIDIAL LOAD (EKSEKUSI SAAT START)
// ==========================================
// Memulihkan preferensi tema gelap pengguna
if (isDarkMode) {
    document.body.classList.add('dark-mode');
    themeToggle.textContent = "☀️ Light Mode";
}

// Memulihkan isian angka batas pengeluaran terakhir
if (budgetLimit > 0) {
    budgetLimitInput.value = budgetLimit;
}

// Jalankan fungsi sinkronisasi awal
updateApp();