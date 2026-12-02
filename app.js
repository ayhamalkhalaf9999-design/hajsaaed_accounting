// ============================================================
// 🔥 APP.JS v4.3 — LOADED (إضافة تعديل/حذف الدفعات)
// ============================================================
console.log('%c🔥 APP.JS v4.3 LOADED 🔥', 'background:#0a3578;color:#fff;font-size:16px;padding:8px 16px;border-radius:4px;font-weight:900;');

// ============================================================
// FIREBASE INITIALIZATION
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyB-V2Cxj-eeXRUCxqTRtCa-iN6BS8DiKeY",
  authDomain: "hajsaaed.firebaseapp.com",
  databaseURL: "https://hajsaaed-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "hajsaaed",
  storageBucket: "hajsaaed.firebasestorage.app",
  messagingSenderId: "110907490722",
  appId: "1:110907490722:web:b6cdbb7b991cd71daa32fb"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

// ============================================================
// المتغيرات العالمية
// ============================================================
const refInvoices = db.ref('invoices');
const refCustomers = db.ref('customers');
const refInvoiceCounter = db.ref('invoiceCounter');
const refPayments = db.ref('payments');
const refItemsCatalog = db.ref('itemsCatalog');
const refPurchaseInvoices = db.ref('purchaseInvoices');
const refPurchaseCounter = db.ref('purchaseInvoiceCounter');
const refExpenses = db.ref('expenses');

let invoices = [];
let customers = [];
let invoiceCounter = 0;
let paymentsLog = [];
let itemsCatalog = [];
let purchaseInvoices = [];
let purchaseInvoiceCounter = 0;
let expenses = [];

let currentEditingInvoiceId = null;
let ignoreStatusChange = false;
let currentReportPeriod = 'today';
let currentCustomerFilter = 'debtors';
let currentStockAdjustIndex = null;
let currentEditingPaymentId = null;   // ✅ جديد — لتعديل الدفعات

// ============================================================
// حالة الاتصال
// ============================================================
let isOnline = navigator.onLine;
window.addEventListener('online', () => {
    isOnline = true;
    showToast('تم استعادة الاتصال بالإنترنت. جاري المزامنة...', 'success');
    syncToFirebase();
});
window.addEventListener('offline', () => {
    isOnline = false;
    showToast('أنت غير متصل بالإنترنت. البيانات ستحفظ محلياً.', 'error');
});

// ============================================================
// التخزين المحلي
// ============================================================
function localGet(key, fallback) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch (e) { return fallback; }
}
function localSet(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// ============================================================
// طبقة البيانات
// ============================================================
async function loadAllData() {
    if (navigator.onLine) {
        try {
            const snapInvoices = await refInvoices.once('value');
            invoices = snapInvoices.val() || [];
            const snapCustomers = await refCustomers.once('value');
            customers = snapCustomers.val() || [];
            const snapCounter = await refInvoiceCounter.once('value');
            invoiceCounter = snapCounter.val() || 0;
            const snapPayments = await refPayments.once('value');
            paymentsLog = snapPayments.val() || [];
            const snapCatalog = await refItemsCatalog.once('value');
            itemsCatalog = snapCatalog.val() || [];
            const snapPurchases = await refPurchaseInvoices.once('value');
            purchaseInvoices = snapPurchases.val() || [];
            const snapPurCounter = await refPurchaseCounter.once('value');
            purchaseInvoiceCounter = snapPurCounter.val() || 0;
            const snapExpenses = await refExpenses.once('value');
            expenses = snapExpenses.val() || [];
            saveLocalData();
            console.log('✅ تم تحميل البيانات من Firebase');
        } catch (error) {
            console.error('❌ فشل التحميل من Firebase:', error);
            loadLocalData();
        }
    } else {
        loadLocalData();
    }
}

function loadLocalData() {
    invoices = localGet('invoices', []);
    customers = localGet('customers', []);
    invoiceCounter = localGet('invoiceCounter', 0);
    paymentsLog = localGet('paymentsLog', []);
    itemsCatalog = localGet('itemsCatalog', []);
    purchaseInvoices = localGet('purchaseInvoices', []);
    purchaseInvoiceCounter = localGet('purchaseInvoiceCounter', 0);
    expenses = localGet('expenses', []);
    console.log('📦 تم تحميل البيانات من التخزين المحلي');
}

function saveAll() {
    saveLocalData();
    if (navigator.onLine) {
        syncToFirebase();
    } else {
        localStorage.setItem('pendingSync', 'true');
    }
}

function saveLocalData() {
    localSet('invoices', invoices);
    localSet('customers', customers);
    localSet('invoiceCounter', invoiceCounter);
    localSet('paymentsLog', paymentsLog);
    localSet('itemsCatalog', itemsCatalog);
    localSet('purchaseInvoices', purchaseInvoices);
    localSet('purchaseInvoiceCounter', purchaseInvoiceCounter);
    localSet('expenses', expenses);
}

async function syncToFirebase() {
    try {
        await refInvoices.set(invoices);
        await refCustomers.set(customers);
        await refInvoiceCounter.set(invoiceCounter);
        await refPayments.set(paymentsLog);
        await refItemsCatalog.set(itemsCatalog);
        await refPurchaseInvoices.set(purchaseInvoices);
        await refPurchaseCounter.set(purchaseInvoiceCounter);
        await refExpenses.set(expenses);
        localStorage.removeItem('pendingSync');
        console.log('☁️ تمت المزامنة مع Firebase');
    } catch (e) {
        console.error('فشلت المزامنة:', e);
    }
}

// ============================================================
// الشعار
// ============================================================
const DEFAULT_LOGO_BASE64 = 'data:image/png;base64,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BEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEEQBEE45hD9f78f/fzhxf+xAAAAAElFTkSuQmCC';
let logoBase64 = '';

function loadLogoAsBase64() {
    return new Promise((resolve) => {
        if (DEFAULT_LOGO_BASE64 && DEFAULT_LOGO_BASE64.startsWith('data:image')) {
            resolve(DEFAULT_LOGO_BASE64);
            return;
        }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            try {
                const dataURL = canvas.toDataURL('image/png');
                resolve(dataURL);
            } catch (e) { console.warn('⚠️ تعذّر تحويل الشعار'); resolve(''); }
        };
        img.onerror = () => { console.warn('⚠️ لم يتم العثور على logo.png'); resolve(''); };
        img.src = 'logo.png';
    });
}

// ============================================================
// TOAST
// ============================================================
function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast ' + type + ' show';
    clearTimeout(t._timeout);
    t._timeout = setTimeout(() => t.classList.remove('show'), 3000);
}

// ============================================================
// تنسيق التاريخ
// ============================================================
function formatDateDisplay(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return parts[2] + '/' + parts[1] + '/' + parts[0];
}

// ============================================================
// 🔒 كلمة السر
// ============================================================
function hasPassword() {
    const pw = localStorage.getItem('appPassword');
    return pw !== null && pw !== '' && /^\d{4}$/.test(pw);
}
function isValidPassword(pw) {
    return /^\d{4}$/.test(pw);
}

function openSetPasswordModal() {
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmPassword').value = '';
    document.getElementById('setPasswordModal').classList.add('show');
    setTimeout(() => document.getElementById('newPassword').focus(), 100);
}
function closeSetPasswordModal() {
    document.getElementById('setPasswordModal').classList.remove('show');
}

function openChangePasswordModal() {
    document.getElementById('currentPassword').value = '';
    document.getElementById('newPasswordChange').value = '';
    document.getElementById('confirmPasswordChange').value = '';
    document.getElementById('changePasswordModal').classList.add('show');
    setTimeout(() => document.getElementById('currentPassword').focus(), 100);
}
function closeChangePasswordModal() {
    document.getElementById('changePasswordModal').classList.remove('show');
}

function openRemovePasswordModal() {
    document.getElementById('removeCurrentPassword').value = '';
    document.getElementById('removePasswordModal').classList.add('show');
    setTimeout(() => document.getElementById('removeCurrentPassword').focus(), 100);
}
function closeRemovePasswordModal() {
    document.getElementById('removePasswordModal').classList.remove('show');
}

function savePassword() {
    const pw = document.getElementById('newPassword').value.trim();
    const confirm = document.getElementById('confirmPassword').value.trim();
    if (!isValidPassword(pw)) {
        showToast('⚠️ كلمة السر يجب أن تكون 4 أرقام فقط', 'error');
        return;
    }
    if (pw !== confirm) {
        showToast('⚠️ كلمتا السر غير متطابقتين', 'error');
        return;
    }
    localStorage.setItem('appPassword', pw);
    sessionStorage.setItem('unlocked', 'true');
    closeSetPasswordModal();
    updatePasswordSection();
    showToast('✅ تم تعيين كلمة السر بنجاح. ستحتاجها عند فتح البرنامج لاحقاً.');
}

function saveChangedPassword() {
    const current = document.getElementById('currentPassword').value.trim();
    const newPw = document.getElementById('newPasswordChange').value.trim();
    const confirm = document.getElementById('confirmPasswordChange').value.trim();
    const stored = localStorage.getItem('appPassword');

    if (current !== stored) { showToast('⚠️ كلمة السر الحالية غير صحيحة', 'error'); return; }
    if (!isValidPassword(newPw)) { showToast('⚠️ كلمة السر الجديدة يجب أن تكون 4 أرقام', 'error'); return; }
    if (newPw !== confirm) { showToast('⚠️ كلمتا السر الجديدتان غير متطابقتين', 'error'); return; }
    if (newPw === current) { showToast('⚠️ كلمة السر الجديدة مطابقة للحالية', 'error'); return; }

    localStorage.setItem('appPassword', newPw);
    closeChangePasswordModal();
    updatePasswordSection();
    showToast('✅ تم تغيير كلمة السر بنجاح');
}

function confirmRemovePassword() {
    const current = document.getElementById('removeCurrentPassword').value.trim();
    const stored = localStorage.getItem('appPassword');
    if (current !== stored) { showToast('⚠️ كلمة السر غير صحيحة', 'error'); return; }
    localStorage.removeItem('appPassword');
    sessionStorage.removeItem('unlocked');
    closeRemovePasswordModal();
    updatePasswordSection();
    showToast('✅ تم إزالة كلمة السر. البرنامج الآن مفتوح بلا قفل');
}

function checkPassword() {
    const input = document.getElementById('unlockInput').value.trim();
    const stored = localStorage.getItem('appPassword');
    if (input === stored) {
        sessionStorage.setItem('unlocked', 'true');
        document.getElementById('unlock-screen').style.display = 'none';
        document.getElementById('main-app').style.display = 'block';
        document.getElementById('unlockError').textContent = '';
        document.getElementById('unlockInput').value = '';
    } else {
        document.getElementById('unlockError').textContent = '❌ كلمة السر غير صحيحة';
        document.getElementById('unlockInput').value = '';
        document.getElementById('unlockInput').focus();
    }
}

function updatePasswordSection() {
    const status = document.getElementById('passwordStatus');
    const actions = document.getElementById('passwordActions');
    if (!status || !actions) return;
    if (hasPassword()) {
        status.innerHTML = `<div style="padding:12px; background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); border-radius:8px; color:var(--success); font-weight:600;">✅ كلمة السر مفعّلة</div>`;
        actions.innerHTML = `
            <button class="btn btn-warning" onclick="openChangePasswordModal()">🔐 تغيير كلمة السر</button>
            <button class="btn btn-danger" onclick="openRemovePasswordModal()">🗑️ إزالة كلمة السر</button>
        `;
    } else {
        status.innerHTML = `<div style="padding:12px; background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.3); border-radius:8px; color:var(--warning); font-weight:600;">⚠️ لا توجد كلمة سر — البرنامج مفتوح</div>`;
        actions.innerHTML = `<button class="btn btn-primary" onclick="openSetPasswordModal()">🔒 إضافة كلمة سر</button>`;
    }
}

setTimeout(() => {
    const setModal = document.getElementById('setPasswordModal');
    if (setModal) setModal.addEventListener('click', function (e) { if (e.target === this) closeSetPasswordModal(); });
    const changeModal = document.getElementById('changePasswordModal');
    if (changeModal) changeModal.addEventListener('click', function (e) { if (e.target === this) closeChangePasswordModal(); });
    const removeModal = document.getElementById('removePasswordModal');
    if (removeModal) removeModal.addEventListener('click', function (e) { if (e.target === this) closeRemovePasswordModal(); });
}, 0);

// ============================================================
// Splash
// ============================================================
function showSplash(logo) {
    const splash = document.getElementById('splash-screen');
    const logoImg = document.getElementById('splash-logo');
    const logoFallback = document.getElementById('splash-logo-fallback');
    if (logo && logo.startsWith('data:image')) {
        logoImg.src = logo;
        logoImg.style.display = 'block';
        logoFallback.style.display = 'none';
    } else {
        logoImg.style.display = 'none';
        logoFallback.style.display = 'block';
    }
    setTimeout(() => {
        splash.classList.add('fade-out');
        if (hasPassword() && sessionStorage.getItem('unlocked') !== 'true') {
            document.getElementById('unlock-screen').style.display = 'flex';
            setTimeout(() => {
                const inp = document.getElementById('unlockInput');
                if (inp) inp.focus();
            }, 100);
        } else {
            document.getElementById('main-app').style.display = 'block';
        }
        setTimeout(() => { splash.style.display = 'none'; }, 600);
    }, 1800);
}

// ============================================================
// التنقل
// ============================================================
document.querySelectorAll('.dash-card').forEach(card => {
    card.addEventListener('click', function () {
        document.querySelectorAll('.dash-card').forEach(c => c.classList.remove('active'));
        this.classList.add('active');
        const view = this.dataset.view;
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById('view-' + view).classList.add('active');
        if (view === 'invoices') renderInvoices();
        if (view === 'customers') renderCustomers();
        if (view === 'materials') renderMaterials();
        if (view === 'expenses') renderExpenses();
        if (view === 'reports') renderReports();
        if (view === 'purchase-invoice') {
            renderPurchaseInvoices();
            generatePurchaseInvNumber();
            if (document.getElementById('purItemsBody').children.length === 0) addPurchaseItemRow();
        }
        if (view === 'settings') updatePasswordSection();
        updateHeaderTotal();
    });
});

// ============================================================
// اقتراحات الأصناف
// ============================================================
function updateSuggestionsDatalist(filterText) {
    const dl = document.getElementById('itemSuggestions');
    if (!dl) return;
    dl.innerHTML = '';
    if (!filterText.trim()) return;
    const term = filterText.trim().toLowerCase();
    const matches = itemsCatalog.filter(item => item.name.toLowerCase().startsWith(term));
    matches.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item.name;
        dl.appendChild(opt);
    });
}

function autoFillItemPrice(inputElement) {
    const row = inputElement.closest('tr');
    const name = inputElement.value.trim();
    if (!name) return;
    const found = itemsCatalog.find(item => item.name.toLowerCase() === name.toLowerCase());
    if (found) {
        const priceInput = row.querySelector('.item-price');
        const sellingPrice = found.sellingPrice !== undefined ? found.sellingPrice : (found.price || 0);
        priceInput.value = sellingPrice;
        calcInvoice();
    }
}

function handleItemNameInput(e) {
    updateSuggestionsDatalist(e.target.value);
    autoFillItemPrice(e.target);
}

// ============================================================
// صفوف الأصناف
// ============================================================
function addItemRow(item) {
    const tbody = document.getElementById('itemsBody');
    const row = document.createElement('tr');
    const isNew = !item;
    const name = item ? item.name : '';
    const cases = item ? (item.cases || 0) : 0;
    const pieces = item ? (item.pieces || 0) : 0;
    const qty = item ? (item.qty || 1) : 1;
    const price = item ? item.price : 0;
    const itemDiscount = item ? (item.itemDiscount || 0) : 0;
    const total = (qty * price) - itemDiscount;

    row.innerHTML = `
        <td><input type="text" class="item-name" value="${name}" placeholder="اسم الصنف" list="itemSuggestions"></td>
        <td><input type="number" class="item-cases" value="${isNew ? '' : cases}" placeholder="0" min="0" step="1"></td>
        <td><input type="number" class="item-pieces" value="${isNew ? '' : pieces}" placeholder="0" min="0" step="1"></td>
        <td><input type="number" class="item-qty" value="${isNew ? '' : qty}" placeholder="0" min="0" step="1"></td>
        <td><input type="number" class="item-price" value="${isNew ? '' : price}" placeholder="0" min="0" step="0.01"></td>
        <td class="item-total">${total.toFixed(2)}</td>
        <td><input type="number" class="item-discount" value="${isNew ? '' : itemDiscount}" placeholder="0" min="0" step="0.01"></td>
        <td><button class="remove-btn" onclick="removeItemRow(this)">✕</button></td>
    `;
    tbody.appendChild(row);
    attachItemListeners(row);
    calcInvoice();
}

function removeItemRow(btn) {
    const tr = btn.closest('tr');
    if (document.getElementById('itemsBody').children.length <= 1) {
        showToast('يجب أن يوجد صنف واحد على الأقل', 'error');
        return;
    }
    tr.remove();
    calcInvoice();
}

