// inventory.js - Xử lý nghiệp vụ quản lý kho, hàng hóa, hạn sử dụng, hao hụt và cảnh báo

let editingProductId = null;

// Khởi tạo các Modal vào body khi load trang
function injectInventoryModals() {
    if (document.getElementById('inventory-modal-container')) return;

    const modalContainer = document.createElement('div');
    modalContainer.id = 'inventory-modal-container';
    modalContainer.innerHTML = `
        <!-- Modal Thêm/Sửa Hàng Hóa -->
        <div id="product-modal" class="fixed inset-0 bg-black/50 z-50 hidden flex items-center justify-center p-4">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in">
                <div class="px-6 py-4 bg-slate-800 text-white flex justify-between items-center">
                    <h3 id="product-modal-title" class="font-bold text-lg">Thêm Món / Hàng Hóa</h3>
                    <button onclick="closeProductModal()" class="text-gray-400 hover:text-white text-lg"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <form id="product-form" onsubmit="handleSaveProduct(event)" class="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                    <input type="hidden" id="prod-id">
                    <div>
                        <label class="block text-xs font-semibold text-gray-600 mb-1">Tên món / Hàng hóa *</label>
                        <input type="text" id="prod-name" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 text-sm" placeholder="VD: Trà đào cam sả">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-gray-600 mb-1">Danh mục *</label>
                            <input type="text" id="prod-category" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 text-sm" placeholder="VD: Trà trái cây">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-600 mb-1">Đơn vị tính *</label>
                            <input type="text" id="prod-unit" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 text-sm" placeholder="VD: ly, chai, kg">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-gray-600 mb-1">Giá bán lẻ (VNĐ) *</label>
                            <input type="number" id="prod-price" min="0" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 text-sm" placeholder="VD: 30000">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-600 mb-1">Giá vốn ước tính (VNĐ) *</label>
                            <input type="number" id="prod-cost" min="0" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 text-sm" placeholder="VD: 10000">
                        </div>
                    </div>
                    <div class="grid grid-cols-3 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-gray-600 mb-1">Số lượng tồn *</label>
                            <input type="number" id="prod-stock" min="0" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 text-sm" placeholder="VD: 50">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-600 mb-1">Tồn tối thiểu *</label>
                            <input type="number" id="prod-min-stock" min="0" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 text-sm" placeholder="VD: 10">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-600 mb-1">Hạn hao hụt</label>
                            <input type="number" id="prod-loss-limit" min="0" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 text-sm" placeholder="VD: 3">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-gray-600 mb-1">Hạn sử dụng (EXP)</label>
                        <input type="date" id="prod-expiry" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 text-sm">
                    </div>
                    <div class="flex justify-end space-x-2 pt-2 border-t">
                        <button type="button" onclick="closeProductModal()" class="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-100 text-sm">Hủy</button>
                        <button type="submit" class="px-5 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 text-sm font-medium">Lưu Thông Tin</button>
                    </div>
                </form>
            </div>
        </div>

        <!-- Modal Ghi Nhận Hao Hụt Thủ Công -->
        <div id="loss-modal" class="fixed inset-0 bg-black/50 z-50 hidden flex items-center justify-center p-4">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in">
                <div class="px-6 py-4 bg-red-600 text-white flex justify-between items-center">
                    <h3 class="font-bold text-lg"><i class="fa-solid fa-triangle-exclamation mr-2"></i>Báo Cáo Hao Hụt Thủ Công</h3>
                    <button onclick="closeLossModal()" class="text-white hover:text-gray-200 text-lg"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <form id="loss-form" onsubmit="handleSaveLoss(event)" class="p-6 space-y-4">
                    <div>
                        <label class="block text-xs font-semibold text-gray-600 mb-1">Chọn Hàng Hóa / Nguyên Liệu *</label>
                        <select id="loss-product-id" required onchange="handleLossProductChange()" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 text-sm">
                            <option value="">-- Chọn hàng hóa --</option>
                        </select>
                        <p id="loss-stock-info" class="text-xs text-gray-500 mt-1 italic"></p>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-gray-600 mb-1">Số Lượng Hao Hụt *</label>
                            <input type="number" id="loss-qty" min="1" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 text-sm" placeholder="VD: 2">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-600 mb-1">Ngày Ghi Nhận *</label>
                            <input type="date" id="loss-date" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 text-sm">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-gray-600 mb-1">Lý Do Hao Hụt *</label>
                        <textarea id="loss-reason" required rows="2" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 text-sm" placeholder="VD: Đổ vỡ khi pha chế, hư hỏng do bảo quản kém..."></textarea>
                    </div>
                    <div class="flex justify-end space-x-2 pt-2 border-t">
                        <button type="button" onclick="closeLossModal()" class="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-100 text-sm">Hủy</button>
                        <button type="submit" class="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium">Ghi Nhận & Trừ Kho</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    document.body.appendChild(modalContainer);
}

// Kiểm tra tình trạng hạn sử dụng
function getExpiryStatus(expiryDateStr) {
    if (!expiryDateStr) return { status: 'none', label: 'Không xác định', color: 'text-gray-400' };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(expiryDateStr);
    expDate.setHours(0, 0, 0, 0);

    const diffDays = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return { status: 'expired', label: `Đã hết hạn (${Math.abs(diffDays)} ngày)`, color: 'text-red-600 bg-red-50 border-red-200' };
    } else if (diffDays <= 7) {
        return { status: 'near', label: `Hết hạn sau ${diffDays} ngày`, color: 'text-orange-600 bg-orange-50 border-orange-200' };
    }
    return { status: 'ok', label: `Còn hạn (${diffDays} ngày)`, color: 'text-green-600 bg-green-50 border-green-200' };
}

// Render danh sách quản lý kho
function renderInventoryTable() {
    const tbody = document.getElementById('inventory-table-body');
    if (!tbody) return;

    const products = getStoredData(STORAGE_KEYS.PRODUCTS);

    if (products.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-gray-400">Chưa có sản phẩm nào trong kho</td></tr>`;
        return;
    }

    tbody.innerHTML = products.map(product => {
        const isLowStock = Number(product.stock) <= Number(product.minStock);
        const expInfo = getExpiryStatus(product.expiryDate);

        let statusBadge = '';
        if (Number(product.stock) <= 0) {
            statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">Hết hàng</span>`;
        } else if (isLowStock) {
            statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">Sắp hết hàng</span>`;
        } else {
            statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">Còn hàng</span>`;
        }

        return `
            <tr class="hover:bg-gray-50 border-b border-gray-100">
                <td class="p-4">
                    <div class="font-bold text-gray-800">${product.name}</div>
                    <div class="text-xs text-gray-500">Giá vốn: ${formatVND(product.cost)} | Bán: ${formatVND(product.price)}</div>
                </td>
                <td class="p-4 text-gray-600 font-medium">${product.category || '-'}</td>
                <td class="p-4">
                    <span class="font-bold text-base ${isLowStock ? 'text-red-600' : 'text-gray-800'}">${product.stock}</span>
                    <span class="text-xs text-gray-400">/ min ${product.minStock}</span>
                </td>
                <td class="p-4 text-gray-600">${product.unit || 'ly'}</td>
                <td class="p-4">
                    <div class="text-xs font-medium ${expInfo.color} px-2 py-1 rounded inline-block border">
                        ${product.expiryDate || 'N/A'}<br>
                        <span>${expInfo.label}</span>
                    </div>
                </td>
                <td class="p-4">${statusBadge}</td>
                <td class="p-4 text-center">
                    <div class="flex items-center justify-center space-x-2">
                        <button onclick="openEditProductModal(${product.id})" class="text-blue-500 hover:text-blue-700 p-1.5 rounded-lg hover:bg-blue-50 transition" title="Chỉnh sửa">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button onclick="handleDeleteProduct(${product.id})" class="text-red-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition" title="Xóa">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Mở Modal Thêm Hàng Hóa
function openAddProductModal() {
    editingProductId = null;
    document.getElementById('product-modal-title').textContent = 'Thêm Món / Hàng Hóa';
    document.getElementById('product-form').reset();
    document.getElementById('prod-id').value = '';
    
    // Ngày hết hạn mặc định 6 tháng sau
    const future = new Date();
    future.setMonth(future.getMonth() + 6);
    document.getElementById('prod-expiry').value = future.toISOString().split('T')[0];
    
    document.getElementById('product-modal').classList.remove('hidden');
}

// Mở Modal Chỉnh Sửa Hàng Hóa
function openEditProductModal(id) {
    const products = getStoredData(STORAGE_KEYS.PRODUCTS);
    const prod = products.find(p => p.id === id);
    if (!prod) return;

    editingProductId = id;
    document.getElementById('product-modal-title').textContent = 'Chỉnh Sửa Hàng Hóa';
    document.getElementById('prod-id').value = prod.id;
    document.getElementById('prod-name').value = prod.name;
    document.getElementById('prod-category').value = prod.category || '';
    document.getElementById('prod-unit').value = prod.unit || 'ly';
    document.getElementById('prod-price').value = prod.price || 0;
    document.getElementById('prod-cost').value = prod.cost || 0;
    document.getElementById('prod-stock').value = prod.stock || 0;
    document.getElementById('prod-min-stock').value = prod.minStock || 5;
    document.getElementById('prod-loss-limit').value = prod.maxLossThreshold || 3;
    document.getElementById('prod-expiry').value = prod.expiryDate || '';

    document.getElementById('product-modal').classList.remove('hidden');
}

function closeProductModal() {
    const modal = document.getElementById('product-modal');
    if (modal) modal.classList.add('hidden');
}

// Lưu Hàng Hóa (Thêm mới / Cập nhật)
function handleSaveProduct(event) {
    event.preventDefault();
    const products = getStoredData(STORAGE_KEYS.PRODUCTS);

    const name = document.getElementById('prod-name').value.trim();
    const category = document.getElementById('prod-category').value.trim();
    const unit = document.getElementById('prod-unit').value.trim();
    const price = Number(document.getElementById('prod-price').value) || 0;
    const cost = Number(document.getElementById('prod-cost').value) || 0;
    const stock = Number(document.getElementById('prod-stock').value) || 0;
    const minStock = Number(document.getElementById('prod-min-stock').value) || 0;
    const maxLossThreshold = Number(document.getElementById('prod-loss-limit').value) || 0;
    const expiryDate = document.getElementById('prod-expiry').value;

    if (editingProductId) {
        const index = products.findIndex(p => p.id === editingProductId);
        if (index > -1) {
            products[index] = {
                ...products[index],
                name, category, unit, price, cost, stock, minStock, maxLossThreshold, expiryDate
            };
        }
    } else {
        const newProduct = {
            id: Date.now(),
            name, category, unit, price, cost, stock, minStock, maxLossThreshold, expiryDate
        };
        products.push(newProduct);
    }

    setStoredData(STORAGE_KEYS.PRODUCTS, products);
    closeProductModal();
    renderInventoryTable();
    if (typeof renderPOSProducts === 'function') renderPOSProducts();
}

// Xóa Hàng Hóa
function handleDeleteProduct(id) {
    if (!confirm('Bạn có chắc chắn muốn xóa mặt hàng này khỏi kho?')) return;
    let products = getStoredData(STORAGE_KEYS.PRODUCTS);
    products = products.filter(p => p.id !== id);
    setStoredData(STORAGE_KEYS.PRODUCTS, products);
    renderInventoryTable();
    if (typeof renderPOSProducts === 'function') renderPOSProducts();
}

// Mở Modal Báo Cáo Hao Hụt
function openAddLossModal() {
    const products = getStoredData(STORAGE_KEYS.PRODUCTS);
    const select = document.getElementById('loss-product-id');
    const info = document.getElementById('loss-stock-info');
    document.getElementById('loss-form').reset();
    document.getElementById('loss-date').value = new Date().toISOString().split('T')[0];

    select.innerHTML = '<option value="">-- Chọn hàng hóa --</option>' + 
        products.map(p => `<option value="${p.id}">${p.name} (Tồn: ${p.stock} ${p.unit || 'ly'})</option>`).join('');

    info.textContent = '';
    document.getElementById('loss-modal').classList.remove('hidden');
}

function closeLossModal() {
    const modal = document.getElementById('loss-modal');
    if (modal) modal.classList.add('hidden');
}

function handleLossProductChange() {
    const select = document.getElementById('loss-product-id');
    const info = document.getElementById('loss-stock-info');
    const prodId = Number(select.value);
    if (!prodId) {
        info.textContent = '';
        return;
    }
    const products = getStoredData(STORAGE_KEYS.PRODUCTS);
    const prod = products.find(p => p.id === prodId);
    if (prod) {
        info.textContent = `Hiện tồn: ${prod.stock} ${prod.unit} | Mức hao hụt tối đa cho phép: ${prod.maxLossThreshold || 0} ${prod.unit}`;
    }
}

// Lưu báo cáo hao hụt thủ công
function handleSaveLoss(event) {
    event.preventDefault();
    const prodId = Number(document.getElementById('loss-product-id').value);
    const qty = Number(document.getElementById('loss-qty').value);
    const date = document.getElementById('loss-date').value;
    const reason = document.getElementById('loss-reason').value.trim();

    const products = getStoredData(STORAGE_KEYS.PRODUCTS);
    const prodIndex = products.findIndex(p => p.id === prodId);

    if (prodIndex === -1) {
        alert('Không tìm thấy sản phẩm!');
        return;
    }

    const prod = products[prodIndex];

    if (qty > prod.stock) {
        alert(`Số lượng hao hụt (${qty}) không thể lớn hơn số lượng tồn kho hiện tại (${prod.stock})!`);
        return;
    }

    // Kiểm tra cảnh báo hao hụt vượt mức quy định
    const limit = Number(prod.maxLossThreshold) || 0;
    const isOverLimit = limit > 0 && qty > limit;

    if (isOverLimit) {
        alert(`CẢNH BÁO: Lượng hao hụt (${qty} ${prod.unit}) đã vượt quá định mức cho phép (${limit} ${prod.unit})! Hệ thống sẽ đánh dấu vi phạm.`);
    }

    // Giảm tồn kho
    products[prodIndex].stock -= qty;
    setStoredData(STORAGE_KEYS.PRODUCTS, products);

    // Ghi nhận lịch sử hao hụt
    const losses = getStoredData(STORAGE_KEYS.LOSSES);
    const newLoss = {
        id: Date.now(),
        productId: prod.id,
        productName: prod.name,
        quantity: qty,
        cost: (Number(prod.cost) || 0) * qty,
        reason: reason,
        date: date,
        isOverLimit: isOverLimit
    };
    losses.unshift(newLoss);
    setStoredData(STORAGE_KEYS.LOSSES, losses);

    closeLossModal();
    renderAlertsAndLosses();
    if (typeof renderInventoryTable === 'function') renderInventoryTable();
    if (typeof renderPOSProducts === 'function') renderPOSProducts();
}

// Render Tab Hao hụt & Cảnh Báo
function renderAlertsAndLosses() {
    const alertList = document.getElementById('alert-list');
    const lossList = document.getElementById('loss-list');
    if (!alertList || !lossList) return;

    const products = getStoredData(STORAGE_KEYS.PRODUCTS);
    const losses = getStoredData(STORAGE_KEYS.LOSSES);

    // 1. Tổng hợp cảnh báo sắp hết hàng và cận/hết date
    const alerts = [];

    products.forEach(p => {
        const stock = Number(p.stock);
        const minStock = Number(p.minStock);

        if (stock <= 0) {
            alerts.push({
                type: 'danger',
                icon: 'fa-box-open',
                title: `${p.name} - ĐÃ HẾT HÀNG`,
                desc: `Tồn kho hiện tại: 0 ${p.unit}. Cần nhập thêm ngay!`
            });
        } else if (stock <= minStock) {
            alerts.push({
                type: 'warning',
                icon: 'fa-triangle-exclamation',
                title: `${p.name} - SẮP HẾT HÀNG`,
                desc: `Tồn kho còn ${stock} ${p.unit} (Dưới mức an toàn: ${minStock} ${p.unit})`
            });
        }

        const exp = getExpiryStatus(p.expiryDate);
        if (exp.status === 'expired') {
            alerts.push({
                type: 'danger',
                icon: 'fa-calendar-xmark',
                title: `${p.name} - ĐÃ HẾT HẠN SỬ DỤNG`,
                desc: `Hạn dùng: ${p.expiryDate} (${exp.label}). Cần kiểm tra thanh lý!`
            });
        } else if (exp.status === 'near') {
            alerts.push({
                type: 'warning',
                icon: 'fa-calendar-day',
                title: `${p.name} - CẬN HẠN SỬ DỤNG`,
                desc: `Hạn dùng: ${p.expiryDate} (${exp.label}). Ưu tiên xuất bán!`
            });
        }
    });

    if (alerts.length === 0) {
        alertList.innerHTML = `
            <div class="text-center py-10 text-green-600 bg-green-50 rounded-xl">
                <i class="fa-solid fa-circle-check text-4xl mb-2 block"></i>
                <p class="font-medium">Tất cả hàng hóa đều ổn định (Không thiếu hụt, không hết hạn)</p>
            </div>
        `;
    } else {
        alertList.innerHTML = alerts.map(a => {
            const isDanger = a.type === 'danger';
            return `
                <div class="p-3.5 rounded-xl border flex items-start space-x-3 ${
                    isDanger ? 'bg-red-50 border-red-200 text-red-800' : 'bg-amber-50 border-amber-200 text-amber-800'
                }">
                    <i class="fa-solid ${a.icon} text-lg mt-0.5 ${isDanger ? 'text-red-500' : 'text-amber-500'}"></i>
                    <div class="flex-1">
                        <div class="font-bold text-sm">${a.title}</div>
                        <div class="text-xs mt-0.5 ${isDanger ? 'text-red-700' : 'text-amber-700'}">${a.desc}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // 2. Render danh sách hao hụt nhập thủ công
    if (losses.length === 0) {
        lossList.innerHTML = `<div class="text-center py-10 text-gray-400">Chưa có ghi nhận hao hụt nào</div>`;
    } else {
        lossList.innerHTML = losses.map(l => `
            <div class="p-3.5 rounded-xl border border-gray-100 bg-white hover:shadow-sm transition flex flex-col justify-between">
                <div class="flex justify-between items-start">
                    <span class="font-bold text-gray-800 text-sm">${l.productName}</span>
                    <span class="text-xs px-2 py-0.5 rounded font-semibold ${
                        l.isOverLimit ? 'bg-red-100 text-red-700 animate-pulse' : 'bg-gray-100 text-gray-600'
                    }">
                        ${l.isOverLimit ? 'Vượt định mức cho phép' : 'Định mức an toàn'}
                    </span>
                </div>
                <div class="text-xs text-gray-600 mt-2">
                    <span>Lý do: <b>${l.reason}</b></span>
                </div>
                <div class="flex justify-between items-center mt-2 pt-2 border-t border-gray-50 text-xs text-gray-500">
                    <span>Ngày: ${l.date}</span>
                    <span>Số lượng: <b class="text-red-600">-${l.quantity}</b> | Thiệt hại: <b class="text-red-600">${formatVND(l.cost)}</b></span>
                </div>
            </div>
        `).join('');
    }
}

// Khởi tạo các Modal khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', () => {
    injectInventoryModals();
});
