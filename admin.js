// Load data on page load
document.addEventListener('DOMContentLoaded', () => {
    loadUsers();
    loadProducts();
    loadTransactions();
});

async function loadUsers() {
    const response = await fetch('users.json');
    const users = await response.json();
    
    const usersList = document.getElementById('usersList');
    const userSelect = document.getElementById('adminUserId');
    
    usersList.innerHTML = '<h3>Daftar User</h3>';
    userSelect.innerHTML = '';
    
    users.forEach(user => {
        usersList.innerHTML += `
            <div class="transaction-item">
                <strong>${user.username}</strong><br>
                Saldo: Rp ${user.balance.toLocaleString()}<br>
                Total Pembelian: ${user.purchases?.length || 0}
            </div>
        `;
        
        const option = document.createElement('option');
        option.value = user.username;
        option.textContent = `${user.username} - Saldo: Rp ${user.balance.toLocaleString()}`;
        userSelect.appendChild(option);
    });
}

async function updateUserBalance() {
    const username = document.getElementById('adminUserId').value;
    const amount = parseInt(document.getElementById('balanceAmount').value);
    
    if (!username || !amount) {
        alert('Pilih user dan masukkan jumlah!');
        return;
    }
    
    const response = await fetch('users.json');
    let users = await response.json();
    const userIndex = users.findIndex(u => u.username === username);
    
    if (userIndex !== -1) {
        users[userIndex].balance += amount;
        await saveUsers(users);
        alert('Saldo berhasil diupdate!');
        loadUsers();
    }
}

async function loadProducts() {
    const response = await fetch('cards.json');
    const cards = await response.json();
    
    const productsList = document.getElementById('productsList');
    productsList.innerHTML = '<h3>Daftar Produk</h3>';
    
    for (const card of cards) {
        const productResponse = await fetch(card.productFile);
        const products = await productResponse.json();
        
        productsList.innerHTML += `
            <div class="transaction-item">
                <strong>${card.name}</strong>
                ${products.map(p => `
                    <div style="margin-left: 20px; margin-top: 10px;">
                        📦 ${p.name} - Rp ${p.price.toLocaleString()} (Stok: ${p.stock})
                    </div>
                `).join('')}
            </div>
        `;
    }
}

async function loadTransactions() {
    const cards = await fetch('cards.json').then(r => r.json());
    const transactionsList = document.getElementById('transactionsList');
    transactionsList.innerHTML = '<h3>Transaksi Pending</h3>';
    
    for (const card of cards) {
        const codesData = localStorage.getItem(card.codeFile);
        if (codesData) {
            const codes = JSON.parse(codesData);
            const pendingCodes = codes.filter(c => c.status === 'pending');
            
            pendingCodes.forEach(code => {
                transactionsList.innerHTML += `
                    <div class="transaction-item">
                        <strong>Kode: ${code.code}</strong><br>
                        Produk: ${code.productName}<br>
                        Pembeli: ${code.buyerName}<br>
                        Target: ${code.targetNumber}<br>
                        User: ${code.username}<br>
                        Status: ${code.status}<br>
                        <button onclick="updateStatus('${card.codeFile}', ${code.id})" class="btn-primary" style="margin-top: 10px;">
                            Mark as Success
                        </button>
                    </div>
                `;
            });
        }
    }
}

async function updateStatus(codeFile, codeId) {
    const codesData = localStorage.getItem(codeFile);
    if (codesData) {
        let codes = JSON.parse(codesData);
        const codeIndex = codes.findIndex(c => c.id === codeId);
        if (codeIndex !== -1) {
            codes[codeIndex].status = 'success';
            localStorage.setItem(codeFile, JSON.stringify(codes));
            alert('Status berhasil diupdate!');
            loadTransactions();
        }
    }
}

function addNewProduct() {
    const productName = document.getElementById('newProductName').value;
    const price = document.getElementById('newProductPrice').value;
    
    if (!productName || !price) {
        alert('Lengkapi data produk!');
        return;
    }
    
    alert('Fitur ini memerlukan backend server untuk implementasi penuh.');
}

async function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}