function attachItemListeners(row) {
    const casesInput = row.querySelector('.item-cases');
    const piecesInput = row.querySelector('.item-pieces');
    const qtyInput = row.querySelector('.item-qty');
    const priceInput = row.querySelector('.item-price');
    const discountInput = row.querySelector('.item-discount');
    const nameInput = row.querySelector('.item-name');

    nameInput.addEventListener('input', handleItemNameInput);

    let updatingFromCasePieces = false;
    let updatingFromQty = false;

    const updateQtyFromCasePieces = () => {
        if (updatingFromQty) return;
        updatingFromCasePieces = true;
        const c = parseFloat(casesInput.value) || 0;
        const p = parseFloat(piecesInput.value) || 0;
        qtyInput.value = c * p;
        updatingFromCasePieces = false;
        calcInvoice();
    };

    casesInput.addEventListener('input', updateQtyFromCasePieces);
    piecesInput.addEventListener('input', updateQtyFromCasePieces);

    qtyInput.addEventListener('input', () => {
        if (updatingFromCasePieces) return;
        updatingFromQty = true;
        casesInput.value = 0;
        piecesInput.value = 0;
        updatingFromQty = false;
        calcInvoice();
    });

    priceInput.addEventListener('input', calcInvoice);
    discountInput.addEventListener('input', calcInvoice);
}

// ============================================================
// حسابات الفاتورة
// ============================================================
function calcInvoice() {
    const rows = document.querySelectorAll('#itemsBody tr');
    let subtotal = 0;
    rows.forEach(row => {
        const qty = parseFloat(row.querySelector('.item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.item-price').value) || 0;
        const discount = parseFloat(row.querySelector('.item-discount').value) || 0;
        const total = Math.max(0, (qty * price) - discount);
        row.querySelector('.item-total').textContent = total.toFixed(2);
        subtotal += total;
    });
    document.getElementById('subtotalDisplay').textContent = subtotal.toFixed(2);

    const discountPercent = parseFloat(document.getElementById('discountInput').value) || 0;
    const discountValue = (subtotal * discountPercent) / 100;
    const netTotal = Math.max(0, subtotal - discountValue);
    document.getElementById('totalAfterDiscount').textContent = netTotal.toFixed(2);

    const paymentInput = document.getElementById('paymentInput');
    const remainingDisplay = document.getElementById('remainingDisplay');
    let payment = parseFloat(paymentInput.value) || 0;
    if (payment > netTotal) {
        payment = netTotal;
        paymentInput.value = netTotal.toFixed(2);
        showToast('لا يمكن أن يتجاوز المبلغ المدفوع الصافي النهائي', 'error');
    }
    const remaining = Math.max(0, netTotal - payment);
    remainingDisplay.textContent = remaining.toFixed(2);

    return { subtotal, discountPercent, discountValue, netTotal, payment, remaining };
}

function updatePaymentByStatus() {
    if (ignoreStatusChange) return;
    const status = document.getElementById('paymentStatus').value;
    const netTotal = parseFloat(document.getElementById('totalAfterDiscount').textContent) || 0;
    const paymentInput = document.getElementById('paymentInput');

    if (status === 'مدفوعة') {
        paymentInput.value = netTotal.toFixed(2);
        paymentInput.disabled = true;
    } else if (status === 'دين كامل') {
        paymentInput.value = '0';
        paymentInput.disabled = true;
    } else {
        paymentInput.disabled = false;
    }
    calcInvoice();
}

document.getElementById('paymentStatus').addEventListener('change', updatePaymentByStatus);
document.getElementById('paymentInput').addEventListener('input', function () {
    const netTotal = parseFloat(document.getElementById('totalAfterDiscount').textContent) || 0;
    if (parseFloat(this.value) > netTotal) {
        this.value = netTotal.toFixed(2);
        showToast('المبلغ المدفوع لا يمكن أن يتجاوز الصافي النهائي', 'error');
    }
    calcInvoice();
});

// ============================================================
// حفظ الفاتورة
// ============================================================
function saveInvoice() {
    const customer = document.getElementById('invCustomer').value.trim();
    const address = document.getElementById('invAddress').value.trim();
    const date = document.getElementById('invDate').value;
    if (!customer) { showToast('الرجاء إدخال اسم العميل', 'error'); return; }
    if (!date) { showToast('الرجاء اختيار التاريخ', 'error'); return; }

    const rows = document.querySelectorAll('#itemsBody tr');
    if (rows.length === 0) { showToast('الرجاء إضافة صنف واحد على الأقل', 'error'); return; }

    const items = [];
    let valid = true;
    rows.forEach(row => {
        const name = row.querySelector('.item-name').value.trim();
        const cases = parseFloat(row.querySelector('.item-cases').value) || 0;
        const pieces = parseFloat(row.querySelector('.item-pieces').value) || 0;
        const qty = parseFloat(row.querySelector('.item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.item-price').value) || 0;
        const itemDiscount = parseFloat(row.querySelector('.item-discount').value) || 0;
        const total = Math.max(0, (qty * price) - itemDiscount);
        if (!name) { valid = false; return; }
        const mat = itemsCatalog.find(m => m.name.toLowerCase() === name.toLowerCase());
        const costPrice = mat ? (mat.purchasePrice || 0) : 0;
        items.push({ name, cases, pieces, qty, price, itemDiscount, total, costPrice });
    });
    if (!valid || items.length === 0) { showToast('الرجاء إدخال اسم لكل صنف', 'error'); return; }

    const { subtotal, discountPercent, discountValue, netTotal, payment, remaining } = calcInvoice();
    const paymentStatus = document.getElementById('paymentStatus').value;

    const seenItems = new Set();
    items.forEach(item => {
        if (!item.name) return;
        const key = item.name.toLowerCase();
        if (seenItems.has(key)) return;
        seenItems.add(key);
        const exists = itemsCatalog.some(cat => cat.name.toLowerCase() === key);
        if (!exists) {
            itemsCatalog.push({ name: item.name, price: item.price, sellingPrice: item.price, purchasePrice: 0, stock: 0 });
        }
    });

    if (currentEditingInvoiceId) {
        const oldInv = invoices.find(inv => inv.id === currentEditingInvoiceId);
        if (oldInv && oldInv.items) {
            oldInv.items.forEach(oldItem => {
                const mIdx = itemsCatalog.findIndex(m => m.name.toLowerCase() === oldItem.name.toLowerCase());
                if (mIdx >= 0) {
                    itemsCatalog[mIdx].stock = (itemsCatalog[mIdx].stock || 0) + (oldItem.qty || 0);
                }
            });
        }
    }

    let stockWarning = false;
    items.forEach(item => {
        if (!item.name) return;
        const mIdx = itemsCatalog.findIndex(m => m.name.toLowerCase() === item.name.toLowerCase());
        if (mIdx >= 0) {
            itemsCatalog[mIdx].stock = (itemsCatalog[mIdx].stock || 0) - (item.qty || 0);
            if (itemsCatalog[mIdx].stock < 0) stockWarning = true;
        }
    });

    if (!customers.some(c => c.name.toLowerCase() === customer.toLowerCase())) {
        customers.push({
            id: Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 4),
            name: customer, phone: '', address: address,
            createdAt: new Date().toISOString()
        });
        updateCustomerList();
    } else {
        const existingCust = customers.find(c => c.name.toLowerCase() === customer.toLowerCase());
        if (existingCust && address) existingCust.address = address;
    }

    if (currentEditingInvoiceId) {
        const index = invoices.findIndex(inv => inv.id === currentEditingInvoiceId);
        if (index === -1) { showToast('الفاتورة غير موجودة', 'error'); return; }
        invoices[index] = {
            ...invoices[index],
            customer, address, date, items,
            subtotal, discountPercent, discountValue, netTotal,
            payment, remaining, paymentStatus
        };
        showToast('✅ تم تعديل الفاتورة ' + invoices[index].number);
    } else {
        invoiceCounter++;
        const invNumber = 'INV-' + String(invoiceCounter).padStart(4, '0');
        const invoice = {
            id: Date.now() + '_' + Math.random().toString(36).substr(2, 4),
            number: invNumber,
            customer, address, date, items,
            subtotal, discountPercent, discountValue, netTotal,
            payment, remaining, paymentStatus,
            createdAt: new Date().toISOString()
        };
        invoices.unshift(invoice);
        showToast('✅ تم حفظ الفاتورة ' + invNumber);
    }

    saveAll();
    renderInvoices();
    renderMaterials();
    updateHeaderTotal();
    clearInvoiceForm();

    if (stockWarning) {
        setTimeout(() => showToast('⚠️ بعض المواد أصبح مخزونها سالباً - تحقق من فواتير الشراء', 'error'), 500);
    }
}

function clearInvoiceForm() {
    document.getElementById('invCustomer').value = '';
    document.getElementById('invAddress').value = '';
    document.getElementById('invDate').value = new Date().toISOString().split('T')[0];
    const tbody = document.getElementById('itemsBody');
    tbody.innerHTML = '';
    addItemRow();
    document.getElementById('discountInput').value = 0;
    document.getElementById('paymentStatus').value = 'دين كامل';
    ignoreStatusChange = true;
    document.getElementById('paymentInput').value = 0;
    document.getElementById('paymentInput').disabled = true;
    ignoreStatusChange = false;
    currentEditingInvoiceId = null;
    calcInvoice();
    generateInvNumber();
}

function generateInvNumber() {
    if (!currentEditingInvoiceId) {
        document.getElementById('invNumber').value = 'INV-' + String(invoiceCounter + 1).padStart(4, '0');
    }
}

