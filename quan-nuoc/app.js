// app.js - Logic chính điều hướng, phân quyền, quản lý state và LocalStorage

const STORAGE_KEYS = {
    USER: 'qn_current_user',
    PRODUCTS: 'qn_products',
    TRANSACTIONS: 'qn_transactions',
    LOSSES: 'qn_losses'
};

const DEFAULT_PRODUCTS = [
    { id: 1, name: 'Cà phê đen đá', category: 'Cà phê', price: 20000, cost: 6000, stock: 45, unit: 'ly', minStock: 10, expiryDate: '2025-12-31', maxLossThreshold: 5 },
    { id: 2, name: 'Cà phê sữa đá', category: 'Cà phê', price: 25000, cost: 8000, stock: 35, unit: 'ly', minStock: 10, expiryDate: '2025-12-31', maxLossThreshold: 5 },
    { id: 3, name: 'Trà đào cam sả', category: 'Trà trái cây', price: 35000, cost: 12000, stock: 8, unit: 'ly', minStock: 10, expiryDate: '2025-06-30', maxLossThreshold: 3 },
    { id: 4, name: 'Trà vải lài', category: 'Trà trái cây', price: 32000, cost: 10000, stock: 15, unit: 'ly', minStock: 5, expiryDate: '2025-06-15', maxLossThreshold: 4 },
    { id: 5, name: 'Sữa tươi trân châu đường đen', category: 'Trà sữa', price: 38000, cost: 14000, stock: 4, unit: 'ly', minStock: 8, expiryDate: '2025-05-10', maxLossThreshold: 2 },
    { id: 6, name: 'Trà sữa truyền thống', category: 'Trà sữa', price: 30000, cost: 11000, stock: 20, unit: 'ly', minStock: 10, expiryDate: '2025-07-20', maxLossThreshold: 5 },
    { id: 7, name: 'Chanh tuyết đá xay', category: 'Đá xay', price: 35000, cost: 9000, stock: 18, unit: 'ly', minStock: 5, expiryDate: '2025-08-01', maxLossThreshold: 3 }
];

const DEFAULT_TRANSACTIONS = [
    {
        id: 'HD001',
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
        items: [{ id: 1, name: 'Cà phê đen đá', price: 20000, quantity: 2 }],
        total: 40000
    },
    {
        id: 'HD002',
        timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
        items: [{ id: 3, name: 'Trà đào cam sả', price: 35000, quantity: 1 }, { id: 2, name: 'Cà phê sữa đá', price: 25000, quantity: 1 }],
        total: 60000
    }
];

const DEFAULT_LOSSES = [
    {
        id: 1,
        productId: 3,
        productName: 'Trà đào cam sả',
        quantity: 2,
        cost: 24000,
        reason: 'Hư đào ngâm quá hạn',
        date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        isOverLimit: false
    }
];

let currentUser = null;

function initDatabase() {
    if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(DEFAULT_PRODUCTS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) {
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(DEFAULT_TRANSACTIONS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.LOSSES)) {
        localStorage.setItem(STORAGE_KEYS.LOSSES, JSON.stringify(DEFAULT_LOSSES));
    }
}

function getStoredData(key) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

