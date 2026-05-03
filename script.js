// Global variables
let currentUser = null;
let currentCard = null;
let currentProduct = null;
let currentCode = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkRememberMe();
    loadCards();
});

// Check Remember Me
function checkRememberMe() {
    const savedUser = localStorage.getItem('rememberedUser');
    if (savedUser) {
        const user = JSON.parse(savedUser);
        loginUser(user.username, user.password, true);
    } else {
        document.getElementById('authModal').style.display = 'flex';
    }
}

// Switch between login and register
function switchAuth(type) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabs = document.querySelectorAll('.tab-btn');
    
    if (type === 'login') {
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
        tabs[0].classList.add('active');
        tabs[1].classList.remove('active');
    } else {
        loginForm.classList.remove('active');
        registerForm.classList.add('active');
        tabs[0].classList.remove('active');
        tabs[1].classList.add('active');
    }
}

// Register function
async function register() {
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;
    
    if (!username || !password) {
        alert('Username dan password harus diisi!');
        return;
    }
    
    const response = await fetch('users.json');
    let users = await response.json();
    
    if (users.find(u => u.username === username)) {
        alert('Username sudah terdaftar!');
        return;
    }
    
    const newUser = {
        id: Date.now(),
        username: username,
        password: password,
        balance: 0,
        purchases: []
    };
    
    users.push(newUser);
    await saveUsers(users);
    alert('Registrasi berhasil! Silakan login.');
    switchAuth('login');
}

// Login function
async function login() {
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const rememberMe = document.getElementById('rememberMe').checked;
    
    loginUser(username, password, rememberMe);
}

async function loginUser(username, password, rememberMe) {
    const response = await fetch('users.json');
    const users = await response.json();
    
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        currentUser = user;
        
        if (rememberMe) {
            localStorage.setItem('rememberedUser', JSON.stringify({username, password}));
        }
        
        document.getElementById('authModal').style.display = 'none';
        document.getElementById('mainApp').style.display = 'block';
        document.getElementById('userName').innerHTML = `👤 ${user.username}`;
        document.getElementById('userBalance').innerText = user.balance;
        
        loadCards();
    } else {
        alert('Username atau password salah!');
    }
}

// Logout function
function logout() {
    currentUser = null;
    localStorage.removeItem('rememberedUser');
    document.getElementById('mainApp').style.display = 'none';
    document.getElementById('authModal').style.display = 'flex';
    document.getElementById('loginUsername').value = '';
    document.getElementById('loginPassword').value = '';
}

// Load cards from JSON
async function loadCards() {
    const response = await fetch('cards.json');
    const cards = await response.json();
    
    const container = document.getElementById('cardsContainer');
    container.innerHTML = '';
    
    cards.forEach(card => {
        const cardElement = document.createElement('div');
        cardElement.className = 'card';
        cardElement.onclick = () => showProducts(card);
        cardElement.innerHTML = `
            <div class="card-image">${card.icon || '🎮'}</div>
            <div class="card-content">
                <div class="card-title">${card.name}</div>
                <div class="card-description">${card.description}</div>
            </div>
        `;
        container.appendChild(cardElement);
    });
}

// Show products for selected card
async function showProducts(card) {
    currentCard = card;
    const response = await fetch(card.productFile);
    const products = await response.json();
    
    const modal = document.getElementById('productModal');
    const content = document.getElementById('productContent');
    
    content.innerHTML = `
        <h2>Pilih Produk - ${card.name}</h2>
        <div class="products-grid">
            ${products.map(product => `
                <div class="product-item" onclick="selectProduct(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                    <h3>${product.name}</h3>
                    <div class="product-price">Rp ${product.price.toLocaleString()}</div>
                    <small>Stok: ${product.stock}</small>
                </div>
            `).join('')}
        </div>
    `;
    
    modal.style.display = 'flex';
}

// Select product and show purchase form
function selectProduct(product) {
    if (currentUser.balance < product.price) {
        alert('Saldo tidak mencukupi! Silakan top up terlebih dahulu.');
        return;
    }
    
    currentProduct = product;
    document.getElementById('purchasePrice').innerHTML = `Total: Rp ${product.price.toLocaleString()}`;
    document.getElementById('productModal').style.display = 'none';
    document.getElementById('purchaseModal').style.display = 'flex';
}

// Purchase product
document.getElementById('purchaseForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const buyerName = document.getElementById('buyerName').value;
    const targetNumber = document.getElementById('targetNumber').value;
    const agreeTerms = document.getElementById('agreeTerms').checked;
    
    if (!agreeTerms) {
        alert('Anda harus menyetujui persyaratan!');
        return;
    }
    
    if (currentUser.balance < currentProduct.price) {
        alert('Saldo tidak mencukupi!');
        return;
    }
    
    // Generate random activation code
    const code = generateRandomCode();
    
    // Load codes from JSON
    const codeResponse = await fetch(currentCard.codeFile);
    let codes = await codeResponse.json();
    
    // Add new code
    const newCode = {
        id: Date.now(),
        code: code,
        productName: currentProduct.name,
        buyerName: buyerName,
        targetNumber: targetNumber,
        username: currentUser.username,
        status: 'pending',
        timestamp: new Date().toISOString()
    };
    
    codes.push(newCode);
    await saveCodes(currentCard.codeFile, codes);
    
    // Update user balance
    currentUser.balance -= currentProduct.price;
    currentUser.purchases.push({
        productId: currentProduct.id,
        code: code,
        timestamp: new Date().toISOString()
    });
    
    await updateUserBalance(currentUser.username, currentUser.balance);
    
    // Close modals and show code
    document.getElementById('purchaseModal').style.display = 'none';
    document.getElementById('userBalance').innerText = currentUser.balance;
    currentCode = code;
    
    document.getElementById('activationCode').innerText = code;
    document.getElementById('codeModal').style.display = 'flex';
});

// Generate random code
function generateRandomCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 12; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// Copy code to clipboard
function copyCode() {
    navigator.clipboard.writeText(currentCode);
    alert('Kode berhasil disalin!');
}

// Send code to bot
function sendToBot() {
    const message = `Kode Aktivasi: ${currentCode}\nUsername: ${currentUser.username}\nProduk: ${currentProduct.name}`;
    const whatsappUrl = `https://wa.me/6285177118565?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
}

// Top up via WhatsApp
function topUpManual() {
    const message = `Halo Admin, saya ingin top up saldo.\nUsername: ${currentUser.username}\nJumlah: [masukkan jumlah]`;
    const whatsappUrl = `https://wa.me/6285177118565?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
}

// Close product modal
function closeProductModal() {
    document.getElementById('productModal').style.display = 'none';
}

// Helper functions for JSON operations
async function saveUsers(users) {
    // In a real app, this would be a server endpoint
    // For demo, we'll use localStorage
    localStorage.setItem('users', JSON.stringify(users));
}

async function updateUserBalance(username, newBalance) {
    const response = await fetch('users.json');
    let users = await response.json();
    const userIndex = users.findIndex(u => u.username === username);
    if (userIndex !== -1) {
        users[userIndex].balance = newBalance;
        await saveUsers(users);
    }
}

async function saveCodes(fileName, codes) {
    localStorage.setItem(fileName, JSON.stringify(codes));
}