// ============================================================
// عرض الفواتير
// ============================================================
function renderInvoices() {
    const container = document.getElementById('invoicesContainer');
    const search = document.getElementById('invoiceSearch').value.trim().toLowerCase();
    let filtered = invoices;
    if (search) {
        filtered = invoices.filter(inv =>
            inv.number.toLowerCase().includes(search) || inv.customer.toLowerCase().includes(search)
        );
    }
    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p>لا توجد فواتير${search ? ' مطابقة للبحث' : ''}</p></div>`;
        return;
    }

    let html = `<table class="data-table"><thead><tr>
        <th>رقم الفاتورة</th><th>العميل</th><th>التاريخ</th><th>المجموع</th><th>الحسم</th><th>الصافي</th><th>المدفوع</th><th>المتبقي</th><th>حالة الدفع</th><th>الإجراءات</th>
    </tr></thead><tbody>`;

    filtered.forEach(inv => {
        const netTotal = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
        const payment = inv.payment || 0;
        const remaining = inv.remaining !== undefined ? inv.remaining : (netTotal - payment);
        const status = inv.paymentStatus || getStatusFromAmounts(netTotal, payment);

        let badgeHtml = '';
        if (status === 'مدفوعة') badgeHtml = '<span class="badge badge-paid">مدفوعة</span>';
        else if (status === 'دين جزئي') badgeHtml = '<span class="badge badge-partial">دين جزئي</span>';
        else badgeHtml = '<span class="badge badge-unpaid">دين كامل</span>';

        html += `<tr>
            <td><strong>${inv.number}</strong></td>
            <td>${escHtml(inv.customer)}</td>
            <td>${formatDateDisplay(inv.date)}</td>
            <td>${inv.subtotal.toFixed(2)} $</td>
            <td>${(inv.discountPercent || 0).toFixed(2)}%</td>
            <td>${netTotal.toFixed(2)} $</td>
            <td>${payment.toFixed(2)} $</td>
            <td><strong>${remaining.toFixed(2)} $</strong></td>
            <td>${badgeHtml}</td>
            <td class="actions">
                <button class="btn btn-primary btn-xs" onclick="printInvoice('${inv.id}')">🖨️ طباعة</button>
                <button class="btn btn-warning btn-xs" onclick="editInvoice('${inv.id}')">✏️ تعديل</button>
                <button class="btn btn-danger btn-xs" onclick="deleteInvoice('${inv.id}')">🗑️ حذف</button>
            </td>
        </tr>`;
    });
    html += '</tbody></table>';
    container.innerHTML = html;
}

function getStatusFromAmounts(netTotal, payment) {
    if (payment >= netTotal && netTotal > 0) return 'مدفوعة';
    if (payment <= 0) return 'دين كامل';
    return 'دين جزئي';
}

function deleteInvoice(id) {
    if (!confirm('هل أنت متأكد من حذف هذه الفاتورة؟')) return;
    const inv = invoices.find(i => i.id === id);
    if (inv && inv.items) {
        inv.items.forEach(item => {
            const mIdx = itemsCatalog.findIndex(m => m.name.toLowerCase() === (item.name || '').toLowerCase());
            if (mIdx >= 0) {
                itemsCatalog[mIdx].stock = (itemsCatalog[mIdx].stock || 0) + (item.qty || 0);
            }
        });
    }
    invoices = invoices.filter(inv => inv.id !== id);
    saveAll();
    renderInvoices();
    renderMaterials();
    updateHeaderTotal();
    showToast('تم حذف الفاتورة وإرجاع الكميات للمخزون');
}

function editInvoice(id) {
    const inv = invoices.find(i => i.id === id);
    if (!inv) { showToast('الفاتورة غير موجودة', 'error'); return; }
    document.querySelectorAll('.dash-card').forEach(c => c.classList.remove('active'));
    document.querySelector('[data-view="new-invoice"]').classList.add('active');
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById('view-new-invoice').classList.add('active');

    document.getElementById('invCustomer').value = inv.customer;
    document.getElementById('invAddress').value = inv.address || '';
    document.getElementById('invDate').value = inv.date;
    document.getElementById('invNumber').value = inv.number;

    const tbody = document.getElementById('itemsBody');
    tbody.innerHTML = '';
    inv.items.forEach(item => addItemRow(item));
    document.getElementById('discountInput').value = inv.discountPercent || 0;

    ignoreStatusChange = true;
    const statusSelect = document.getElementById('paymentStatus');
    statusSelect.value = inv.paymentStatus || 'دين كامل';
    const paymentInput = document.getElementById('paymentInput');
    paymentInput.value = (inv.payment || 0).toFixed(2);
    if (statusSelect.value === 'مدفوعة' || statusSelect.value === 'دين كامل') {
        paymentInput.disabled = true;
    } else {
        paymentInput.disabled = false;
    }
    ignoreStatusChange = false;

    currentEditingInvoiceId = inv.id;
    calcInvoice();
    showToast('📝 جاري تعديل الفاتورة ' + inv.number);
}

// ============================================================
// 🎨 ثوابت الشعار والهاتف
// ============================================================
const SVG_BUILDING = `<span style="font-size:3rem;">🏢</span>`;
const SVG_PHONE = `📞`;

// ============================================================
// طباعة الفاتورة
// ============================================================
function printInvoice(id) {
    console.log('🖨️ printInvoice called — v4.2');

    const inv = invoices.find(i => i.id === id);
    if (!inv) { showToast('الفاتورة غير موجودة', 'error'); return; }

    const netTotal = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
    const payment = inv.payment || 0;
    const remaining = inv.remaining !== undefined ? inv.remaining : (netTotal - payment);
    const status = inv.paymentStatus || getStatusFromAmounts(netTotal, payment);

    const statusText = status === 'مدفوعة' ? 'مدفوعة' : (status === 'دين جزئي' ? 'دين جزئي' : 'دين كامل');
    let statusBg, statusColor;
    if (status === 'مدفوعة') { statusBg = '#c3e6cb'; statusColor = '#0f5132'; }
    else if (status === 'دين جزئي') { statusBg = '#ffe69c'; statusColor = '#664d03'; }
    else { statusBg = '#f5c2c7'; statusColor = '#842029'; }

    const logoSrc = (logoBase64 && logoBase64.startsWith('data:image')) ? logoBase64 : '';
    const logoImg = logoSrc
        ? `<img src="${logoSrc}" class="header-logo" alt="شعار" style="max-height:130px; max-width:200px;">`
        : SVG_BUILDING;

    const hasItemDiscount = inv.items.some(item => (item.itemDiscount || 0) > 0);

    const tdStyle = 'padding:10px 12px;border:1.5px solid #000;text-align:center;color:#000;font-weight:900;font-size:0.95rem;background:#fff;-webkit-text-stroke:0.15px #000;';
    const tdStyleBold = 'padding:10px 12px;border:1.5px solid #000;text-align:center;color:#000;font-weight:900;font-size:0.95rem;background:#e0e7f0;-webkit-text-stroke:0.15px #000;';
    const thStyle = 'padding:12px;border:1.5px solid #000;text-align:center;background:#5a7ba6;color:#fff;font-weight:900;font-size:0.9rem;letter-spacing:0;';

    let itemsRows = '';
    inv.items.forEach(item => {
        const notes = (item.cases > 0 && item.pieces > 0) ? `${item.cases} × ${item.pieces}` : '';
        if (hasItemDiscount) {
            itemsRows += `<tr>
                <td style="${tdStyle}">${escHtml(item.name)}</td>
                <td style="${tdStyle}">${item.qty}</td>
                <td style="${tdStyle}">${item.price.toFixed(2)} $</td>
                <td style="${tdStyle}">${(item.qty * item.price).toFixed(2)} $</td>
                <td style="${tdStyle}">${(item.itemDiscount || 0).toFixed(2)} $</td>
                <td style="${tdStyleBold}">${item.total.toFixed(2)} $</td>
                <td style="${tdStyle}">${notes}</td>
            </tr>`;
        } else {
            itemsRows += `<tr>
                <td style="${tdStyle}">${escHtml(item.name)}</td>
                <td style="${tdStyle}">${item.qty}</td>
                <td style="${tdStyle}">${item.price.toFixed(2)} $</td>
                <td style="${tdStyleBold}">${item.total.toFixed(2)} $</td>
                <td style="${tdStyle}">${notes}</td>
            </tr>`;
        }
    });

    let tableHead = '';
    if (hasItemDiscount) {
        tableHead = `<tr>
            <th style="${thStyle}">الصنف</th><th style="${thStyle}">الكمية</th><th style="${thStyle}">السعر</th>
            <th style="${thStyle}">الإجمالي</th><th style="${thStyle}">الخصم</th><th style="${thStyle}">الصافي</th><th style="${thStyle}">ملاحظات</th>
        </tr>`;
    } else {
        tableHead = `<tr>
            <th style="${thStyle}">الصنف</th><th style="${thStyle}">الكمية</th><th style="${thStyle}">السعر</th>
            <th style="${thStyle}">الإجمالي</th><th style="${thStyle}">ملاحظات</th>
        </tr>`;
    }

    let discountLines = '';
    if (inv.discountPercent > 0) {
        discountLines += `
            <div style="display:flex;gap:30px;font-size:1.05rem;color:#000;font-weight:900;margin-bottom:6px;-webkit-text-stroke:0.15px #000;"><span>نسبة الحسم:</span><span>${inv.discountPercent.toFixed(2)}%</span></div>
            <div style="display:flex;gap:30px;font-size:1.05rem;color:#000;font-weight:900;margin-bottom:6px;-webkit-text-stroke:0.15px #000;"><span>قيمة الحسم:</span><span>${inv.discountValue.toFixed(2)} $</span></div>`;
    }

    const address = inv.address || (customers.find(c => c.name.toLowerCase() === inv.customer.toLowerCase()) || {}).address || 'غير محدد';

    const html = `
        <div class="invoice-template" style="direction:rtl;font-family:'Tajawal','Segoe UI',Tahoma,sans-serif;background:#fff;color:#000;font-size:1.05rem;padding:6px;">

            <div class="invoice-header" style="display:flex;flex-direction:row;justify-content:space-between;align-items:stretch;gap:15px;flex-wrap:nowrap;width:100%;box-sizing:border-box;border-bottom:3px solid #0D47A1;padding-bottom:15px;margin-bottom:15px;position:relative;z-index:1;">
                <div class="header-right" style="display:flex;flex-direction:column;justify-content:space-between;flex:1;text-align:right;">
                    <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-start;">
                        <h2 style="color:#5a0000;font-size:2.2rem;font-weight:900;margin:0 0 6px 0;-webkit-text-stroke:0.3px #5a0000;">سعيد ستندر</h2>
                        <p style="font-size:1.15rem;color:#000;margin:3px 0;line-height:1.8;font-weight:900;-webkit-text-stroke:0.15px #000;">للصناعة والتجارة</p>
                        <p style="font-size:1.15rem;color:#000;margin:3px 0;line-height:1.8;font-weight:900;-webkit-text-stroke:0.15px #000;">قساطل - اكسسوارات صحية</p>
                    </div>
                    <p class="invoice-number-header" style="font-size:1.1rem;font-weight:900;color:#000;margin-top:auto;margin-bottom:0;-webkit-text-stroke:0.15px #000;">رقم الفاتورة: ${inv.number}</p>
                </div>
                <div class="header-center" style="flex:0 0 auto;display:flex;align-items:center;justify-content:center;">
                    ${logoImg}
                </div>
                <div class="header-left" style="display:flex;flex-direction:column;justify-content:space-between;flex:1;text-align:left;">
                    <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-start;">
                        <div style="color:#5a0000;font-size:2.2rem;font-weight:900;margin:0 0 6px 0;line-height:1.3;visibility:hidden;">سعيد ستندر</div>
                        <p style="font-size:1.15rem;color:#000;margin:3px 0;line-height:1.8;font-weight:900;-webkit-text-stroke:0.15px #000;">اعزاز - غربي دوار الساعة</p>
                        <p style="font-size:1.15rem;color:#000;margin:3px 0;line-height:1.8;font-weight:900;-webkit-text-stroke:0.15px #000;">جانب كازية يا شام</p>
                        <p style="font-size:1.15rem;color:#000;margin:3px 0;line-height:1.8;font-weight:900;-webkit-text-stroke:0.15px #000;" dir="ltr">${SVG_PHONE}0940888950</p>
                    </div>
                    <p class="invoice-date-header" style="font-size:1.1rem;font-weight:900;color:#000;margin-top:auto;margin-bottom:0;direction:ltr;text-align:left;unicode-bidi:embed;display:inline-block;-webkit-text-stroke:0.15px #000;">${formatDateDisplay(inv.date)}</p>
                </div>
            </div>

            <div class="customer-details" style="margin:15px 0 20px;padding:14px 18px;background:#eef2f7;color:#000;border-radius:8px;font-size:1.05rem;line-height:1.9;position:relative;z-index:1;border:1.5px solid #000;">
                <p style="margin:6px 0;color:#000;font-size:1.05rem;font-weight:900;-webkit-text-stroke:0.15px #000;"><strong style="color:#5a0000;font-weight:900;">الزبون المحترم:</strong> ${escHtml(inv.customer)}</p>
                <p style="margin:6px 0;color:#000;font-size:1.05rem;font-weight:900;-webkit-text-stroke:0.15px #000;"><strong style="color:#5a0000;font-weight:900;">المقيم في:</strong> ${escHtml(address)}</p>
            </div>

            <table class="invoice-items-table" style="width:100%;border-collapse:collapse;margin:20px 0;font-size:0.95rem;position:relative;z-index:1;border:1.5px solid #000;">
                <thead>${tableHead}</thead>
                <tbody>${itemsRows}</tbody>
            </table>

            <div class="invoice-totals" style="margin-top:20px;border-top:3px solid #000;padding-top:15px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;position:relative;z-index:1;">
                <div style="display:flex;gap:30px;font-size:1.05rem;color:#000;font-weight:900;-webkit-text-stroke:0.15px #000;"><span>إجمالي الفاتورة:</span><span>${inv.subtotal.toFixed(2)} $</span></div>
                ${discountLines}
                <div style="display:flex;gap:30px;font-size:1.05rem;color:#000;font-weight:900;-webkit-text-stroke:0.15px #000;"><span>الصافي النهائي:</span><span>${netTotal.toFixed(2)} $</span></div>
                <div style="display:flex;gap:30px;font-size:1.05rem;color:#000;font-weight:900;-webkit-text-stroke:0.15px #000;"><span>المدفوع:</span><span>${payment.toFixed(2)} $</span></div>
                <div style="display:flex;gap:30px;font-size:1.45rem;font-weight:900;color:#5a0000;border-top:2px solid #000;padding-top:10px;margin-top:8px;width:100%;justify-content:flex-end;-webkit-text-stroke:0.25px #5a0000;"><span>المتبقي:</span><span>${remaining.toFixed(2)} $</span></div>
                <div style="display:flex;gap:30px;font-size:1.05rem;color:#000;align-items:center;justify-content:flex-end;"><span style="font-weight:900;-webkit-text-stroke:0.15px #000;">حالة الدفع:</span><span style="display:inline-block;padding:6px 22px;border-radius:20px;font-weight:900;font-size:1rem;letter-spacing:0;text-transform:none;background:${statusBg};color:${statusColor};border:2px solid ${statusColor};">${statusText}</span></div>
            </div>

            <div class="invoice-footer" style="margin-top:30px;text-align:center;color:#000;font-size:0.95rem;border-top:2px solid #000;padding-top:15px;position:relative;z-index:1;font-weight:900;">
                <p style="margin:0;-webkit-text-stroke:0.15px #000;">شكراً لتعاملكم معنا</p>
            </div>
        </div>
        <div class="invoice-actions">
            <button class="btn btn-primary" onclick="window.print()">🖨️ طباعة</button>
            <button class="btn btn-success" onclick="savePDF('${inv.number}')">💾 حفظ PDF</button>
            <button class="btn btn-warning" onclick="sharePDF('${inv.number}')">📤 مشاركة</button>
            <button class="btn btn-outline" onclick="closePrint()">✕ إغلاق</button>
        </div>`;

    document.getElementById('printInvoiceContent').innerHTML = html;
    document.getElementById('printArea').classList.add('show');
}

function closePrint() {
    document.getElementById('printArea').classList.remove('show');
}
document.getElementById('printArea').addEventListener('click', function (e) {
    if (e.target === this) closePrint();
});

// ============================================================
// 🔑 توليد PDF — v4.2 (إزالة الشفافية)
// ============================================================
async function convertImagesToBase64(container) {
    const images = container.querySelectorAll('img');
    for (const img of images) {
        if (img.src.startsWith('data:')) continue;
        try {
            const blob = await fetch(img.src).then(r => r.blob());
            const dataURL = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
            img.src = dataURL;
        } catch (e) {
            console.warn(`⚠️ تعذّر تحويل الصورة: ${img.src}`);
            img.style.display = 'none';
        }
    }
}

async function generatePDFBlob(invoiceNumber) {
    console.log('📄 generatePDFBlob — v4.2 (وضوح كامل)');

    const element = document.getElementById('printInvoiceContent');
    const clone = element.cloneNode(true);

    // 🔑 إزالة الأنيميشن والشفافية (سبب المشكلة الأساسي)
    clone.style.animation = 'none';
    clone.style.transition = 'none';
    clone.style.opacity = '1';
    clone.style.transform = 'none';
    clone.style.filter = 'none';
    clone.style.backdropFilter = 'none';
    clone.style.webkitBackdropFilter = 'none';
    clone.style.boxShadow = 'none';

    clone.style.width = '210mm';
    clone.style.minHeight = '297mm';
    clone.style.maxHeight = 'none';
    clone.style.overflow = 'visible';
    clone.style.height = 'auto';
    clone.style.margin = '0';
    clone.style.padding = '15mm 12mm';
    clone.style.boxSizing = 'border-box';
    clone.style.backgroundColor = '#ffffff';
    clone.style.color = '#000000';
    clone.style.webkitPrintColorAdjust = 'exact';
    clone.style.printColorAdjust = 'exact';

    clone.querySelectorAll('*').forEach(el => {
        if (el.style) {
            el.style.animation = 'none';
            el.style.transition = 'none';
            el.style.opacity = '1';
            el.style.transform = 'none';
            el.style.filter = 'none';
            el.style.backdropFilter = 'none';
            el.style.webkitBackdropFilter = 'none';
            el.style.webkitPrintColorAdjust = 'exact';
            el.style.printColorAdjust = 'exact';
        }
    });

    const btns = clone.querySelectorAll('.invoice-actions button, .invoice-actions');
    btns.forEach(b => b.style.display = 'none');

    clone.style.position = 'absolute';
    clone.style.top = '-9999px';
    clone.style.left = '0';
    document.body.appendChild(clone);

    await convertImagesToBase64(clone);
    await new Promise(r => setTimeout(r, 500));

    const canvas = await html2canvas(clone, {
        scale: 4,
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: '#ffffff',
        width: 210 * 3.779527559,
        height: 297 * 3.779527559 * 1.5,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
    });

    document.body.removeChild(clone);

    const croppedCanvas = cropCanvas(canvas);
    const imgData = croppedCanvas.toDataURL('image/jpeg', 1.0);
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4', { compress: true });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = pdfWidth;
    const imgHeight = (croppedCanvas.height * imgWidth) / croppedCanvas.width;
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, Math.min(imgHeight, pdfHeight));
    heightLeft -= pdfHeight;

    while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
    }
    return pdf.output('blob');
}

function cropCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;
    let lastContentRow = 0;
    for (let y = canvas.height - 1; y >= 0; y--) {
        let rowHasContent = false;
        for (let x = 0; x < canvas.width; x++) {
            const idx = (y * canvas.width + x) * 4;
            const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2];
            if (r < 240 || g < 240 || b < 240) { rowHasContent = true; break; }
        }
        if (rowHasContent) { lastContentRow = y + 1; break; }
    }
    const minHeight = canvas.height * 0.5;
    const newHeight = Math.max(lastContentRow, minHeight);
    const newCanvas = document.createElement('canvas');
    newCanvas.width = canvas.width;
    newCanvas.height = newHeight;
    const newCtx = newCanvas.getContext('2d');
    newCtx.drawImage(canvas, 0, 0, canvas.width, newHeight, 0, 0, canvas.width, newHeight);
    return newCanvas;
}

async function savePDF(invoiceNumber) {
    try {
        showToast('⏳ جاري إنشاء ملف PDF...', 'success');
        const blob = await generatePDFBlob(invoiceNumber);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = invoiceNumber + '.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('✅ تم حفظ ملف PDF باسم ' + invoiceNumber + '.pdf');
    } catch (err) {
        showToast('❌ فشل إنشاء ملف PDF', 'error');
        console.error(err);
    }
}

async function sharePDF(invoiceNumber) {
    try {
        showToast('⏳ جاري تجهيز الملف للمشاركة...', 'success');
        const blob = await generatePDFBlob(invoiceNumber);
        const file = new File([blob], invoiceNumber + '.pdf', { type: 'application/pdf' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: `فاتورة ${invoiceNumber}`, text: `فاتورة ${invoiceNumber}` });
            showToast('✅ تم إرسال الفاتورة بنجاح');
        } else if (navigator.share) {
            await navigator.share({ title: `فاتورة ${invoiceNumber}`, text: `فاتورة ${invoiceNumber}` });
            showToast('✅ تمت المشاركة');
        } else {
            savePDF(invoiceNumber);
            alert('لا يدعم متصفحك المشاركة المباشرة. تم حفظ الملف.');
        }
    } catch (err) {
        if (err.name === 'AbortError') return;
        showToast('❌ فشلت المشاركة، جاري تحميل الملف', 'error');
        savePDF(invoiceNumber);
        console.error(err);
    }
}

// ============================================================
// إدارة العملاء والديون
// ============================================================
function getCustomerStats(customerName) {
    let totalInvoiced = 0, totalPaid = 0;
    const targetName = customerName.toLowerCase();
    invoices.forEach(inv => {
        if (inv.customer && inv.customer.toLowerCase() === targetName) {
            const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
            totalInvoiced += net;
            totalPaid += inv.payment || 0;
        }
    });
    const remaining = totalInvoiced - totalPaid;
    let status;
    if (remaining <= 0) status = 'مسدد';
    else if (totalPaid <= 0) status = 'دين كامل';
    else status = 'دين جزئي';
    return { totalInvoiced, totalPaid, remaining, status };
}

function allocatePayment(customerName, amount) {
    const targetName = customerName.toLowerCase();
    const unpaidInvoices = invoices
        .filter(inv => inv.customer && inv.customer.toLowerCase() === targetName)
        .filter(inv => {
            const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
            return (net - (inv.payment || 0)) > 0;
        })
        .sort((a, b) => new Date(a.date) - new Date(b.date));
    let remainingAmount = amount;
    const allocations = [];
    for (const inv of unpaidInvoices) {
        if (remainingAmount <= 0) break;
        const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
        const currentPaid = inv.payment || 0;
        const currentRemaining = net - currentPaid;
        const allocate = Math.min(remainingAmount, currentRemaining);
        if (allocate > 0) {
            inv.payment = currentPaid + allocate;
            inv.remaining = net - inv.payment;
            if (inv.remaining <= 0) inv.paymentStatus = 'مدفوعة';
            else if (inv.payment > 0) inv.paymentStatus = 'دين جزئي';
            else inv.paymentStatus = 'دين كامل';
            allocations.push({ invoiceId: inv.id, invoiceNumber: inv.number, amount: allocate });
            remainingAmount -= allocate;
        }
    }
    return allocations;
}

function addCustomerPayment(customerName, amount, notes) {
    if (amount <= 0) { showToast('المبلغ يجب أن يكون أكبر من صفر', 'error'); return; }
    const stats = getCustomerStats(customerName);
    if (amount > stats.remaining) {
        showToast('المبلغ أكبر من الدين المتبقي (' + stats.remaining.toFixed(2) + ' $)', 'error');
        return;
    }
    const allocations = allocatePayment(customerName, amount);
    if (allocations.length === 0) { showToast('لا توجد فواتير غير مسددة لهذا العميل', 'error'); return; }

    const paymentRecord = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
        customerName, amount, notes: notes || '',
        datetime: new Date().toISOString(),
        allocations
    };
    paymentsLog.unshift(paymentRecord);
    saveAll();
    renderCustomers();
    updateHeaderTotal();
    showToast(`✅ تم إضافة دفعة بقيمة ${amount.toFixed(2)} $ بنجاح`);
    if (document.getElementById('customerDebtModal').classList.contains('show')) {
        openCustomerDebt(customerName);
    }
}

// ============================================================
// فلترة العملاء
// ============================================================
function setCustomerFilter(filter) {
    currentCustomerFilter = filter;
    document.querySelectorAll('.customer-filter-tab').forEach(tab => {
        tab.classList.remove('active', 'btn-primary');
        tab.classList.add('btn-outline');
    });
    const activeTab = document.querySelector(`.customer-filter-tab[data-filter="${filter}"]`);
    if (activeTab) {
        activeTab.classList.add('active', 'btn-primary');
        activeTab.classList.remove('btn-outline');
    }
    renderCustomers();
}

function renderCustomers() {
    const container = document.getElementById('customersContainer');
    const searchInput = document.getElementById('customerSearch');
    const search = searchInput.value.trim().toLowerCase();

    let totalDebts = 0, totalCollected = 0, indebtedCount = 0, paidCount = 0, partialCount = 0;
    const statsList = [];
    customers.forEach(c => {
        const stats = getCustomerStats(c.name);
        statsList.push({ ...c, ...stats });
        totalDebts += stats.remaining;
        totalCollected += stats.totalPaid;
        if (stats.remaining > 0) {
            if (stats.status === 'دين كامل') indebtedCount++;
            else partialCount++;
        } else {
            paidCount++;
        }
    });

    const debtorsCountEl = document.getElementById('debtorsCount');
    const paidCountEl = document.getElementById('paidCount');
    if (debtorsCountEl) debtorsCountEl.textContent = indebtedCount + partialCount;
    if (paidCountEl) paidCountEl.textContent = paidCount;

    const statsContainer = document.getElementById('customerStatsContainer');
    statsContainer.innerHTML = `
        <div class="stat-card"><div class="stat-value">${totalDebts.toFixed(2)} $</div><div class="stat-label">إجمالي الديون</div></div>
        <div class="stat-card"><div class="stat-value">${indebtedCount + partialCount}</div><div class="stat-label">عملاء مدينين</div></div>
        <div class="stat-card"><div class="stat-value">${paidCount}</div><div class="stat-label">عملاء مسددين</div></div>
        <div class="stat-card"><div class="stat-value">${totalCollected.toFixed(2)} $</div><div class="stat-label">إجمالي المحصلات</div></div>
    `;

    let tabFiltered = statsList.filter(c => {
        if (currentCustomerFilter === 'debtors') return c.remaining > 0;
        return c.remaining <= 0;
    });

    let filtered = tabFiltered;
    if (search) {
        filtered = tabFiltered.filter(c =>
            c.name.toLowerCase().includes(search) || (c.phone && c.phone.includes(search))
        );
    }

    const sorted = filtered.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
    });

    if (sorted.length === 0) {
        const emptyMsg = currentCustomerFilter === 'debtors' ? 'لا يوجد عملاء عليهم دين' : 'لا يوجد عملاء مسددين';
        const emptyIcon = currentCustomerFilter === 'debtors' ? '💚' : '✅';
        container.innerHTML = `<div class="empty-state"><div class="empty-icon">${emptyIcon}</div><p>${emptyMsg}${search ? ' مطابقين للبحث' : ''}</p></div>`;
        return;
    }

    let html = `<table class="data-table"><thead><tr>
        <th>الاسم</th><th>الهاتف</th><th>إجمالي المشتريات</th><th>إجمالي المدفوع</th><th>المبلغ المتبقي</th><th>الحالة</th><th>الإجراءات</th>
    </tr></thead><tbody>`;

    sorted.forEach(c => {
        const statusBadge = c.status === 'مسدد'
            ? '<span class="badge badge-paid">مسدد</span>'
            : c.status === 'دين جزئي'
                ? '<span class="badge badge-partial">دين جزئي</span>'
                : '<span class="badge badge-unpaid">عليه ديون</span>';

        html += `<tr>
            <td><strong>${escHtml(c.name)}</strong></td>
            <td>${escHtml(c.phone || '-')}</td>
            <td>${c.totalInvoiced.toFixed(2)} $</td>
            <td>${c.totalPaid.toFixed(2)} $</td>
            <td><strong>${c.remaining.toFixed(2)} $</strong></td>
            <td>${statusBadge}</td>
            <td class="actions">
                <button class="btn btn-primary btn-xs" onclick="openCustomerDebtById('${c.id}')">📋 تفاصيل</button>
                <button class="btn btn-warning btn-xs" onclick="editCustomer('${c.id}')">✏️ تعديل</button>
                <button class="btn btn-danger btn-xs" onclick="deleteCustomer('${c.id}')">🗑️ حذف</button>
            </td>
        </tr>`;
    });
    html += '</tbody></table>';
    container.innerHTML = html;
}

document.querySelectorAll('.customer-filter-tab').forEach(tab => {
    tab.addEventListener('click', function () {
        setCustomerFilter(this.dataset.filter);
    });
});

function openCustomerDebtById(customerId) {
    const c = customers.find(x => x.id === customerId);
    if (!c) { showToast('العميل غير موجود', 'error'); return; }
    openCustomerDebt(c.name);
}

function openCustomerDebt(customerName) {
    const modal = document.getElementById('customerDebtModal');
    const content = document.getElementById('customerDebtContent');
    const stats = getCustomerStats(customerName);
    const customerInvoices = invoices.filter(inv => inv.customer && inv.customer.toLowerCase() === customerName.toLowerCase());
    const customerPayments = paymentsLog.filter(p => p.customerName && p.customerName.toLowerCase() === customerName.toLowerCase());

    let invRows = '';
    if (customerInvoices.length > 0) {
        customerInvoices.forEach(inv => {
            const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
            const paid = inv.payment || 0;
            const remaining = inv.remaining !== undefined ? inv.remaining : (net - paid);
            const status = remaining <= 0 ? 'مدفوعة' : (paid > 0 ? 'دين جزئي' : 'دين كامل');
            invRows += `<tr>
                <td>${inv.number}</td><td>${formatDateDisplay(inv.date)}</td><td>${net.toFixed(2)} $</td>
                <td>${paid.toFixed(2)} $</td><td><strong>${remaining.toFixed(2)} $</strong></td>
                <td>${status === 'مدفوعة' ? '<span class="badge badge-paid">مدفوعة</span>' : status === 'دين جزئي' ? '<span class="badge badge-partial">دين جزئي</span>' : '<span class="badge badge-unpaid">دين كامل</span>'}</td>
            </tr>`;
        });
    } else {
        invRows = `<tr><td colspan="6" class="empty-state">لا توجد فواتير لهذا العميل</td></tr>`;
    }

    // ✅ سجل الدفعات — معدّل: أضفنا عمود الإجراءات وأزرار تعديل/حذف
    let payRows = '';
    if (customerPayments.length > 0) {
        customerPayments.forEach(p => {
            const allocStr = p.allocations ? p.allocations.map(a => `${a.invoiceNumber}: ${a.amount.toFixed(2)} $`).join(' | ') : '—';
            const dt = new Date(p.datetime);
            const dateStr = dt.toLocaleDateString('en-GB');
            const timeStr = dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
            payRows += `<tr>
                <td style="direction:ltr; unicode-bidi:embed;">${dateStr} ${timeStr}</td>
                <td>${p.amount.toFixed(2)} $</td>
                <td>${allocStr}</td>
                <td>${escHtml(p.notes || '—')}</td>
                <td style="white-space:nowrap;">
                    <button class="btn btn-warning btn-xs edit-payment-btn" data-payment-id="${p.id}" title="تعديل الدفعة">✏️</button>
                    <button class="btn btn-danger btn-xs delete-payment-btn" data-payment-id="${p.id}" title="حذف الدفعة">🗑️</button>
                </td>
            </tr>`;
        });
    } else {
        payRows = `<tr><td colspan="5" class="empty-state">لا توجد دفعات مسجلة</td></tr>`;
    }

    const customerObj = customers.find(c => c.name && c.name.toLowerCase() === customerName.toLowerCase());
    const customerId = customerObj ? customerObj.id : '';

    content.innerHTML = `
        <h3 style="margin-bottom:16px;">تفاصيل العميل: ${escHtml(customerName)}</h3>
        <div class="debt-header">
            <div class="debt-summary">
                <div class="summary-item"><span class="summary-label">إجمالي المشتريات:</span><span class="summary-number">${stats.totalInvoiced.toFixed(2)} $</span></div>
                <div class="summary-item"><span class="summary-label">إجمالي المدفوع:</span><span class="summary-number">${stats.totalPaid.toFixed(2)} $</span></div>
                <div class="summary-item"><span class="summary-label">المبلغ المتبقي:</span><span class="summary-number" style="color:${stats.remaining > 0 ? 'red' : 'green'}">${stats.remaining.toFixed(2)} $</span></div>
            </div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button class="btn btn-success" id="addPaymentBtn">➕ إضافة دفعة</button>
                <button class="btn btn-primary" onclick="printCustomerStatement('${customerId}')">🧾 كشف حساب</button>
            </div>
        </div>

        <h4>الفواتير</h4>
        <table class="data-table" style="margin-bottom:20px;">
            <thead><tr><th>الرقم</th><th>التاريخ</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th><th>الحالة</th></tr></thead>
            <tbody>${invRows}</tbody>
        </table>

        <h4>سجل الدفعات</h4>
        <table class="payment-log-table">
            <thead><tr><th>التاريخ والوقت</th><th>المبلغ</th><th>توزيع على الفواتير</th><th>ملاحظات</th><th>الإجراءات</th></tr></thead>
            <tbody>${payRows}</tbody>
        </table>

        <div id="addPaymentForm" style="margin-top:20px; display:none; border-top:1px solid #ccc; padding-top:15px;">
            <h4>إضافة دفعة جديدة</h4>
            <div class="form-grid">
                <div class="form-group"><label>المبلغ</label><input type="number" id="newPaymentAmount" min="0.01" step="0.01" value="${stats.remaining.toFixed(2)}"></div>
                <div class="form-group"><label>ملاحظات</label><input type="text" id="newPaymentNotes" placeholder="اختياري"></div>
            </div>
            <div class="form-actions">
                <button class="btn btn-success" onclick="submitNewPaymentById('${customerId}')">💾 حفظ الدفعة</button>
                <button class="btn btn-outline" onclick="hideAddPaymentForm()">إلغاء</button>
            </div>
        </div>
    `;

    modal.classList.add('show');
    setTimeout(() => {
        const addBtn = document.getElementById('addPaymentBtn');
        if (addBtn) {
            addBtn.addEventListener('click', function (e) {
                e.preventDefault();
                showAddPaymentForm();
            });
        }

        // ✅ أزرار تعديل الدفعات
        content.querySelectorAll('.edit-payment-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                showEditPaymentForm(this.dataset.paymentId, customerName);
            });
        });

        // ✅ أزرار حذف الدفعات
        content.querySelectorAll('.delete-payment-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                deletePayment(this.dataset.paymentId, customerName);
            });
        });
    }, 0);
}

function closeCustomerDebtModal() {
    currentEditingPaymentId = null;
    document.getElementById('customerDebtModal').classList.remove('show');
}
document.getElementById('customerDebtModal').addEventListener('click', function (e) {
    if (e.target === this) closeCustomerDebtModal();
});

// ============================================================
// ➕ / ✏️ / 🗑️ إدارة الدفعات (جديد)
// ============================================================
function showAddPaymentForm() {
    currentEditingPaymentId = null;
    const form = document.getElementById('addPaymentForm');
    if (!form) return;
    const title = form.querySelector('h4');
    if (title) title.textContent = 'إضافة دفعة جديدة';
    document.getElementById('newPaymentAmount').value = '';
    document.getElementById('newPaymentNotes').value = '';
    form.style.display = 'block';
    setTimeout(() => {
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const amountInput = document.getElementById('newPaymentAmount');
        if (amountInput) amountInput.focus();
    }, 100);
}

function showEditPaymentForm(paymentId, customerName) {
    const p = paymentsLog.find(x => x.id === paymentId);
    if (!p) { showToast('الدفعة غير موجودة', 'error'); return; }

    currentEditingPaymentId = paymentId;

    const form = document.getElementById('addPaymentForm');
    if (!form) return;

    const title = form.querySelector('h4');
    if (title) title.textContent = '✏️ تعديل الدفعة';

    document.getElementById('newPaymentAmount').value = p.amount.toFixed(2);
    document.getElementById('newPaymentNotes').value = p.notes || '';

    form.style.display = 'block';
    setTimeout(() => {
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const amountInput = document.getElementById('newPaymentAmount');
        if (amountInput) {
            amountInput.focus();
            amountInput.select();
        }
    }, 100);
}

function hideAddPaymentForm() {
    currentEditingPaymentId = null;
    const form = document.getElementById('addPaymentForm');
    if (form) {
        form.style.display = 'none';
        const title = form.querySelector('h4');
        if (title) title.textContent = 'إضافة دفعة جديدة';
    }
}

// 🔄 عكس توزيع دفعة على الفواتير (بدون حذفها من السجل)
function reversePaymentAllocations(payment) {
    if (!payment || !payment.allocations) return;
    payment.allocations.forEach(alloc => {
        const inv = invoices.find(i => i.id === alloc.invoiceId);
        if (!inv) return;
        const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
        inv.payment = Math.max(0, (inv.payment || 0) - alloc.amount);
        inv.remaining = net - inv.payment;
        if (inv.remaining <= 0) inv.paymentStatus = 'مدفوعة';
        else if (inv.payment > 0) inv.paymentStatus = 'دين جزئي';
        else inv.paymentStatus = 'دين كامل';
    });
}

// 🗑️ حذف دفعة نهائياً
function deletePayment(paymentId, customerName) {
    const pIdx = paymentsLog.findIndex(p => p.id === paymentId);
    if (pIdx === -1) { showToast('الدفعة غير موجودة', 'error'); return; }
    const p = paymentsLog[pIdx];

    if (!confirm(`هل أنت متأكد من حذف دفعة بقيمة ${p.amount.toFixed(2)} $؟\nسيتم إرجاع المبلغ إلى ديون الفواتير.`)) return;

    reversePaymentAllocations(p);
    paymentsLog.splice(pIdx, 1);

    saveAll();
    renderCustomers();
    updateHeaderTotal();
    showToast('✅ تم حذف الدفعة وإرجاع المبلغ للدين');

    if (document.getElementById('customerDebtModal').classList.contains('show')) {
        openCustomerDebt(customerName);
    }
}

// 💾 حفظ الدفعة (إضافة جديدة أو تعديل موجودة)
function submitNewPaymentById(customerId) {
    const c = customers.find(x => x.id === customerId);
    if (!c) { showToast('العميل غير موجود', 'error'); return; }

    const amount = parseFloat(document.getElementById('newPaymentAmount').value) || 0;
    const notes = document.getElementById('newPaymentNotes').value.trim();

    if (amount <= 0) { showToast('المبلغ يجب أن يكون أكبر من صفر', 'error'); return; }

    // ✏️ وضع التعديل
    if (currentEditingPaymentId) {
        const pIdx = paymentsLog.findIndex(p => p.id === currentEditingPaymentId);
        if (pIdx === -1) { showToast('الدفعة غير موجودة', 'error'); return; }

        const oldPayment = paymentsLog[pIdx];
        const oldAllocations = JSON.parse(JSON.stringify(oldPayment.allocations || []));

        // 1. عكس تأثير الدفعة القديمة
        reversePaymentAllocations(oldPayment);

        // 2. تحقق من المبلغ الجديد مقابل الدين المتبقي
        const stats = getCustomerStats(c.name);
        if (amount > stats.remaining + 0.01) {
            // استرجاع الدفعة القديمة
            oldAllocations.forEach(alloc => {
                const inv = invoices.find(i => i.id === alloc.invoiceId);
                if (!inv) return;
                const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
                inv.payment = (inv.payment || 0) + alloc.amount;
                inv.remaining = net - inv.payment;
                if (inv.remaining <= 0) inv.paymentStatus = 'مدفوعة';
                else if (inv.payment > 0) inv.paymentStatus = 'دين جزئي';
                else inv.paymentStatus = 'دين كامل';
            });
            showToast(`المبلغ أكبر من الدين المتبقي (${stats.remaining.toFixed(2)} $)`, 'error');
            return;
        }

        // 3. توزيع المبلغ الجديد
        const newAllocations = allocatePayment(c.name, amount);
        if (newAllocations.length === 0) {
            oldAllocations.forEach(alloc => {
                const inv = invoices.find(i => i.id === alloc.invoiceId);
                if (!inv) return;
                const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
                inv.payment = (inv.payment || 0) + alloc.amount;
                inv.remaining = net - inv.payment;
                if (inv.remaining <= 0) inv.paymentStatus = 'مدفوعة';
                else if (inv.payment > 0) inv.paymentStatus = 'دين جزئي';
                else inv.paymentStatus = 'دين كامل';
            });
            showToast('لا توجد فواتير غير مسددة لتوزيع المبلغ عليها', 'error');
            return;
        }

        // 4. استبدال الدفعة القديمة بالجديدة (بنفس الـ id والتاريخ)
        paymentsLog[pIdx] = {
            id: oldPayment.id,
            customerName: oldPayment.customerName,
            amount,
            notes: notes || '',
            datetime: oldPayment.datetime,
            allocations: newAllocations
        };

        currentEditingPaymentId = null;
        saveAll();
        renderCustomers();
        updateHeaderTotal();
        showToast('✅ تم تعديل الدفعة بنجاح');

        if (document.getElementById('customerDebtModal').classList.contains('show')) {
            openCustomerDebt(c.name);
        }
        return;
    }

    // ➕ إضافة دفعة جديدة (السلوك الأصلي)
    addCustomerPayment(c.name, amount, notes);
}

// ============================================================
// كشف حساب العميل
// ============================================================
function printCustomerStatement(customerId) {
    console.log('🧾 printCustomerStatement — v4.2');

    const c = customers.find(x => x.id === customerId);
    if (!c) { showToast('العميل غير موجود', 'error'); return; }

    const customerName = c.name;
    const stats = getCustomerStats(customerName);

    const customerInvoices = invoices
        .filter(inv => inv.customer && inv.customer.toLowerCase() === customerName.toLowerCase())
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    const customerPayments = paymentsLog
        .filter(p => p.customerName && p.customerName.toLowerCase() === customerName.toLowerCase())
        .sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

    let invoicesRows = '';
    customerInvoices.forEach(inv => {
        const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
        const paid = inv.payment || 0;
        const remaining = inv.remaining !== undefined ? inv.remaining : (net - paid);
        const status = remaining <= 0 ? 'مدفوعة' : (paid > 0 ? 'دين جزئي' : 'دين كامل');
        const statusColor = status === 'مدفوعة' ? '#0f5132' : (status === 'دين جزئي' ? '#664d03' : '#842029');
        const statusBg = status === 'مدفوعة' ? '#c3e6cb' : (status === 'دين جزئي' ? '#ffe69c' : '#f5c2c7');

        invoicesRows += `<tr>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;color:#000 !important;font-weight:900;font-size:0.95rem;-webkit-text-stroke:0.15px #000;">${formatDateDisplay(inv.date)}</td>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;color:#000 !important;font-weight:900;font-size:0.95rem;-webkit-text-stroke:0.15px #000;">${net.toFixed(2)} $</td>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;color:#000 !important;font-weight:900;font-size:0.95rem;-webkit-text-stroke:0.15px #000;">${paid.toFixed(2)} $</td>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;color:#000 !important;font-weight:900;font-size:0.95rem;-webkit-text-stroke:0.15px #000;">${remaining.toFixed(2)} $</td>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;">
                <span style="display:inline-block;padding:4px 14px;border-radius:20px;font-weight:900;font-size:0.85rem;background:${statusBg};color:${statusColor};border:1.5px solid ${statusColor};">${status}</span>
            </td>
        </tr>`;
    });

    if (invoicesRows === '') {
        invoicesRows = `<tr><td colspan="5" style="text-align:center; color:#222; padding:20px; font-weight:900;-webkit-text-stroke:0.15px #000;">لا توجد فواتير لهذا العميل</td></tr>`;
    }

    let paymentsRows = '';
    customerPayments.forEach((p, idx) => {
        const allocStr = p.allocations && p.allocations.length > 0
            ? p.allocations.map(a => `${a.invoiceNumber}`).join(', ')
            : '—';
        const dt = new Date(p.datetime);
        const dateStr = dt.toLocaleDateString('en-GB');
        const timeStr = dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
        const datetimeStr = `${dateStr} ${timeStr}`;

        paymentsRows += `<tr>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;color:#000 !important;font-weight:900;font-size:0.95rem;-webkit-text-stroke:0.15px #000;">${idx + 1}</td>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;color:#000 !important;font-weight:900;font-size:0.95rem;direction:ltr;unicode-bidi:embed;-webkit-text-stroke:0.15px #000;">${datetimeStr}</td>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;color:#000 !important;font-weight:900;font-size:0.95rem;-webkit-text-stroke:0.15px #000;">${p.amount.toFixed(2)} $</td>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;color:#000 !important;font-weight:900;font-size:0.95rem;-webkit-text-stroke:0.15px #000;">${allocStr}</td>
            <td style="padding:10px;border:1.5px solid #000;text-align:center;color:#000 !important;font-weight:900;font-size:0.95rem;-webkit-text-stroke:0.15px #000;">${escHtml(p.notes || '—')}</td>
        </tr>`;
    });

    if (paymentsRows === '') {
        paymentsRows = `<tr><td colspan="5" style="text-align:center; color:#222; padding:20px; font-weight:900;-webkit-text-stroke:0.15px #000;">لا توجد دفعات مسجلة</td></tr>`;
    }

    const logoSrc = (logoBase64 && logoBase64.startsWith('data:image')) ? logoBase64 : '';
    const logoImg = logoSrc
        ? `<img src="${logoSrc}" alt="شعار" style="max-height:100px; max-width:150px;">`
        : SVG_BUILDING;

    const now = new Date();
    const todayStr = now.toLocaleDateString('en-GB');

    const thStyle = 'padding:12px;border:1.5px solid #000;text-align:center;background:#5a7ba6 !important;color:#fff !important;font-weight:900;font-size:0.9rem;letter-spacing:0;';

    const html = `
        <div class="invoice-template" style="direction:rtl;font-family:'Tajawal','Segoe UI',Tahoma,sans-serif;background:#fff !important;color:#000 !important;font-size:1rem;padding:6px;">

            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #0D47A1;padding-bottom:15px;margin-bottom:15px;gap:15px;">
                <div style="flex:1; text-align:right;">
                    <h2 style="color:#5a0000 !important; font-size:1.9rem; font-weight:900; margin:0 0 4px 0;-webkit-text-stroke:0.3px #5a0000;">سعيد ستندر</h2>
                    <p style="font-size:1rem; color:#000 !important; margin:3px 0; font-weight:900;-webkit-text-stroke:0.15px #000;">للصناعة والتجارة</p>
                    <p style="font-size:0.9rem; color:#000 !important; margin:3px 0; font-weight:900;-webkit-text-stroke:0.15px #000;">قساطل - اكسسوارات صحية</p>
                </div>
                <div style="flex:0 0 auto; text-align:center;">${logoImg}</div>
                <div style="flex:1; text-align:left;">
                    <p style="font-size:0.9rem; color:#000 !important; margin:3px 0; font-weight:900;-webkit-text-stroke:0.15px #000;">اعزاز - غربي دوار الساعة</p>
                    <p style="font-size:0.9rem; color:#000 !important; margin:3px 0; font-weight:900;-webkit-text-stroke:0.15px #000;">جانب كازية يا شام</p>
                    <p style="font-size:0.9rem; color:#000 !important; margin:3px 0; font-weight:900;-webkit-text-stroke:0.15px #000;" dir="ltr">${SVG_PHONE}0940888950</p>
                </div>
            </div>

            <div style="text-align:center; background:#b8cce4 !important; padding:14px; border-radius:8px; margin-bottom:15px; border:2px solid #0D47A1;">
                <h2 style="margin:0; color:#000 !important; font-size:1.5rem; font-weight:900;-webkit-text-stroke:0.2px #000;">كشف حساب عميل</h2>
            </div>

            <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:15px; margin-bottom:15px; padding:14px; background:#dbe5f0 !important; border-radius:8px; font-size:1rem; border:1.5px solid #000;">
                <div>
                    <p style="margin:5px 0; color:#000 !important; font-size:1rem;"><strong style="color:#5a0000 !important;font-weight:900;">اسم العميل:</strong> <span style="font-weight:900;-webkit-text-stroke:0.15px #000;">${escHtml(customerName)}</span></p>
                    <p style="margin:5px 0; color:#000 !important; font-size:1rem;"><strong style="color:#5a0000 !important;font-weight:900;">رقم الهاتف:</strong> <span style="font-weight:900;-webkit-text-stroke:0.15px #000;">${escHtml(c.phone || '—')}</span></p>
                    <p style="margin:5px 0; color:#000 !important; font-size:1rem;"><strong style="color:#5a0000 !important;font-weight:900;">العنوان:</strong> <span style="font-weight:900;-webkit-text-stroke:0.15px #000;">${escHtml(c.address || '—')}</span></p>
                </div>
                <div style="text-align:left;">
                    <p style="margin:5px 0; color:#000 !important; font-size:1rem;"><strong style="color:#5a0000 !important;font-weight:900;">تاريخ الكشف:</strong> <span style="font-weight:900;direction:ltr;unicode-bidi:embed;display:inline-block;-webkit-text-stroke:0.15px #000;">${todayStr}</span></p>
                    <p style="margin:5px 0; color:#000 !important; font-size:1rem;"><strong style="color:#5a0000 !important;font-weight:900;">عدد الفواتير:</strong> <span style="font-weight:900;-webkit-text-stroke:0.15px #000;">${customerInvoices.length}</span></p>
                </div>
            </div>

            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; margin-bottom:20px;">
                <div style="background:#b8cce4 !important; padding:14px; border-radius:8px; text-align:center; border:1.5px solid #0D47A1;">
                    <div style="font-size:0.9rem; color:#000 !important; margin-bottom:6px; font-weight:900;-webkit-text-stroke:0.15px #000;">إجمالي المشتريات</div>
                    <div style="font-size:1.3rem; font-weight:900; color:#000 !important;-webkit-text-stroke:0.2px #000;">${stats.totalInvoiced.toFixed(2)} $</div>
                </div>
                <div style="background:#b3d9b3 !important; padding:14px; border-radius:8px; text-align:center; border:1.5px solid #0f5132;">
                    <div style="font-size:0.9rem; color:#000 !important; margin-bottom:6px; font-weight:900;-webkit-text-stroke:0.15px #000;">إجمالي المدفوع</div>
                    <div style="font-size:1.3rem; font-weight:900; color:#0f5132 !important;-webkit-text-stroke:0.2px #0f5132;">${stats.totalPaid.toFixed(2)} $</div>
                </div>
                <div style="background:${stats.remaining > 0 ? '#e8a5ad' : '#b3d9b3'} !important; padding:14px; border-radius:8px; text-align:center; border:1.5px solid ${stats.remaining > 0 ? '#842029' : '#0f5132'};">
                    <div style="font-size:0.9rem; color:#000 !important; margin-bottom:6px; font-weight:900;-webkit-text-stroke:0.15px #000;">المبلغ المتبقي</div>
                    <div style="font-size:1.3rem; font-weight:900; color:${stats.remaining > 0 ? '#842029' : '#0f5132'} !important;-webkit-text-stroke:0.2px ${stats.remaining > 0 ? '#842029' : '#0f5132'};">${stats.remaining.toFixed(2)} $</div>
                </div>
            </div>

            <h3 style="color:#000 !important; margin:20px 0 10px 0; font-size:1.15rem; border-right:5px solid #0a3578; padding-right:10px; font-weight:900;-webkit-text-stroke:0.15px #000;">الفواتير</h3>
            <table style="width:100%; border-collapse:collapse; font-size:0.9rem; margin-bottom:20px; border:1.5px solid #000 !important;">
                <thead>
                    <tr>
                        <th style="${thStyle}">التاريخ</th>
                        <th style="${thStyle}">الإجمالي</th>
                        <th style="${thStyle}">المدفوع</th>
                        <th style="${thStyle}">المتبقي</th>
                        <th style="${thStyle}">الحالة</th>
                    </tr>
                </thead>
                <tbody>${invoicesRows}</tbody>
            </table>

            <h3 style="color:#000 !important; margin:20px 0 10px 0; font-size:1.15rem; border-right:5px solid #0a3578; padding-right:10px; font-weight:900;-webkit-text-stroke:0.15px #000;">سجل الدفعات</h3>
            <table style="width:100%; border-collapse:collapse; font-size:0.9rem; margin-bottom:20px; border:1.5px solid #000 !important;">
                <thead>
                    <tr>
                        <th style="${thStyle} width:40px;">#</th>
                        <th style="${thStyle}">التاريخ والوقت</th>
                        <th style="${thStyle}">المبلغ</th>
                        <th style="${thStyle}">الفواتير المسددة</th>
                        <th style="${thStyle}">ملاحظات</th>
                    </tr>
                </thead>
                <tbody>${paymentsRows}</tbody>
            </table>

            <div style="margin-top:30px; padding-top:15px; border-top:3px solid #000 !important; text-align:center; color:#000 !important; font-size:0.9rem; font-weight:900;">
                <p style="margin:4px 0;-webkit-text-stroke:0.15px #000;">شكراً لتعاملكم معنا</p>
                <p style="margin:4px 0; font-size:0.8rem;-webkit-text-stroke:0.15px #000;">هذا الكشف صادر إلكترونياً من نظام المحاسبة</p>
            </div>
        </div>

        <div class="invoice-actions" style="display:flex; justify-content:center; gap:16px; margin-top:20px; flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="window.print()">🖨️ طباعة</button>
            <button class="btn btn-success" onclick="saveStatementPDF('${customerId}')">💾 حفظ PDF</button>
            <button class="btn btn-outline" onclick="closeStatement()">✕ إغلاق</button>
        </div>
    `;

    document.getElementById('statementContent').innerHTML = html;
    document.getElementById('statementArea').classList.add('show');
}

function closeStatement() {
    document.getElementById('statementArea').classList.remove('show');
}

(function () {
    const area = document.getElementById('statementArea');
    if (area) {
        area.addEventListener('click', function (e) {
            if (e.target === this) closeStatement();
        });
    }
})();

// ============================================================
// 🔑 كشف الحساب PDF — v4.2 (إزالة الشفافية)
// ============================================================
async function generateStatementPDFBlob(customerId) {
    console.log('📄 generateStatementPDFBlob — v4.2 (وضوح كامل)');

    const c = customers.find(x => x.id === customerId);
    if (!c) throw new Error('العميل غير موجود');

    const element = document.getElementById('statementContent');
    const clone = element.cloneNode(true);

    clone.style.animation = 'none';
    clone.style.transition = 'none';
    clone.style.opacity = '1';
    clone.style.transform = 'none';
    clone.style.filter = 'none';
    clone.style.backdropFilter = 'none';
    clone.style.webkitBackdropFilter = 'none';
    clone.style.boxShadow = 'none';

    clone.style.width = '210mm';
    clone.style.minHeight = 'auto';
    clone.style.overflow = 'visible';
    clone.style.margin = '0';
    clone.style.padding = '15mm 12mm';
    clone.style.boxSizing = 'border-box';
    clone.style.backgroundColor = '#ffffff';
    clone.style.color = '#000000';
    clone.style.webkitPrintColorAdjust = 'exact';
    clone.style.printColorAdjust = 'exact';

    clone.querySelectorAll('*').forEach(el => {
        if (el.style) {
            el.style.animation = 'none';
            el.style.transition = 'none';
            el.style.opacity = '1';
            el.style.transform = 'none';
            el.style.filter = 'none';
            el.style.backdropFilter = 'none';
            el.style.webkitBackdropFilter = 'none';
            el.style.webkitPrintColorAdjust = 'exact';
            el.style.printColorAdjust = 'exact';
        }
    });

    const btns = clone.querySelectorAll('.invoice-actions button');
    btns.forEach(b => b.style.display = 'none');
    const actionsDiv = clone.querySelector('.invoice-actions');
    if (actionsDiv) actionsDiv.style.display = 'none';

    clone.style.position = 'absolute';
    clone.style.top = '-9999px';
    document.body.appendChild(clone);

    await convertImagesToBase64(clone);
    await new Promise(r => setTimeout(r, 500));

    const canvas = await html2canvas(clone, {
        scale: 4,
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: '#ffffff',
        width: 210 * 3.779527559,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
    });

    document.body.removeChild(clone);

    const imgData = canvas.toDataURL('image/jpeg', 1.0);
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4', { compress: true });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, Math.min(imgHeight, pdfHeight));
    heightLeft -= pdfHeight;

    while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
    }

    return pdf.output('blob');
}

async function saveStatementPDF(customerId) {
    try {
        const c = customers.find(x => x.id === customerId);
        if (!c) { showToast('العميل غير موجود', 'error'); return; }

        showToast('⏳ جاري إنشاء كشف الحساب PDF...', 'success');
        const blob = await generateStatementPDFBlob(customerId);

        const safeName = (c.name || 'customer').replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, '_');
        const dateStr = new Date().toISOString().slice(0, 10);
        const fileName = `كشف_حساب_${safeName}_${dateStr}.pdf`;

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        showToast('✅ تم حفظ كشف الحساب PDF');
    } catch (err) {
        showToast('❌ فشل إنشاء كشف الحساب', 'error');
        console.error(err);
    }
}

// ============================================================
// العملاء CRUD
// ============================================================
function openCustomerModal(data) {
    document.getElementById('customerModal').classList.add('show');
    if (data) {
        document.getElementById('customerModalTitle').textContent = 'تعديل العميل';
        document.getElementById('editCustomerId').value = data.id;
        document.getElementById('custName').value = data.name;
        document.getElementById('custPhone').value = data.phone || '';
        document.getElementById('custAddress').value = data.address || '';
    } else {
        document.getElementById('customerModalTitle').textContent = 'إضافة عميل جديد';
        document.getElementById('editCustomerId').value = '';
        document.getElementById('custName').value = '';
        document.getElementById('custPhone').value = '';
        document.getElementById('custAddress').value = '';
    }
}

function closeCustomerModal() {
    document.getElementById('customerModal').classList.remove('show');
}
document.getElementById('customerModal').addEventListener('click', function (e) {
    if (e.target === this) closeCustomerModal();
});

function saveCustomer() {
    const name = document.getElementById('custName').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const address = document.getElementById('custAddress').value.trim();
    const editId = document.getElementById('editCustomerId').value;

    if (!name) { showToast('الرجاء إدخال اسم العميل', 'error'); return; }

    if (editId) {
        const idx = customers.findIndex(c => c.id === editId);
        if (idx === -1) { showToast('العميل غير موجود', 'error'); return; }
        const oldName = customers[idx].name;
        if (oldName.toLowerCase() !== name.toLowerCase()) {
            invoices.forEach(inv => {
                if (inv.customer && inv.customer.toLowerCase() === oldName.toLowerCase()) inv.customer = name;
            });
            paymentsLog.forEach(p => {
                if (p.customerName && p.customerName.toLowerCase() === oldName.toLowerCase()) p.customerName = name;
            });
        }
        customers[idx] = { ...customers[idx], name, phone, address };
        showToast('✅ تم تعديل العميل');
    } else {
        if (customers.some(c => c.name.toLowerCase() === name.toLowerCase())) {
            showToast('⚠️ هذا الاسم موجود مسبقاً', 'error');
            return;
        }
        customers.push({
            id: Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 4),
            name, phone, address, createdAt: new Date().toISOString()
        });
        showToast('✅ تم إضافة العميل');
    }
    saveAll();
    renderCustomers();
    renderInvoices();
    updateCustomerList();
    closeCustomerModal();
}

function editCustomer(id) {
    const c = customers.find(c => c.id === id);
    if (!c) { showToast('العميل غير موجود', 'error'); return; }
    openCustomerModal(c);
}

function deleteCustomer(id) {
    if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) return;
    customers = customers.filter(c => c.id !== id);
    saveAll();
    renderCustomers();
    updateCustomerList();
    showToast('تم حذف العميل');
}

// ============================================================
// إدارة المواد
// ============================================================
function renderMaterials() {
    const container = document.getElementById('materialsContainer');
    if (!container) return;

    const searchInput = document.getElementById('materialSearch');
    const search = (searchInput?.value || '').trim().toLowerCase();

    const totalItems = itemsCatalog.length;
    const profits = itemsCatalog.map(item => (item.sellingPrice || 0) - (item.purchasePrice || 0));
    const avgProfit = totalItems > 0 ? profits.reduce((a, b) => a + b, 0) / totalItems : 0;
    const avgMargin = totalItems > 0
        ? itemsCatalog.reduce((sum, item) => {
            const p = (item.sellingPrice || 0) - (item.purchasePrice || 0);
            return sum + (item.purchasePrice > 0 ? (p / item.purchasePrice) * 100 : 0);
        }, 0) / totalItems
        : 0;

    let totalCapital = 0;
    let totalSellingValue = 0;
    itemsCatalog.forEach(item => {
        const stock = Math.max(0, item.stock || 0);
        totalCapital += (item.purchasePrice || 0) * stock;
        totalSellingValue += (item.sellingPrice || 0) * stock;
    });

    const statsContainer = document.getElementById('materialsStatsContainer');
    if (statsContainer) {
        statsContainer.innerHTML = `
            <div class="stat-card"><div class="stat-value">${totalItems}</div><div class="stat-label">إجمالي المواد</div></div>
            <div class="stat-card"><div class="stat-value" style="color:var(--warning);">${totalCapital.toFixed(2)} $</div><div class="stat-label">💰 رأس المال (المخزون بسعر الشراء)</div></div>
            <div class="stat-card"><div class="stat-value" style="color:var(--success);">${totalSellingValue.toFixed(2)} $</div><div class="stat-label">💵 سعر المبيع (المخزون بسعر البيع)</div></div>
            <div class="stat-card"><div class="stat-value">${avgProfit.toFixed(2)} $</div><div class="stat-label">متوسط الربح للوحدة</div></div>
            <div class="stat-card"><div class="stat-value">${avgMargin.toFixed(1)}%</div><div class="stat-label">متوسط هامش الربح</div></div>
        `;
    }

    const indexed = itemsCatalog.map((item, index) => ({ item, index }));
    const filtered = search
        ? indexed.filter(({ item }) => item.name.toLowerCase().includes(search))
        : indexed;

    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state">
            <div class="empty-icon">📦</div>
            <p>لا توجد مواد${search ? ' مطابقة للبحث' : ''}</p>
            ${!search ? '<button class="btn btn-primary" onclick="openMaterialModal()" style="margin-top:16px;">➕ إضافة مادة</button>' : ''}
        </div>`;
        return;
    }

    let html = `<table class="data-table"><thead><tr>
        <th>#</th><th>اسم المادة</th><th>سعر الشراء</th><th>سعر البيع</th><th>المخزون</th><th>الربح</th><th>هامش الربح</th><th>الإجراءات</th>
    </tr></thead><tbody>`;

    filtered.forEach(({ item, index }, displayIdx) => {
        const profit = (item.sellingPrice || 0) - (item.purchasePrice || 0);
        const margin = item.purchasePrice > 0 ? (profit / item.purchasePrice) * 100 : 0;
        const profitColor = profit > 0 ? 'var(--success)' : (profit < 0 ? 'var(--danger)' : 'var(--text-secondary)');
        const stock = item.stock || 0;
        const stockColor = stock > 0 ? 'var(--success)' : (stock < 0 ? 'var(--danger)' : 'var(--text-secondary)');

        html += `<tr>
            <td>${displayIdx + 1}</td>
            <td><strong>${escHtml(item.name)}</strong></td>
            <td>${(item.purchasePrice || 0).toFixed(2)} $</td>
            <td>${(item.sellingPrice || 0).toFixed(2)} $</td>
            <td><strong style="color: ${stockColor};">${stock}${stock < 0 ? ' ⚠️' : ''}</strong></td>
            <td style="color:${profitColor}; font-weight:600;">${profit.toFixed(2)} $</td>
            <td style="color:${profitColor};">${margin.toFixed(1)}%</td>
            <td class="actions">
                <button class="btn btn-primary btn-xs" onclick="openStockAdjustModal(${index})" title="جرد المخزون">📊 جرد</button>
                <button class="btn btn-warning btn-xs" onclick="editMaterial(${index})">✏️ تعديل</button>
                <button class="btn btn-danger btn-xs" onclick="deleteMaterial(${index})">🗑️ حذف</button>
            </td>
        </tr>`;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

function openMaterialModal(index) {
    const modal = document.getElementById('materialModal');
    if (!modal) return;
    const title = document.getElementById('materialModalTitle');
    const editIdx = document.getElementById('editMaterialIndex');
    const nameInput = document.getElementById('matName');
    const purchaseInput = document.getElementById('matPurchasePrice');
    const sellingInput = document.getElementById('matSellingPrice');
    const stockInput = document.getElementById('matStock');

    if (index !== undefined && index !== null && index !== '') {
        const item = itemsCatalog[index];
        if (!item) { showToast('المادة غير موجودة', 'error'); return; }
        title.textContent = 'تعديل المادة';
        editIdx.value = index;
        nameInput.value = item.name || '';
        purchaseInput.value = item.purchasePrice || 0;
        sellingInput.value = item.sellingPrice || 0;
        stockInput.value = item.stock || 0;
    } else {
        title.textContent = 'إضافة مادة جديدة';
        editIdx.value = '';
        nameInput.value = '';
        purchaseInput.value = '';
        sellingInput.value = '';
        stockInput.value = 0;
    }
    modal.classList.add('show');
    setTimeout(() => nameInput.focus(), 100);
}

function closeMaterialModal() {
    const modal = document.getElementById('materialModal');
    if (modal) modal.classList.remove('show');
}

(function () {
    const modal = document.getElementById('materialModal');
    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target === this) closeMaterialModal();
        });
    }
})();