function setStoredData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function formatVND(amount) {
    return (Number(amount) || 0).toLocaleString('vi-VN') + ' đ';
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function updateHeaderDate() {
    const headerDate = document.getElementById('header-date');
    if (headerDate) {
        const now = new Date();
        headerDate.textContent = now.toLocaleDateString('vi-VN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
}

function handleLogin(event) {
    if (event) event.preventDefault();
    const roleSelect = document.getElementById('role-select');
    const role = roleSelect ? roleSelect.value : 'owner';

    currentUser = {
        role: role,
        name: role === 'owner' ? 'Chủ cửa hàng' : 'Nhân viên bán hàng',
        title: role === 'owner' ? 'Quản trị viên' : 'Thu ngân'
    };

    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(currentUser));
    applyUserPermissions();
    document.getElementById('login-screen').classList.add('hidden');
    switchTab('pos');
}

function handleLogout() {
    localStorage.removeItem(STORAGE_KEYS.USER);
    currentUser = null;
    document.getElementById('login-screen').classList.remove('hidden');
}

function checkAuth() {
    const saved = localStorage.getItem(STORAGE_KEYS.USER);
    if (saved) {
        currentUser = JSON.parse(saved);
        document.getElementById('login-screen').classList.add('hidden');
        applyUserPermissions();
        switchTab('pos');
    } else {
        document.getElementById('login-screen').classList.remove('hidden');
    }
}

function applyUserPermissions() {
    if (!currentUser) return;

    const nameEl = document.getElementById('current-user-name');
    const roleEl = document.getElementById('current-user-role');
    if (nameEl) nameEl.textContent = currentUser.name;
    if (roleEl) roleEl.textContent = currentUser.title;

    const ownerElements = document.querySelectorAll('.owner-only');
    ownerElements.forEach(el => {
        if (currentUser.role === 'owner') {
            el.classList.remove('hidden');
        } else {
            el.classList.add('hidden');
        }
    });
}

function switchTab(tabId) {
    if (currentUser && currentUser.role === 'staff' && tabId !== 'pos') {
        alert('Tài khoản nhân viên chỉ được phép sử dụng màn hình Bán Hàng!');
        return;
    }

    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => content.classList.add('hidden'));

    const activeTab = document.getElementById(`tab-${tabId}`);
    if (activeTab) {
        activeTab.classList.remove('hidden');
    }

    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        if (btn.getAttribute('data-tab') === tabId) {
            btn.classList.add('bg-slate-700', 'text-orange-400');
        } else {
            btn.classList.remove('bg-slate-700', 'text-orange-400');
        }
    });

    const pageTitle = document.getElementById('page-title');
    if (pageTitle) {
        switch (tabId) {
            case 'pos':
                pageTitle.textContent = 'Bán Hàng (POS)';
                if (typeof renderPOSProducts === 'function') renderPOSProducts();
                break;
            case 'inventory':
                pageTitle.textContent = 'Quản Lý Kho Hàng Hóa';
                if (typeof renderInventoryTable === 'function') renderInventoryTable();
                break;
            case 'loss':
                pageTitle.textContent = 'Quản Lý Hao Hụt & Cảnh Báo';
                if (typeof renderAlertsAndLosses === 'function') renderAlertsAndLosses();
                break;
            case 'revenue':
                pageTitle.textContent = 'Báo Cáo Doanh Thu & Chi Phí';
                renderRevenueReport();
                break;
        }
    }
}

function renderRevenueReport() {
    const transactions = getStoredData(STORAGE_KEYS.TRANSACTIONS);
    const losses = getStoredData(STORAGE_KEYS.LOSSES);
    const products = getStoredData(STORAGE_KEYS.PRODUCTS);

    const totalRevenue = transactions.reduce((sum, t) => sum + (Number(t.total) || 0), 0);

    const productCostMap = {};
    products.forEach(p => { productCostMap[p.id] = Number(p.cost) || 0; });

    let totalCOGS = 0;
    transactions.forEach(t => {
        if (Array.isArray(t.items)) {
            t.items.forEach(item => {
                const itemCost = productCostMap[item.id] || 0;
                totalCOGS += itemCost * (item.quantity || 1);
            });
        }
    });

    const totalLossCost = losses.reduce((sum, l) => sum + (Number(l.cost) || 0), 0);
    const totalExpenses = totalCOGS + totalLossCost;
    const estimatedProfit = totalRevenue - totalExpenses;

    const statRevenue = document.getElementById('stat-revenue');
    const statExpense = document.getElementById('stat-expense');
    const statProfit = document.getElementById('stat-profit');

    if (statRevenue) statRevenue.textContent = formatVND(totalRevenue);
    if (statExpense) statExpense.textContent = formatVND(totalExpenses);
    if (statProfit) {
        statProfit.textContent = formatVND(estimatedProfit);
        if (estimatedProfit < 0) {
            statProfit.className = 'text-2xl font-bold text-red-600 mt-1';
        } else {
            statProfit.className = 'text-2xl font-bold text-blue-600 mt-1';
        }
    }

    const tbody = document.getElementById('transaction-table-body');
    if (!tbody) return;

    if (transactions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-gray-400">Chưa có giao dịch nào</td></tr>`;
        return;
    }

    const sortedTransactions = [...transactions].reverse();
    tbody.innerHTML = sortedTransactions.map(t => {
        const itemNames = (t.items || []).map(i => `${i.name} (x${i.quantity})`).join(', ');
        return `
            <tr class="hover:bg-gray-50 border-b border-gray-100">
                <td class="p-3 font-semibold text-gray-700">${t.id}</td>
                <td class="p-3 text-gray-500">${formatDate(t.timestamp)}</td>
                <td class="p-3 text-gray-700">${itemNames}</td>
                <td class="p-3 font-bold text-orange-600">${formatVND(t.total)}</td>
            </tr>
        `;
    }).join('');
}

function toggleMobileMenu() {
    const sidebar = document.querySelector('aside');
    if (sidebar) {
        sidebar.classList.toggle('hidden');
        sidebar.classList.toggle('fixed');
        sidebar.classList.toggle('inset-0');
        sidebar.classList.toggle('z-40');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initDatabase();
    updateHeaderDate();
    checkAuth();
});
