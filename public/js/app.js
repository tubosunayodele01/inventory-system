const app = {
    state: {
        user: null,
        products: [],
        cart: [],
        paymentMethod: 'Cash'
    },

    init: () => {
        // Check for local storage user
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            app.state.user = JSON.parse(storedUser);
            app.navigate();
        } else {
            app.showView('login-view');
        }

        // Event Listeners
        document.getElementById('login-form').addEventListener('submit', app.handleLogin);
        document.getElementById('product-form').addEventListener('submit', app.handleProductSubmit);
        document.getElementById('logout-btn-admin').addEventListener('click', app.logout);
        document.getElementById('logout-btn-pos').addEventListener('click', app.logout);

        // POS Listeners
        const rfInput = document.getElementById('rf-scanner');
        if (rfInput) {
            rfInput.addEventListener('change', app.handleScannerInput);
            rfInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') app.handleScannerInput(e);
            });
        }

        // Search listener
        document.getElementById('pos-search').addEventListener('input', (e) => app.renderPosGrid(e.target.value));
    },

    // Navigation & View Switching
    showView: (viewId) => {
        ['login-view', 'admin-view', 'pos-view'].forEach(id => {
            document.getElementById(id).classList.add('hidden');
        });
        document.getElementById(viewId).classList.remove('hidden');
    },

    navigate: () => {
        if (!app.state.user) return app.showView('login-view');

        if (app.state.user.role === 'admin') {
            app.showView('admin-view');
            app.loadProducts();
        } else {
            app.showView('pos-view');
            app.loadProducts();
        }
    },

    // Auth
    handleLogin: async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();

            if (res.ok) {
                app.state.user = data;
                localStorage.setItem('user', JSON.stringify(data));
                app.navigate();
            } else {
                app.showError('login-error', data.message);
            }
        } catch (err) {
            app.showError('login-error', 'Server error');
        }
    },

    logout: () => {
        app.state.user = null;
        localStorage.removeItem('user');
        app.showView('login-view');
    },

    // Data Fetching
    loadProducts: async () => {
        const res = await fetch('/api/products');
        app.state.products = await res.json();

        if (app.state.user.role === 'admin') {
            app.renderInventory();
        } else {
            app.renderPosGrid();
        }
    },

    // Admin Features
    renderInventory: () => {
        const tbody = document.querySelector('#inventory-table tbody');
        tbody.innerHTML = app.state.products.map(p => `
            <tr class="${p.quantity <= p.lowStockThreshold ? 'low-stock' : ''}">
                <td><img src="${p.imageUrl || '/images/placeholder.png'}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;"></td>
                <td style="font-family: monospace;">${p.barcode || '-'}</td>
                <td>
                    <strong>${p.name}</strong><br>
                    <span style="font-size: 0.8rem; color: var(--text-muted);">${p.description || ''}</span>
                </td>
                <td>${p.quantity} <span style="color: ${p.quantity <= p.lowStockThreshold ? 'red' : 'inherit'}">${p.quantity <= p.lowStockThreshold ? '(Low)' : ''}</span></td>
                <td>${p.supplier || '-'}</td>
                <td>${p.expiryDate ? new Date(p.expiryDate).toLocaleDateString() : '-'}</td>
                <td>${p.lowStockThreshold}</td>
                 <td>$${(p.price * p.quantity).toFixed(2)}</td>
                <td>
                    <button onclick="app.editProduct('${p._id}')" class="btn btn-primary" style="padding: 0.4rem 0.8rem;">Edit</button>
                    <button onclick="app.deleteProduct('${p._id}')" class="btn btn-danger" style="padding: 0.4rem 0.8rem;">Del</button>
                </td>
            </tr>
        `).join('');

        // Calculate and render Inventory Stats locally
        const totalValue = app.state.products.reduce((acc, p) => acc + (p.price * p.quantity), 0);
        const lowStockCount = app.state.products.filter(p => p.quantity <= p.lowStockThreshold).length;

        document.getElementById('stat-value').textContent = `$${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
        document.getElementById('stat-alerts').textContent = lowStockCount;

        // Fetch Server Stats (Revenue)
        app.loadDashboardStats();
    },

    loadDashboardStats: async () => {
        try {
            const res = await fetch('/api/orders/stats');
            if (res.ok) {
                const stats = await res.json();
                document.getElementById('stat-revenue').textContent = `$${stats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;

                // Render Recent Orders if on analytics tab
                const tbody = document.querySelector('#analytics-table tbody');
                if (tbody) {
                    tbody.innerHTML = stats.recentOrders.map(o => `
                        <tr>
                            <td>${new Date(o.createdAt).toLocaleDateString()}</td>
                            <td>${o.salesRep ? o.salesRep.username : 'Unknown'}</td>
                            <td>${o.items.length} items</td>
                            <td>$${o.totalAmount.toFixed(2)}</td>
                        </tr>
                    `).join('');
                }
            }
        } catch (e) {
            console.error("Failed to load stats", e);
        }
    },

    showAdminTab: (tabName) => {
        // Hides all tabs
        ['inventory', 'analytics', 'settings'].forEach(t => {
            const el = document.getElementById(`tab-${t}`);
            if (el) el.classList.add('hidden');
        });

        // Show selected
        const selected = document.getElementById(`tab-${tabName}`);
        if (selected) selected.classList.remove('hidden');

        // Update Sidebar Active State
        document.querySelectorAll('.sidebar .nav-item').forEach(el => {
            el.classList.remove('active');
            if (el.textContent.toLowerCase().includes(tabName)) el.classList.add('active');
        });

        if (tabName === 'analytics') {
            app.loadDashboardStats();
        }
    },

    openAddProductModal: () => {
        document.getElementById('product-form').reset();
        document.getElementById('prod-id').value = '';
        document.getElementById('product-modal').classList.remove('hidden');
    },

    editProduct: (id) => {
        const p = app.state.products.find(x => x._id === id);
        if (!p) return;
        document.getElementById('prod-id').value = p._id;
        document.getElementById('prod-name').value = p.name;
        document.getElementById('prod-barcode').value = p.barcode || '';
        document.getElementById('prod-img').value = p.imageUrl || '';
        document.getElementById('prod-desc').value = p.description || '';
        document.getElementById('prod-category').value = p.category;
        document.getElementById('prod-supplier').value = p.supplier || '';
        document.getElementById('prod-price').value = p.price;
        document.getElementById('prod-qty').value = p.quantity;
        document.getElementById('prod-threshold').value = p.lowStockThreshold;

        if (p.expiryDate) {
            document.getElementById('prod-expiry').value = new Date(p.expiryDate).toISOString().split('T')[0];
        } else {
            document.getElementById('prod-expiry').value = '';
        }

        document.getElementById('product-modal').classList.remove('hidden');
    },

    handleProductSubmit: async (e) => {
        e.preventDefault();
        const id = document.getElementById('prod-id').value;
        const product = {
            name: document.getElementById('prod-name').value,
            barcode: document.getElementById('prod-barcode').value,
            description: document.getElementById('prod-desc').value,
            category: document.getElementById('prod-category').value,
            supplier: document.getElementById('prod-supplier').value,
            imageUrl: document.getElementById('prod-img').value,
            price: parseFloat(document.getElementById('prod-price').value),
            quantity: parseInt(document.getElementById('prod-qty').value),
            lowStockThreshold: parseInt(document.getElementById('prod-threshold').value),
            expiryDate: document.getElementById('prod-expiry').value || null
        };

        const method = id ? 'PUT' : 'POST';
        const url = id ? `/api/products/${id}` : '/api/products';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(product)
        });

        if (!res.ok) {
            const data = await res.json();
            return alert(data.message); // Handle duplicate barcode error etc
        }

        app.closeModal('product-modal');
        app.loadProducts();
    },

    deleteProduct: async (id) => {
        if (!confirm('Are you sure?')) return;
        await fetch(`/api/products/${id}`, { method: 'DELETE' });
        app.loadProducts();
    },

    // POS Features
    handleScannerInput: (e) => {
        const barcode = e.target.value.trim();
        if (!barcode) return;

        const product = app.state.products.find(p => p.barcode === barcode);

        if (product) {
            app.addToCart(product._id);
            // Visual feedback or sound could go here
        } else {
            alert('Product not found: ' + barcode);
        }

        // Reset input for next scan
        e.target.value = '';
        e.target.focus();
    },

    setPaymentMethod: (method) => {
        app.state.paymentMethod = method;

        // Update UI
        document.getElementById('pay-cash').classList.remove('active-payment');
        document.getElementById('pay-card').classList.remove('active-payment');

        if (method === 'Cash') {
            document.getElementById('pay-cash').classList.add('active-payment');
        } else {
            document.getElementById('pay-card').classList.add('active-payment');
        }
    },

    renderPosGrid: (search = '') => {
        const grid = document.getElementById('pos-products');
        const term = search.toLowerCase();

        const filtered = app.state.products.filter(p =>
            p.name.toLowerCase().includes(term) ||
            p.category.toLowerCase().includes(term) ||
            (p.barcode && p.barcode.toLowerCase().includes(term))
        );

        grid.innerHTML = filtered.map(p => `
            <div class="glass-panel product-card ${p.quantity === 0 ? 'inactive' : ''}" onclick="app.addToCart('${p._id}')">
                <div style="height: 120px; text-align: center; margin-bottom: 0.5rem;">
                    <img src="${p.imageUrl || '/images/placeholder.png'}" alt="${p.name}" style="max-height: 100%; max-width: 100%; object-fit: contain;">
                </div>
                <h3>${p.name}</h3>
                <p style="font-size: 0.8rem; color: var(--text-muted);">${p.barcode || ''}</p>
                <div class="flex justify-between items-center mt-4">
                    <span class="price">$${p.price.toFixed(2)}</span>
                    <span style="font-size: 0.8rem;">Stock: ${p.quantity}</span>
                </div>
            </div>
        `).join('');
    },

    addToCart: (productId) => {
        const product = app.state.products.find(p => p._id === productId);
        if (!product || product.quantity === 0) return alert('Out of stock');

        const existing = app.state.cart.find(item => item.product._id === productId);
        if (existing) {
            if (existing.quantity >= product.quantity) return alert('No more stock available');
            existing.quantity++;
        } else {
            app.state.cart.push({ product, quantity: 1 });
        }
        app.renderCart();
    },

    renderCart: () => {
        const container = document.getElementById('cart-items');
        let total = 0;

        container.innerHTML = app.state.cart.map((item, index) => {
            const itemTotal = item.product.price * item.quantity;
            total += itemTotal;
            return `
                <div class="cart-item">
                    <div>
                        <div style="font-weight: 600;">${item.product.name}</div>
                        <div style="font-size: 0.8rem; color: var(--text-muted);">$${item.product.price} x ${item.quantity}</div>
                    </div>
                    <div class="flex items-center gap-2">
                        <span style="font-weight: bold;">$${itemTotal.toFixed(2)}</span>
                        <button onclick="app.removeFromCart(${index})" style="background:none; border:none; color: var(--danger); cursor:pointer;">×</button>
                    </div>
                </div>
            `;
        }).join('');

        document.getElementById('cart-total').textContent = `$${total.toFixed(2)}`;
    },

    removeFromCart: (index) => {
        app.state.cart.splice(index, 1);
        app.renderCart();
    },

    processCheckout: async () => {
        if (app.state.cart.length === 0) return alert('Cart is empty');

        const order = {
            salesRepId: app.state.user._id,
            items: app.state.cart.map(item => ({
                product: item.product._id,
                name: item.product.name,
                quantity: item.quantity,
                price: item.product.price
            })),
            totalAmount: app.state.cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0),
            paymentMethod: app.state.paymentMethod
        };

        const res = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(order)
        });

        if (res.ok) {
            app.showReceipt(order);
            app.state.cart = [];
            app.renderCart();
            app.loadProducts(); // Refresh stock
        } else {
            const data = await res.json();
            alert(`Error: ${data.message}`);
        }
    },

    showReceipt: (order) => {
        document.getElementById('receipt-date').textContent = new Date().toLocaleString() + ` (${order.paymentMethod || 'Cash'})`;
        document.getElementById('receipt-items').innerHTML = order.items.map(item => `
            <div style="display: flex; justify-content: space-between;">
                <span>${item.name} x${item.quantity}</span>
                <span>$${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `).join('');
        document.getElementById('receipt-total').textContent = `Total: $${order.totalAmount.toFixed(2)}`;
        document.getElementById('receipt-modal').classList.remove('hidden');
    },

    // Helpers
    closeModal: (id) => document.getElementById(id).classList.add('hidden'),

    showError: (id, msg) => {
        const el = document.getElementById(id);
        el.textContent = msg;
        el.style.display = 'block';
    }
};

window.onload = app.init;
// Make app global
window.app = app;