function saveMaterial() {
    const editIdx = document.getElementById('editMaterialIndex').value;
    const name = document.getElementById('matName').value.trim();
    const purchasePrice = parseFloat(document.getElementById('matPurchasePrice').value) || 0;
    const sellingPrice = parseFloat(document.getElementById('matSellingPrice').value) || 0;
    const stock = parseFloat(document.getElementById('matStock').value) || 0;

    if (!name) { showToast('الرجاء إدخال اسم المادة', 'error'); return; }
    if (purchasePrice < 0 || sellingPrice < 0) { showToast('الأسعار يجب أن تكون موجبة', 'error'); return; }
    if (stock < 0) { showToast('المخزون لا يمكن أن يكون سالباً', 'error'); return; }
    if (purchasePrice > 0 && sellingPrice <= purchasePrice) {
        showToast('⚠️ يجب أن يكون سعر البيع أكبر من سعر الشراء', 'error');
        return;
    }

    if (editIdx !== '') {
        const index = parseInt(editIdx, 10);
        if (!itemsCatalog[index]) { showToast('المادة غير موجودة', 'error'); return; }
        const dup = itemsCatalog.findIndex((cat, i) => i !== index && cat.name.toLowerCase() === name.toLowerCase());
        if (dup !== -1) { showToast('⚠️ توجد مادة أخرى بنفس الاسم', 'error'); return; }
        itemsCatalog[index] = { name, price: sellingPrice, purchasePrice, sellingPrice, stock };
        showToast('✅ تم تعديل المادة');
    } else {
        if (itemsCatalog.some(cat => cat.name.toLowerCase() === name.toLowerCase())) {
            showToast('⚠️ هذه المادة موجودة مسبقاً', 'error');
            return;
        }
        itemsCatalog.push({ name, price: sellingPrice, purchasePrice, sellingPrice, stock });
        showToast('✅ تم إضافة المادة');
    }
    saveAll();
    renderMaterials();
    closeMaterialModal();
}

