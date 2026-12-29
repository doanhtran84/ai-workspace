// pos.js - Nghiệp vụ bán hàng, tính tiền, giỏ hàng và in hóa đơn nhiệt

let cart = [];

function renderPOSProducts() {
    const grid = document.getElementById('pos-product-grid');
    if (!grid) return;

    const products = getStoredData(STORAGE_KEYS.PRODUCTS);
    const searchInput = document.getElementById('pos-search');
    const keyword = searchInput ? searchInput.value.trim().toLowerCase() : '';

    const filtered = products.filter(p => p.name.toLowerCase().includes(keyword));

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-12 text-gray-400">
                <i class="fa-solid fa-mug-saucer text-4xl mb-2 block"></i>
                Không tìm thấy món nước nào phù hợp
            </div>
        `;
        return;
    }

    grid.innerHTML = filtered.map(product => {
        const isOutOfStock = Number(product.stock) <= 0;
        return `
            <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-col justify-between transition hover:shadow-md ${isOutOfStock ? 'opacity-60 grayscale' : ''}">
                <div>
                    <div class="flex justify-between items-start">
                        <span class="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-medium">${product.category || 'Nước uống'}</span>
                        <span class="text-xs font-semibold ${Number(product.stock) <= Number(product.minStock) ? 'text-red-500' : 'text-gray-500'}">
                            Còn: ${product.stock} ${product.unit || 'ly'}
                        </span>
                    </div>
                    <h3 class="font-bold text-gray-800 text-base mt-2 line-clamp-1" title="${product.name}">${product.name}</h3>
                    <p class="text-orange-600 font-bold mt-1 text-base">${formatVND(product.price)}</p>
                </div>
                <button 
                    onclick="addToCart(${product.id})" 
                    ${isOutOfStock ? 'disabled' : ''}
                    class="mt-4 w-full py-2 px-3 rounded-lg text-sm font-semibold transition flex items-center justify-center space-x-1 ${
                        isOutOfStock 
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                            : 'bg-orange-50 text-orange-600 hover:bg-orange-500 hover:text-white'
                    }">
                    <i class="fa-solid fa-plus text-xs"></i>
                    <span>${isOutOfStock ? 'Hết hàng' : 'Thêm món'}</span>
                </button>
            </div>
        `;
    }).join('');
}

function addToCart(productId) {
    const products = getStoredData(STORAGE_KEYS.PRODUCTS);
    const product = products.find(p => p.id === productId);

    if (!product) return;

    if (product.stock <= 0) {
        alert('Món này đã hết hàng trong kho!');
        return;
    }

    const existingIndex = cart.findIndex(item => item.id === productId);
    if (existingIndex > -1) {
        if (cart[existingIndex].quantity + 1 > product.stock) {
            alert(`Kho chỉ còn ${product.stock} ${product.unit || 'ly'}! Không thể thêm nữa.`);
            return;
        }
        cart[existingIndex].quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            cost: Number(product.cost) || 0,
            quantity: 1
        });
    }

    renderCart();
}

function updateCartQuantity(productId, delta) {
    const itemIndex = cart.findIndex(i => i.id === productId);
    if (itemIndex === -1) return;

    const products = getStoredData(STORAGE_KEYS.PRODUCTS);
    const product = products.find(p => p.id === productId);
    const maxStock = product ? product.stock : 9999;

    const newQty = cart[itemIndex].quantity + delta;

    if (newQty > maxStock) {
        alert(`Số lượng vượt quá tồn kho hiện có (${maxStock})!`);
        return;
    }

    if (newQty <= 0) {
        cart.splice(itemIndex, 1);
    } else {
        cart[itemIndex].quantity = newQty;
    }

    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    renderCart();
}

function clearCart() {
    cart = [];
    renderCart();
}

function calculateCartTotal() {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

function renderCart() {
    const cartContainer = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');

    if (!cartContainer || !totalEl) return;

    if (cart.length === 0) {
        cartContainer.innerHTML = '<p class="text-gray-400 text-center py-8">Chưa có sản phẩm nào trong đơn</p>';
        totalEl.textContent = '0 đ';
        return;
    }

    cartContainer.innerHTML = cart.map(item => `
        <div class="flex items-center justify-between p-2 bg-gray-50 rounded-lg border border-gray-100">
            <div class="flex-1 min-w-0 pr-2">
                <h4 class="text-sm font-semibold text-gray-800 truncate">${item.name}</h4>
                <div class="text-xs text-orange-600 font-medium">${formatVND(item.price)}</div>
            </div>
            <div class="flex items-center space-x-2">
                <button onclick="updateCartQuantity(${item.id}, -1)" class="w-6 h-6 bg-white border border-gray-300 rounded flex items-center justify-center text-gray-600 hover:bg-gray-100 active:scale-95 text-xs">
                    <i class="fa-solid fa-minus"></i>
                </button>
                <span class="text-sm font-bold w-6 text-center text-gray-700">${item.quantity}</span>
                <button onclick="updateCartQuantity(${item.id}, 1)" class="w-6 h-6 bg-white border border-gray-300 rounded flex items-center justify-center text-gray-600 hover:bg-gray-100 active:scale-95 text-xs">
                    <i class="fa-solid fa-plus"></i>
                </button>
                <button onclick="removeFromCart(${item.id})" class="text-red-400 hover:text-red-600 p-1 text-sm ml-1" title="Xóa">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        </div>
    `).join('');

    totalEl.textContent = formatVND(calculateCartTotal());
}

function checkout() {
    if (cart.length === 0) {
        alert('Giỏ hàng đang trống! Vui lòng chọn món nước.');
        return;
    }

    const products = getStoredData(STORAGE_KEYS.PRODUCTS);

    for (const item of cart) {
        const prod = products.find(p => p.id === item.id);
        if (!prod || prod.stock < item.quantity) {
            alert(`Sản phẩm "${item.name}" không đủ số lượng tồn kho để xuất bán.`);
            return;
        }
    }

    // Trừ tồn kho sản phẩm
    products.forEach(p => {
        const cartItem = cart.find(c => c.id === p.id);
        if (cartItem) {
            p.stock = Math.max(0, p.stock - cartItem.quantity);
        }
    });
    setStoredData(STORAGE_KEYS.PRODUCTS, products);

    // Lưu giao dịch
    const transactions = getStoredData(STORAGE_KEYS.TRANSACTIONS);
    const invoiceId = 'HD' + Date.now().toString().slice(-6);
    const nowIso = new Date().toISOString();
    const orderTotal = calculateCartTotal();

    const newTransaction = {
        id: invoiceId,
        timestamp: nowIso,
        items: JSON.parse(JSON.stringify(cart)),
        total: orderTotal,
        cashier: currentUser ? currentUser.name : 'Nhân viên'
    };

    transactions.push(newTransaction);
    setStoredData(STORAGE_KEYS.TRANSACTIONS, transactions);

    // Hiển thị modal in hóa đơn nhiệt
    showThermalReceipt(newTransaction);

    // Dọn giỏ hàng & cập nhật giao diện
    clearCart();
    renderPOSProducts();
}

function showThermalReceipt(transaction) {
    const modal = document.getElementById('print-modal');
    const printTime = document.getElementById('print-time');
    const printItems = document.getElementById('print-items');
    const printTotal = document.getElementById('print-total');

    if (!modal || !printTime || !printItems || !printTotal) return;

    printTime.textContent = `Số: ${transaction.id} - Ngày: ${formatDate(transaction.timestamp)}`;

    printItems.innerHTML = transaction.items.map(item => `
        <div class="flex justify-between items-center py-0.5">
            <span class="truncate flex-1">${item.name} x${item.quantity}</span>
            <span class="ml-2 font-medium">${formatVND(item.price * item.quantity)}</span>
        </div>
    `).join('');

    printTotal.textContent = formatVND(transaction.total);

    modal.classList.remove('hidden');
}

function closePrintModal() {
    const modal = document.getElementById('print-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Lắng nghe sự kiện ô tìm kiếm POS
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('pos-search');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            renderPOSProducts();
        });
    }
});