function editMaterial(index) { openMaterialModal(index); }

function deleteMaterial(index) {
    const item = itemsCatalog[index];
    if (!item) { showToast('المادة غير موجودة', 'error'); return; }
    if (!confirm(`هل أنت متأكد من حذف المادة "${item.name}"؟`)) return;
    itemsCatalog.splice(index, 1);
    saveAll();
    renderMaterials();
    showToast('تم حذف المادة');
}

// ============================================================
// نظام الجرد
// ============================================================
function openStockAdjustModal(index) {
    const item = itemsCatalog[index];
    if (!item) { showToast('المادة غير موجودة', 'error'); return; }

    currentStockAdjustIndex = index;

    let modal = document.getElementById('stockAdjustModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'stockAdjustModal';
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-box">
                <button class="close-modal" onclick="closeStockAdjustModal()">✕</button>
                <h3>📊 جرد المخزون</h3>
                <div id="stockAdjustContent"></div>
            </div>
        `;
        document.getElementById('main-app').appendChild(modal);
        modal.addEventListener('click', function (e) {
            if (e.target === this) closeStockAdjustModal();
        });
    }

    const content = document.getElementById('stockAdjustContent');
    const currentStock = item.stock || 0;
    content.innerHTML = `
        <div style="margin-bottom:16px; padding:14px; background:var(--surface-glass-soft); border-radius:var(--radius-sm); border:2px solid var(--border-strong);">
            <p style="margin:4px 0; color:var(--text-secondary); font-weight:600;">اسم المادة:</p>
            <p style="margin:4px 0 12px 0; font-size:1.15rem; font-weight:800; color:var(--primary-light);">${escHtml(item.name)}</p>
            <p style="margin:0 0 4px 0; color:var(--text-secondary); font-weight:600;">المخزون الحالي في النظام:</p>
            <p style="margin:0; font-size:1.4rem; font-weight:800; color:${currentStock < 0 ? 'var(--danger)' : 'var(--success)'};">${currentStock}</p>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
            <label>العدد الفعلي بعد الجرد *</label>
            <input type="number" id="stockAdjustQty" min="0" step="1" value="${Math.max(0, currentStock)}" placeholder="أدخل العدد الفعلي" style="font-size:1.2rem; text-align:center; font-weight:700;">
        </div>
        <div class="form-group" style="margin-bottom:12px;">
            <label>السبب / ملاحظات (اختياري)</label>
            <input type="text" id="stockAdjustReason" placeholder="مثال: ضياع، سرقة، تلف..." />
        </div>
        <div class="form-group" style="margin-bottom:12px;">
            <label>الفرق (تلقائي)</label>
            <input type="text" id="stockAdjustDiff" readonly style="text-align:center; font-weight:700; background:var(--surface-input-hover);" value="0 (لا تغيير)" />
        </div>
        <div class="form-actions">
            <button class="btn btn-success" onclick="saveStockAdjustment()">💾 حفظ الجرد</button>
            <button class="btn btn-outline" onclick="closeStockAdjustModal()">إلغاء</button>
        </div>
    `;

    setTimeout(() => {
        const qtyInput = document.getElementById('stockAdjustQty');
        const diffInput = document.getElementById('stockAdjustDiff');
        if (qtyInput && diffInput) {
            const updateDiff = () => {
                const newQty = parseFloat(qtyInput.value) || 0;
                const diff = newQty - currentStock;
                if (diff === 0) {
                    diffInput.value = '0 (لا تغيير)';
                    diffInput.style.color = 'var(--text-secondary)';
                } else if (diff > 0) {
                    diffInput.value = `+${diff} (زيادة)`;
                    diffInput.style.color = 'var(--success)';
                } else {
                    diffInput.value = `${diff} (نقص)`;
                    diffInput.style.color = 'var(--danger)';
                }
            };
            qtyInput.addEventListener('input', updateDiff);
            updateDiff();
            qtyInput.focus();
            qtyInput.select();
        }
    }, 50);

    modal.classList.add('show');
}

function closeStockAdjustModal() {
    const modal = document.getElementById('stockAdjustModal');
    if (modal) modal.classList.remove('show');
    currentStockAdjustIndex = null;
}

function saveStockAdjustment() {
    if (currentStockAdjustIndex === null) return;
    const item = itemsCatalog[currentStockAdjustIndex];
    if (!item) { showToast('المادة غير موجودة', 'error'); return; }

    const qtyInput = document.getElementById('stockAdjustQty');
    if (!qtyInput) return;
    const newQty = parseFloat(qtyInput.value);
    if (isNaN(newQty) || newQty < 0) {
        showToast('⚠️ الرجاء إدخال عدد صحيح موجب', 'error');
        return;
    }

    const reasonInput = document.getElementById('stockAdjustReason');
    const reason = reasonInput ? reasonInput.value.trim() : '';

    const oldQty = item.stock || 0;
    item.stock = newQty;

    saveAll();
    renderMaterials();
    closeStockAdjustModal();

    const diff = newQty - oldQty;
    if (diff !== 0) {
        const reasonText = reason ? ` (${reason})` : '';
        showToast(`✅ تم تحديث مخزون "${item.name}": ${oldQty} ← ${newQty} [${diff > 0 ? '+' : ''}${diff}]${reasonText}`);
    } else {
        showToast('✅ لم يتغير المخزون');
    }
}

// ============================================================
// فواتير الشراء
// ============================================================
function updatePurchaseItemSuggestions(filterText) {
    const dl = document.getElementById('purchaseItemSuggestions');
    if (!dl) return;
    dl.innerHTML = '';
    if (!filterText || !filterText.trim()) {
        itemsCatalog.forEach(item => {
            const opt = document.createElement('option');
            opt.value = item.name;
            dl.appendChild(opt);
        });
        return;
    }
    const term = filterText.trim().toLowerCase();
    itemsCatalog
        .filter(item => item.name.toLowerCase().includes(term))
        .forEach(item => {
            const opt = document.createElement('option');
            opt.value = item.name;
            dl.appendChild(opt);
        });
}

function addPurchaseItemRow() {
    if (itemsCatalog.length === 0) {
        showToast('لا توجد مواد. أضف مواد أولاً من قسم المواد', 'error');
        return;
    }
    const tbody = document.getElementById('purItemsBody');
    const row = document.createElement('tr');
    row.innerHTML = `
        <td><input type="text" class="pur-item-name" placeholder="اسم المادة" list="purchaseItemSuggestions"></td>
        <td><input type="number" class="pur-item-qty" value="1" min="1" step="1"></td>
        <td><input type="number" class="pur-item-price" value="0" min="0" step="0.01"></td>
        <td class="pur-item-total" style="font-weight:600;">0.00</td>
        <td><button class="remove-btn" onclick="removePurchaseItemRow(this)">✕</button></td>
    `;
    tbody.appendChild(row);
    attachPurchaseListeners(row);
    updatePurchaseItemSuggestions('');
    calcPurchaseInvoice();
}

function removePurchaseItemRow(btn) {
    const tr = btn.closest('tr');
    tr.remove();
    calcPurchaseInvoice();
}

function attachPurchaseListeners(row) {
    const nameInput = row.querySelector('.pur-item-name');
    const qty = row.querySelector('.pur-item-qty');
    const price = row.querySelector('.pur-item-price');

    nameInput.addEventListener('focus', () => {
        updatePurchaseItemSuggestions(nameInput.value);
    });

    nameInput.addEventListener('input', () => {
        const name = nameInput.value.trim();
        updatePurchaseItemSuggestions(name);
        if (!name) {
            price.value = 0;
        } else {
            const found = itemsCatalog.find(item => item.name.toLowerCase() === name.toLowerCase());
            if (found) price.value = found.purchasePrice || 0;
        }
        calcPurchaseInvoice();
    });

    qty.addEventListener('input', calcPurchaseInvoice);
    price.addEventListener('input', calcPurchaseInvoice);
}

function calcPurchaseInvoice() {
    const rows = document.querySelectorAll('#purItemsBody tr');
    let total = 0;
    rows.forEach(row => {
        const qty = parseFloat(row.querySelector('.pur-item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.pur-item-price').value) || 0;
        const rowTotal = qty * price;
        row.querySelector('.pur-item-total').textContent = rowTotal.toFixed(2);
        total += rowTotal;
    });
    const display = document.getElementById('purTotalDisplay');
    if (display) display.textContent = total.toFixed(2);
    return total;
}

function generatePurchaseInvNumber() {
    const input = document.getElementById('purNumber');
    if (input) input.value = 'PUR-' + String(purchaseInvoiceCounter + 1).padStart(4, '0');
}

function clearPurchaseForm() {
    document.getElementById('purSupplier').value = '';
    document.getElementById('purDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('purItemsBody').innerHTML = '';
    document.getElementById('purTotalDisplay').textContent = '0.00';
    addPurchaseItemRow();
    generatePurchaseInvNumber();
}

function savePurchaseInvoice() {
    const supplier = document.getElementById('purSupplier').value.trim();
    const date = document.getElementById('purDate').value;
    if (!date) { showToast('الرجاء اختيار التاريخ', 'error'); return; }

    const rows = document.querySelectorAll('#purItemsBody tr');
    if (rows.length === 0) { showToast('الرجاء إضافة مادة واحدة على الأقل', 'error'); return; }

    const items = [];
    let valid = true;
    let errorMsg = '';

    rows.forEach(row => {
        const name = row.querySelector('.pur-item-name').value.trim();
        if (!name) { valid = false; errorMsg = 'الرجاء إدخال اسم المادة لكل صف'; return; }
        const matIdx = itemsCatalog.findIndex(m => m.name.toLowerCase() === name.toLowerCase());
        if (matIdx === -1) { valid = false; errorMsg = `المادة "${name}" غير موجودة. أضفها أولاً من قسم المواد`; return; }
        const qty = parseFloat(row.querySelector('.pur-item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.pur-item-price').value) || 0;
        if (qty <= 0) { valid = false; errorMsg = 'الكمية يجب أن تكون أكبر من صفر'; return; }
        items.push({ materialIndex: matIdx, materialName: itemsCatalog[matIdx].name, qty, price, total: qty * price });
    });

    if (!valid || items.length === 0) { showToast(errorMsg || 'تأكد من صحة البيانات', 'error'); return; }

    const total = calcPurchaseInvoice();
    purchaseInvoiceCounter++;
    const invNumber = 'PUR-' + String(purchaseInvoiceCounter).padStart(4, '0');

    const invoice = {
        id: Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        number: invNumber, supplier, date, items, total,
        createdAt: new Date().toISOString()
    };
    purchaseInvoices.unshift(invoice);

    items.forEach(it => {
        const matIdx = itemsCatalog.findIndex(m => m.name === it.materialName);
        if (matIdx >= 0) {
            itemsCatalog[matIdx].purchasePrice = it.price;
            itemsCatalog[matIdx].stock = (itemsCatalog[matIdx].stock || 0) + it.qty;
        }
    });

    saveAll();
    renderPurchaseInvoices();
    renderMaterials();
    showToast('✅ تم حفظ فاتورة الشراء ' + invNumber);
    clearPurchaseForm();
}

function renderPurchaseInvoices() {
    const container = document.getElementById('purchaseInvoicesContainer');
    if (!container) return;

    if (purchaseInvoices.length === 0) {
        container.innerHTML = `<div class="empty-state"><div class="empty-icon">🛒</div><p>لا توجد فواتير شراء بعد</p></div>`;
        return;
    }

    let html = `<div style="overflow-x:auto;"><table class="data-table"><thead><tr>
        <th>الرقم</th><th>المورد</th><th>التاريخ</th><th>عدد المواد</th><th>الإجمالي</th><th>الإجراءات</th>
    </tr></thead><tbody>`;

    purchaseInvoices.forEach(inv => {
        html += `<tr>
            <td><strong>${inv.number}</strong></td>
            <td>${escHtml(inv.supplier || '-')}</td>
            <td>${formatDateDisplay(inv.date)}</td>
            <td>${inv.items.length}</td>
            <td><strong>${inv.total.toFixed(2)} $</strong></td>
            <td class="actions">
                <button class="btn btn-primary btn-xs" onclick="viewPurchaseInvoice('${inv.id}')">👁️ عرض</button>
                <button class="btn btn-danger btn-xs" onclick="deletePurchaseInvoice('${inv.id}')">🗑️ حذف</button>
            </td>
        </tr>`;
    });
    html += '</tbody></table></div>';
    container.innerHTML = html;
}

function viewPurchaseInvoice(id) {
    const inv = purchaseInvoices.find(i => i.id === id);
    if (!inv) { showToast('الفاتورة غير موجودة', 'error'); return; }

    let rows = '';
    inv.items.forEach(it => {
        rows += `<tr><td>${escHtml(it.materialName)}</td><td>${it.qty}</td><td>${it.price.toFixed(2)} $</td><td>${it.total.toFixed(2)} $</td></tr>`;
    });

    const html = `
        <h3 style="margin-bottom:15px;">🛒 فاتورة شراء ${inv.number}</h3>
        <p style="margin:5px 0;"><strong>المورد:</strong> ${escHtml(inv.supplier || '—')}</p>
        <p style="margin:5px 0;"><strong>التاريخ:</strong> ${formatDateDisplay(inv.date)}</p>
        <table class="data-table" style="margin-top:15px;">
            <thead><tr><th>المادة</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>
        <h3 style="margin-top:20px; text-align:left; color: var(--primary);">الإجمالي: ${inv.total.toFixed(2)} $</h3>
    `;

    document.getElementById('purchaseViewContent').innerHTML = html;
    document.getElementById('purchaseViewModal').classList.add('show');
}

function closePurchaseViewModal() {
    document.getElementById('purchaseViewModal').classList.remove('show');
}
document.getElementById('purchaseViewModal').addEventListener('click', function (e) {
    if (e.target === this) closePurchaseViewModal();
});

function deletePurchaseInvoice(id) {
    const inv = purchaseInvoices.find(i => i.id === id);
    if (!inv) { showToast('الفاتورة غير موجودة', 'error'); return; }
    if (!confirm(`هل أنت متأكد من حذف فاتورة الشراء ${inv.number}؟\nسيتم خصم الكميات من المخزون.`)) return;

    inv.items.forEach(it => {
        const matIdx = itemsCatalog.findIndex(m => m.name === it.materialName);
        if (matIdx >= 0) {
            itemsCatalog[matIdx].stock = Math.max(0, (itemsCatalog[matIdx].stock || 0) - it.qty);
        }
    });

    purchaseInvoices = purchaseInvoices.filter(i => i.id !== id);
    saveAll();
    renderPurchaseInvoices();
    renderMaterials();
    showToast('تم حذف فاتورة الشراء');
}

// ============================================================
// المصاريف
// ============================================================
function renderExpenses() {
    const container = document.getElementById('expensesContainer');
    if (!container) return;

    const search = (document.getElementById('expenseSearch')?.value || '').trim().toLowerCase();
    const filtered = search
        ? expenses.filter(e =>
            (e.name || '').toLowerCase().includes(search) ||
            (e.category || '').toLowerCase().includes(search) ||
            (e.notes || '').toLowerCase().includes(search))
        : expenses;

    const totalAll = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthTotal = expenses.filter(e => new Date(e.date) >= monthStart).reduce((s, e) => s + (e.amount || 0), 0);

    const byCategory = {};
    expenses.forEach(e => {
        const cat = e.category || 'عام';
        byCategory[cat] = (byCategory[cat] || 0) + (e.amount || 0);
    });
    const topCat = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];

    const statsContainer = document.getElementById('expensesStatsContainer');
    if (statsContainer) {
        statsContainer.innerHTML = `
            <div class="stat-card"><div class="stat-value">${totalAll.toFixed(2)} $</div><div class="stat-label">إجمالي المصاريف</div></div>
            <div class="stat-card"><div class="stat-value">${monthTotal.toFixed(2)} $</div><div class="stat-label">مصاريف هذا الشهر</div></div>
            <div class="stat-card"><div class="stat-value">${expenses.length}</div><div class="stat-label">عدد المصاريف</div></div>
            <div class="stat-card"><div class="stat-value">${topCat ? topCat[0] : '—'}</div><div class="stat-label">أكثر فئة مصاريف${topCat ? ` (${topCat[1].toFixed(2)} $)` : ''}</div></div>
        `;
    }

    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state">
            <div class="empty-icon">💸</div>
            <p>لا توجد مصاريف${search ? ' مطابقة للبحث' : ''}</p>
            ${!search ? '<button class="btn btn-primary" onclick="openExpenseModal()" style="margin-top:16px;">➕ إضافة مصروف</button>' : ''}
        </div>`;
        return;
    }

    const sorted = [...filtered].sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        if (dateB !== dateA) return dateB - dateA;
        const createdA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const createdB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return createdB - createdA;
    });

    let html = `<table class="data-table"><thead><tr>
        <th>#</th><th>اسم المصروف</th><th>الفئة</th><th>المبلغ</th><th>التاريخ</th><th>ملاحظات</th><th>الإجراءات</th>
    </tr></thead><tbody>`;

    sorted.forEach((e, idx) => {
        html += `<tr>
            <td>${idx + 1}</td>
            <td><strong>${escHtml(e.name)}</strong></td>
            <td><span class="badge badge-partial">${escHtml(e.category || 'عام')}</span></td>
            <td style="color:var(--danger); font-weight:700;">${(e.amount || 0).toFixed(2)} $</td>
            <td>${formatDateDisplay(e.date)}</td>
            <td>${escHtml(e.notes || '—')}</td>
            <td class="actions">
                <button class="btn btn-warning btn-xs" onclick="editExpense('${e.id}')">✏️ تعديل</button>
                <button class="btn btn-danger btn-xs" onclick="deleteExpense('${e.id}')">🗑️ حذف</button>
            </td>
        </tr>`;
    });
    html += '</tbody></table>';
    container.innerHTML = html;
}

function openExpenseModal(id) {
    const modal = document.getElementById('expenseModal');
    if (!modal) return;
    const title = document.getElementById('expenseModalTitle');
    const editId = document.getElementById('editExpenseId');
    const nameInput = document.getElementById('expName');
    const amountInput = document.getElementById('expAmount');
    const dateInput = document.getElementById('expDate');
    const categoryInput = document.getElementById('expCategory');
    const notesInput = document.getElementById('expNotes');

    if (id) {
        const exp = expenses.find(e => e.id === id);
        if (!exp) { showToast('المصروف غير موجود', 'error'); return; }
        title.textContent = 'تعديل المصروف';
        editId.value = id;
        nameInput.value = exp.name || '';
        amountInput.value = exp.amount || 0;
        dateInput.value = exp.date || new Date().toISOString().split('T')[0];
        categoryInput.value = exp.category || 'عام';
        notesInput.value = exp.notes || '';
    } else {
        title.textContent = 'إضافة مصروف جديد';
        editId.value = '';
        nameInput.value = '';
        amountInput.value = '';
        dateInput.value = new Date().toISOString().split('T')[0];
        categoryInput.value = 'عام';
        notesInput.value = '';
    }
    modal.classList.add('show');
    setTimeout(() => nameInput.focus(), 100);
}

function closeExpenseModal() {
    document.getElementById('expenseModal')?.classList.remove('show');
}

(function () {
    const modal = document.getElementById('expenseModal');
    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target === this) closeExpenseModal();
        });
    }
})();

function saveExpense() {
    const editId = document.getElementById('editExpenseId').value;
    const name = document.getElementById('expName').value.trim();
    const amount = parseFloat(document.getElementById('expAmount').value) || 0;
    const date = document.getElementById('expDate').value;
    const category = document.getElementById('expCategory').value;
    const notes = document.getElementById('expNotes').value.trim();

    if (!name) { showToast('الرجاء إدخال اسم المصروف', 'error'); return; }
    if (amount <= 0) { showToast('المبلغ يجب أن يكون أكبر من صفر', 'error'); return; }
    if (!date) { showToast('الرجاء اختيار التاريخ', 'error'); return; }

    if (editId) {
        const idx = expenses.findIndex(e => e.id === editId);
        if (idx === -1) { showToast('المصروف غير موجود', 'error'); return; }
        expenses[idx] = { ...expenses[idx], name, amount, date, category, notes };
        showToast('✅ تم تعديل المصروف');
    } else {
        expenses.push({
            id: Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
            name, amount, date, category, notes,
            createdAt: new Date().toISOString()
        });
        showToast('✅ تم إضافة المصروف');
    }
    saveAll();
    renderExpenses();
    closeExpenseModal();
}

function editExpense(id) { openExpenseModal(id); }

function deleteExpense(id) {
    const e = expenses.find(x => x.id === id);
    if (!e) { showToast('المصروف غير موجود', 'error'); return; }
    if (!confirm(`هل أنت متأكد من حذف المصروف "${e.name}"؟`)) return;
    expenses = expenses.filter(x => x.id !== id);
    saveAll();
    renderExpenses();
    showToast('تم حذف المصروف');
}

// ============================================================
// تقارير الأرباح
// ============================================================
function getReportDateRange(period) {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

    if (period === 'today') {
        return { from: todayStart, to: tomorrowStart, label: `اليوم — ${formatDateDisplay(todayStart.toISOString().split('T')[0])}` };
    }
    if (period === 'week') {
        const weekStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
        return { from: weekStart, to: tomorrowStart, label: `آخر 7 أيام (${formatDateDisplay(weekStart.toISOString().split('T')[0])} → ${formatDateDisplay(todayStart.toISOString().split('T')[0])})` };
    }
    if (period === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        return { from: monthStart, to: monthEnd, label: `هذا الشهر (${formatDateDisplay(monthStart.toISOString().split('T')[0])} → ${formatDateDisplay(todayStart.toISOString().split('T')[0])})` };
    }
    if (period === 'custom') {
        const fromVal = document.getElementById('reportFromDate').value;
        const toVal = document.getElementById('reportToDate').value;
        if (!fromVal || !toVal) return { from: todayStart, to: tomorrowStart, label: 'اليوم' };
        const fromDate = new Date(fromVal);
        const toDate = new Date(toVal);
        const toEnd = new Date(toDate.getTime() + 24 * 60 * 60 * 1000);
        return { from: fromDate, to: toEnd, label: `${formatDateDisplay(fromVal)} → ${formatDateDisplay(toVal)}` };
    }
    return { from: todayStart, to: tomorrowStart, label: 'اليوم' };
}

function calculateProfitReport(from, to) {
    const rangeInvoices = invoices.filter(inv => {
        const invDate = new Date(inv.date);
        return invDate >= from && invDate < to;
    });

    let totalSales = 0;
    let totalCOGS = 0;

    rangeInvoices.forEach(inv => {
        const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
        totalSales += net;
        if (inv.items) {
            inv.items.forEach(item => {
                let unitCost = item.costPrice;
                if (unitCost === undefined || unitCost === null) {
                    const mat = itemsCatalog.find(m => m.name.toLowerCase() === item.name.toLowerCase());
                    unitCost = mat ? (mat.purchasePrice || 0) : 0;
                }
                totalCOGS += unitCost * (item.qty || 0);
            });
        }
    });

    const rangeExpenses = expenses.filter(exp => {
        const expDate = new Date(exp.date);
        return expDate >= from && expDate < to;
    });

    const totalExpenses = rangeExpenses.reduce((s, e) => s + (e.amount || 0), 0);
    const grossProfit = totalSales - totalCOGS;
    const netProfit = grossProfit - totalExpenses;

    const itemsMap = {};
    rangeInvoices.forEach(inv => {
        inv.items?.forEach(item => {
            const key = (item.name || '').toLowerCase();
            if (!key) return;
            if (!itemsMap[key]) {
                let unitCost = item.costPrice;
                if (unitCost === undefined || unitCost === null) {
                    const mat = itemsCatalog.find(m => m.name.toLowerCase() === key);
                    unitCost = mat ? (mat.purchasePrice || 0) : 0;
                }
                itemsMap[key] = { name: item.name, qty: 0, revenue: 0, cost: 0, unitCost };
            }
            itemsMap[key].qty += item.qty || 0;
            itemsMap[key].revenue += item.total || 0;
            itemsMap[key].cost += (itemsMap[key].unitCost) * (item.qty || 0);
        });
    });
    const topItems = Object.values(itemsMap)
        .sort((a, b) => (b.revenue - b.cost) - (a.revenue - a.cost))
        .slice(0, 10);

    return {
        totalSales, totalCOGS, totalExpenses, grossProfit, netProfit,
        invoiceCount: rangeInvoices.length,
        expenseCount: rangeExpenses.length,
        invoices: rangeInvoices,
        expenses: rangeExpenses,
        topItems
    };
}

function renderReports() {
    const range = getReportDateRange(currentReportPeriod);
    const report = calculateProfitReport(range.from, range.to);

    const headerContainer = document.getElementById('reportHeaderContainer');
    if (headerContainer) {
        headerContainer.innerHTML = `
            <div class="form-card" style="background:var(--primary-light); border-right:4px solid var(--primary); padding:14px 20px;">
                <p style="margin:0; font-size:1rem; color:var(--primary-dark);">
                    <strong>📅 الفترة:</strong> ${range.label}
                </p>
            </div>
        `;
    }

    const netColor = report.netProfit >= 0 ? 'var(--success)' : 'var(--danger)';
    const netIcon = report.netProfit >= 0 ? '✅' : '⚠️';

    const statsContainer = document.getElementById('reportStatsContainer');
    if (statsContainer) {
        statsContainer.innerHTML = `
            <div class="stat-card"><div class="stat-value" style="color:var(--primary);">${report.totalSales.toFixed(2)} $</div><div class="stat-label">إجمالي المبيعات (${report.invoiceCount} فاتورة)</div></div>
            <div class="stat-card"><div class="stat-value" style="color:var(--warning);">${report.totalCOGS.toFixed(2)} $</div><div class="stat-label">تكلفة البضاعة المباعة</div></div>
            <div class="stat-card"><div class="stat-value" style="color:var(--danger);">${report.totalExpenses.toFixed(2)} $</div><div class="stat-label">إجمالي المصاريف (${report.expenseCount})</div></div>
            <div class="stat-card" style="background:${report.netProfit >= 0 ? '#e6f4ea' : '#fce8e6'};">
                <div class="stat-value" style="color:${netColor};">${netIcon} ${report.netProfit.toFixed(2)} $</div>
                <div class="stat-label">صافي الربح</div>
            </div>
        `;
    }

    const detailsContainer = document.getElementById('reportDetailsContainer');
    if (!detailsContainer) return;

    let html = '';
    html += `
        <div class="form-card" style="background:#f9fafb;">
            <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; font-size:1rem;">
                <p style="margin:0;"><strong>الربح الإجمالي (المبيعات − التكلفة):</strong> <span style="color:${report.grossProfit >= 0 ? 'var(--success)' : 'var(--danger)'}; font-weight:700;">${report.grossProfit.toFixed(2)} $</span></p>
                <p style="margin:0;"><strong>هامش الربح:</strong> <span style="color:var(--primary); font-weight:700;">${report.totalSales > 0 ? ((report.netProfit / report.totalSales) * 100).toFixed(1) : 0}%</span></p>
            </div>
        </div>
    `;

    if (report.topItems.length > 0) {
        html += `<div class="form-card"><h3 style="margin-bottom:16px;">🏆 الأصناف الأكثر مبيعاً</h3>
            <div style="overflow-x:auto;"><table class="data-table"><thead><tr>
                <th>#</th><th>الصنف</th><th>الكمية المباعة</th><th>الإيراد</th><th>التكلفة</th><th>الربح</th>
            </tr></thead><tbody>`;
        report.topItems.forEach((it, idx) => {
            const profit = it.revenue - it.cost;
            const color = profit >= 0 ? 'var(--success)' : 'var(--danger)';
            html += `<tr>
                <td>${idx + 1}</td><td><strong>${escHtml(it.name)}</strong></td>
                <td>${it.qty}</td><td>${it.revenue.toFixed(2)} $</td>
                <td>${it.cost.toFixed(2)} $</td>
                <td style="color:${color}; font-weight:700;">${profit.toFixed(2)} $</td>
            </tr>`;
        });
        html += `</tbody></table></div></div>`;
    }

    if (report.invoices.length > 0) {
        html += `<div class="form-card"><h3 style="margin-bottom:16px;">📋 الفواتير (${report.invoices.length})</h3>
            <div style="overflow-x:auto;"><table class="data-table"><thead><tr>
                <th>الرقم</th><th>العميل</th><th>التاريخ</th><th>الصافي</th>
            </tr></thead><tbody>`;
        const sortedInvoices = [...report.invoices].sort((a, b) => new Date(a.date) - new Date(b.date));
        sortedInvoices.forEach(inv => {
            const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
            html += `<tr>
                <td><strong>${inv.number}</strong></td>
                <td>${escHtml(inv.customer)}</td>
                <td>${formatDateDisplay(inv.date)}</td>
                <td>${net.toFixed(2)} $</td>
            </tr>`;
        });
        html += `</tbody></table></div></div>`;
    }

    if (report.expenses.length > 0) {
        html += `<div class="form-card"><h3 style="margin-bottom:16px;">💸 المصاريف (${report.expenses.length})</h3>
            <div style="overflow-x:auto;"><table class="data-table"><thead><tr>
                <th>#</th><th>اسم المصروف</th><th>الفئة</th><th>المبلغ</th><th>التاريخ</th>
            </tr></thead><tbody>`;
        const sortedExp = [...report.expenses].sort((a, b) => new Date(a.date) - new Date(b.date));
        sortedExp.forEach((e, idx) => {
            html += `<tr>
                <td>${idx + 1}</td>
                <td>${escHtml(e.name)}</td>
                <td><span class="badge badge-partial">${escHtml(e.category || 'عام')}</span></td>
                <td style="color:var(--danger); font-weight:700;">${(e.amount || 0).toFixed(2)} $</td>
                <td>${formatDateDisplay(e.date)}</td>
            </tr>`;
        });
        html += `</tbody></table></div></div>`;
    }

    if (report.invoiceCount === 0 && report.expenseCount === 0) {
        html = `<div class="empty-state"><div class="empty-icon">📊</div><p>لا توجد بيانات في هذه الفترة</p></div>`;
    }

    detailsContainer.innerHTML = html;
}

function printReport() {
    const range = getReportDateRange(currentReportPeriod);
    const report = calculateProfitReport(range.from, range.to);

    const now = new Date();
    const today = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    const netColor = report.netProfit >= 0 ? '#0f9d58' : '#d93025';

    let topItemsRows = '';
    report.topItems.forEach((it, idx) => {
        const profit = it.revenue - it.cost;
        const color = profit >= 0 ? '#0f9d58' : '#d93025';
        topItemsRows += `<tr>
            <td>${idx + 1}</td><td>${escHtml(it.name)}</td><td>${it.qty}</td>
            <td>${it.revenue.toFixed(2)} $</td><td>${it.cost.toFixed(2)} $</td>
            <td style="color:${color}; font-weight:700;">${profit.toFixed(2)} $</td>
        </tr>`;
    });

    const html = `
        <div class="invoice-template" style="font-size:1rem;">
            <div style="text-align:center; border-bottom:3px solid #0D47A1; padding-bottom:15px; margin-bottom:15px;">
                <h2 style="color:#5a0000; font-size:1.8rem; font-weight:900; margin:0 0 4px 0;-webkit-text-stroke:0.3px #5a0000;">سعيد ستندر</h2>
                <p style="font-size:0.95rem; color:#000; margin:2px 0; font-weight:900;-webkit-text-stroke:0.15px #000;">للصناعة والتجارة</p>
                <p style="font-size:0.85rem; color:#000; margin:2px 0; font-weight:900;-webkit-text-stroke:0.15px #000;" dir="ltr">${SVG_PHONE}0940888950</p>
            </div>
            <div style="text-align:center; background:#e8f0fe; padding:12px; border-radius:8px; margin-bottom:15px; border:1.5px solid #0D47A1;">
                <h2 style="margin:0; color:#000; font-size:1.5rem; font-weight:900;-webkit-text-stroke:0.2px #000;">📊 تقرير الأرباح</h2>
                <p style="margin:5px 0 0 0; font-size:0.95rem; color:#000; font-weight:700;">${range.label}</p>
            </div>
            <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:10px; margin-bottom:20px;">
                <div style="background:#e8f0fe; padding:12px; border-radius:8px; border:1.5px solid #0D47A1;">
                    <div style="font-size:0.85rem; color:#000; font-weight:700;">إجمالي المبيعات</div>
                    <div style="font-size:1.2rem; font-weight:900; color:#000;-webkit-text-stroke:0.15px #000;">${report.totalSales.toFixed(2)} $</div>
                </div>
                <div style="background:#fef7e0; padding:12px; border-radius:8px; border:1.5px solid #b8860b;">
                    <div style="font-size:0.85rem; color:#000; font-weight:700;">تكلفة البضاعة المباعة</div>
                    <div style="font-size:1.2rem; font-weight:900; color:#000;-webkit-text-stroke:0.15px #000;">${report.totalCOGS.toFixed(2)} $</div>
                </div>
                <div style="background:#fce8e6; padding:12px; border-radius:8px; border:1.5px solid #8B0000;">
                    <div style="font-size:0.85rem; color:#000; font-weight:700;">إجمالي المصاريف</div>
                    <div style="font-size:1.2rem; font-weight:900; color:#000;-webkit-text-stroke:0.15px #000;">${report.totalExpenses.toFixed(2)} $</div>
                </div>
                <div style="background:#e6f4ea; padding:12px; border-radius:8px; border:1.5px solid #0f5132;">
                    <div style="font-size:0.85rem; color:#000; font-weight:700;">صافي الربح</div>
                    <div style="font-size:1.2rem; font-weight:900; color:${netColor};-webkit-text-stroke:0.15px ${netColor};">${report.netProfit.toFixed(2)} $</div>
                </div>
            </div>
            ${report.topItems.length > 0 ? `
            <h3 style="color:#000; margin:20px 0 10px 0; font-size:1.1rem; border-right:4px solid #0a3578; padding-right:8px; font-weight:900;-webkit-text-stroke:0.15px #000;">🏆 الأصناف الأكثر مبيعاً</h3>
            <table style="width:100%; border-collapse:collapse; font-size:0.85rem; margin-bottom:20px; border:1.5px solid #000;">
                <thead><tr style="background:#5a7ba6;">
                    <th style="padding:8px; border:1.5px solid #000; color:#fff; font-weight:900;">#</th>
                    <th style="padding:8px; border:1.5px solid #000; color:#fff; font-weight:900;">الصنف</th>
                    <th style="padding:8px; border:1.5px solid #000; color:#fff; font-weight:900;">الكمية</th>
                    <th style="padding:8px; border:1.5px solid #000; color:#fff; font-weight:900;">الإيراد</th>
                    <th style="padding:8px; border:1.5px solid #000; color:#fff; font-weight:900;">التكلفة</th>
                    <th style="padding:8px; border:1.5px solid #000; color:#fff; font-weight:900;">الربح</th>
                </tr></thead>
                <tbody>${topItemsRows}</tbody>
            </table>` : ''}
            <div style="margin-top:30px; padding-top:15px; border-top:1.5px solid #000; text-align:center; color:#000; font-size:0.8rem; font-weight:900;">
                <p style="margin:4px 0;-webkit-text-stroke:0.15px #000;">تقرير صادر إلكترونياً بتاريخ ${today}</p>
            </div>
        </div>
        <div class="invoice-actions" style="display:flex; justify-content:center; gap:16px; margin-top:20px; flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="window.print()">🖨️ طباعة</button>
            <button class="btn btn-success" onclick="saveReportPDF()">💾 حفظ PDF</button>
            <button class="btn btn-outline" onclick="closePrint()">✕ إغلاق</button>
        </div>
    `;

    document.getElementById('printInvoiceContent').innerHTML = html;
    document.getElementById('printArea').classList.add('show');
}

async function saveReportPDF() {
    try {
        showToast('⏳ جاري إنشاء التقرير PDF...', 'success');
        const blob = await generatePDFBlob('تقرير_أرباح_' + new Date().toISOString().slice(0, 10));
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `تقرير_أرباح_${new Date().toISOString().slice(0, 10)}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('✅ تم حفظ التقرير');
    } catch (err) {
        showToast('❌ فشل إنشاء التقرير', 'error');
        console.error(err);
    }
}

document.querySelectorAll('.report-tab').forEach(tab => {
    tab.addEventListener('click', function () {
        document.querySelectorAll('.report-tab').forEach(t => {
            t.classList.remove('active', 'btn-primary');
            t.classList.add('btn-outline');
        });
        this.classList.remove('btn-outline');
        this.classList.add('active', 'btn-primary');
        currentReportPeriod = this.dataset.period;

        if (currentReportPeriod === 'custom') {
            document.getElementById('customDateRange').style.display = 'block';
            const from = document.getElementById('reportFromDate');
            const to = document.getElementById('reportToDate');
            if (!from.value) from.value = new Date().toISOString().split('T')[0];
            if (!to.value) to.value = new Date().toISOString().split('T')[0];
        } else {
            document.getElementById('customDateRange').style.display = 'none';
        }
        renderReports();
    });
});

// ============================================================
// النسخ الاحتياطي
// ============================================================
function exportBackup() {
    const backup = {
        invoices, customers, invoiceCounter, paymentsLog, itemsCatalog,
        purchaseInvoices, purchaseInvoiceCounter, expenses,
        exportedAt: new Date().toISOString()
    };
    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('✅ تم إنشاء النسخة الاحتياطية بنجاح');
}

function importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const data = JSON.parse(e.target.result);
            if (!data.invoices || !Array.isArray(data.invoices)) throw new Error('ملف غير صالح');
            invoices = data.invoices || [];
            customers = data.customers || [];
            invoiceCounter = data.invoiceCounter || 0;
            paymentsLog = data.paymentsLog || [];
            itemsCatalog = data.itemsCatalog || [];
            itemsCatalog = itemsCatalog.map(item => ({
                name: item.name || '',
                price: item.price !== undefined ? item.price : (item.sellingPrice || 0),
                purchasePrice: item.purchasePrice !== undefined ? item.purchasePrice : 0,
                sellingPrice: item.sellingPrice !== undefined ? item.sellingPrice : (item.price || 0),
                stock: item.stock !== undefined ? item.stock : 0
            }));
            purchaseInvoices = data.purchaseInvoices || [];
            purchaseInvoiceCounter = data.purchaseInvoiceCounter || 0;
            expenses = data.expenses || [];
            saveAll();
            renderInvoices();
            renderCustomers();
            renderMaterials();
            renderPurchaseInvoices();
            renderExpenses();
            updateCustomerList();
            updateHeaderTotal();
            showToast('✅ تم استيراد البيانات بنجاح');
        } catch (err) {
            showToast('❌ فشل استيراد البيانات: الملف غير صالح', 'error');
            console.error(err);
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function deleteAllData() {
    document.getElementById('deleteConfirmModal').classList.add('show');
}

function closeDeleteConfirmModal() {
    document.getElementById('deleteConfirmModal').classList.remove('show');
}
document.getElementById('deleteConfirmModal').addEventListener('click', function (e) {
    if (e.target === this) closeDeleteConfirmModal();
});

function executeDeleteAllData() {
    if (!confirm('هل أنت متأكد تماماً؟ هذه آخر فرصة للتراجع.')) return;
    invoices = [];
    customers = [];
    invoiceCounter = 0;
    paymentsLog = [];
    itemsCatalog = [];
    purchaseInvoices = [];
    purchaseInvoiceCounter = 0;
    expenses = [];
    saveAll();
    renderInvoices();
    renderCustomers();
    renderMaterials();
    renderPurchaseInvoices();
    renderExpenses();
    updateCustomerList();
    updateHeaderTotal();
    closeDeleteConfirmModal();
    showToast('✅ تم حذف جميع البيانات بنجاح');
}

// ============================================================
// أدوات مساعدة
// ============================================================
function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function updateCustomerList() {
    const datalist = document.getElementById('customerList');
    const names = [...new Set(customers.map(c => c.name))];
    invoices.forEach(inv => {
        if (!names.includes(inv.customer)) names.push(inv.customer);
    });
    datalist.innerHTML = names.map(n => `<option value="${escHtml(n)}">`).join('');
}

function updateHeaderTotal() {
    const total = invoices.reduce((sum, inv) => {
        const net = inv.netTotal !== undefined ? inv.netTotal : (inv.subtotal - (inv.discountValue || 0));
        return sum + net;
    }, 0);
    document.getElementById('headerTotalSales').textContent = total.toFixed(2);
}

// ============================================================
// تبديل الثيم
// ============================================================
function toggleTheme() {
    try {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
        showToast(
            newTheme === 'dark' ? '🌙 تم تفعيل الوضع الليلي' : '☀️ تم تفعيل الوضع النهاري',
            'success'
        );
    } catch (e) {
        console.error('❌ فشل تبديل الثيم:', e);
    }
}

function updateThemeIcon(theme) {
    const icons = document.querySelectorAll('.theme-icon');
    icons.forEach(icon => {
        icon.textContent = theme === 'dark' ? '☀️' : '🌙';
        icon.setAttribute('title', theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي');
    });
}

(function syncThemeIconOnLoad() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const applyIcon = () => updateThemeIcon(savedTheme);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyIcon);
    } else {
        applyIcon();
    }
})();

// ============================================================
// بدء التشغيل
// ============================================================
async function init() {
    await loadAllData();

    itemsCatalog = (itemsCatalog || []).map(item => ({
        name: item.name || '',
        price: item.price !== undefined ? item.price : (item.sellingPrice || 0),
        purchasePrice: item.purchasePrice !== undefined ? item.purchasePrice : 0,
        sellingPrice: item.sellingPrice !== undefined ? item.sellingPrice : (item.price || 0),
        stock: item.stock !== undefined ? item.stock : 0
    }));

    if (navigator.onLine && localStorage.getItem('pendingSync') === 'true') {
        await syncToFirebase();
    }

    logoBase64 = await loadLogoAsBase64();
    showSplash(logoBase64);

    document.getElementById('invDate').value = new Date().toISOString().split('T')[0];
    addItemRow();
    generateInvNumber();

    document.getElementById('purDate').value = new Date().toISOString().split('T')[0];
    generatePurchaseInvNumber();

    document.getElementById('expDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('reportFromDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('reportToDate').value = new Date().toISOString().split('T')[0];

    updateCustomerList();
    renderInvoices();
    renderCustomers();
    renderMaterials();
    renderPurchaseInvoices();
    renderExpenses();
    renderReports();
    updateHeaderTotal();
    document.getElementById('paymentStatus').value = 'دين كامل';
    document.getElementById('paymentInput').disabled = true;
    calcInvoice();

    updatePasswordSection();
}
init();

console.log('%c✅ APP.JS v4.3 — Loaded successfully (تعديل/حذف الدفعات جاهز)', 'color:#10b981;font-weight:900;font-size:14px;');
