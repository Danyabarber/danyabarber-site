const SUPABASE_URL = 'https://vnwnkklqrmhpciectxbz.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZud25ra2xxcm1ocGNpZWN0eGJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTA1ODYsImV4cCI6MjExMjQ4NjU4Nn0.tjx77NhXZJu6ZV6J2XeHle5d7ZdMrfcLONnPeVhngbg';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const ADMIN_PASSWORD = "danya2026"; 

// Прайс-лист для расчета выручки
const SERVICE_PRICES = {
    'Взрослая стрижка': 40, 'Удлиненная стрижка': 50, 'Удлинённая стрижка (более 7см)': 50,
    'Удлинённая стрижка ( более 7 см )': 50, 'Детская стрижка': 35, 'Детская стрижка (от 6 до 10 лет)': 35,
    'Детская стрижка (до 10 лет)': 35, 'Под 1-2 насадки': 25, 'Под 1-2 насадки(полубокс)': 25,
    'Друг+Друг': 75, 'Друг + Друг': 75
};

let allBookings = []; 
let allClients = []; // Массив для хранения уникальных клиентов

// Вход
document.getElementById('loginBtn').addEventListener('click', function() {
    const pass = document.getElementById('passwordInput').value;
    if (pass === ADMIN_PASSWORD) {
        document.getElementById('loginScreen').style.display = 'none';
        document.getElementById('adminContent').style.display = 'block';
        loadBookings();
    } else {
        document.getElementById('loginError').style.display = 'block';
    }
});

// Переключение вкладок
window.switchTab = function(tab) {
    document.getElementById('sectionBookings').style.display = tab === 'bookings' ? 'block' : 'none';
    document.getElementById('sectionClients').style.display = tab === 'clients' ? 'block' : 'none';
    
    document.getElementById('tabBookings').classList.toggle('active', tab === 'bookings');
    document.getElementById('tabClients').classList.toggle('active', tab === 'clients');
}

// Загрузка заявок
async function loadBookings() {
    try {
        const { data, error } = await db
            .from('bookings')
            .select('*')
            .order('date', { ascending: false })
            .order('time', { ascending: true }); 

        if (error) throw error;

        allBookings = data;
        calculateStats(); 
        renderCards();    
        buildClientBase(); // Собираем базу клиентов

    } catch (error) {
        console.error('Ошибка:', error);
        document.getElementById('loading').innerHTML = `<span style="color: #ff4444;">Ошибка: ${error.message}</span>`;
    }
}

// --- СБОРКА БАЗЫ КЛИЕНТОВ (CRM) ---
function buildClientBase() {
    const clientMap = {};

    allBookings.forEach(b => {
        // Пропускаем блокировки и записи без телефона
        if (b.name === 'ЗАБЛОКИРОВАНО' || !b.phone) return;

        const phone = b.phone.trim();
        const price = SERVICE_PRICES[b.service] || 40;

        if (!clientMap[phone]) {
            clientMap[phone] = {
                name: b.name,
                phone: phone,
                visits: 0,
                totalSpent: 0,
                lastVisit: b.date
            };
        }

        // Добавляем статистику
        clientMap[phone].visits += 1;
        clientMap[phone].totalSpent += price;
        
        // Обновляем последнее посещение, если эта дата новее
        if (b.date > clientMap[phone].lastVisit) {
            clientMap[phone].lastVisit = b.date;
            clientMap[phone].name = b.name; // Берем самое актуальное имя
        }
    });

    // Превращаем объект в массив и сортируем по последнему визиту (сначала недавние)
    allClients = Object.values(clientMap).sort((a, b) => new Date(b.lastVisit) - new Date(a.lastVisit));
    
    renderClients(allClients);
}

// --- ОТРИСОВКА КЛИЕНТОВ ---
function renderClients(clientsToRender) {
    const list = document.getElementById('clientsList');
    list.innerHTML = '';

    if (clientsToRender.length === 0) {
        list.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 40px 0;">Ничего не найдено</div>';
        return;
    }

    clientsToRender.forEach(client => {
        const card = document.createElement('div');
        card.style.background = 'var(--card-bg)';
        card.style.padding = '20px';
        card.style.borderRadius = '16px';
        card.style.border = '1px solid var(--border)';
        card.style.display = 'flex';
        card.style.justifyContent = 'space-between';
        card.style.alignItems = 'center';

        // Форматируем дату последнего визита
        let formattedDate = client.lastVisit;
        if (client.lastVisit && client.lastVisit.includes('-')) {
            const parts = client.lastVisit.split('-');
            formattedDate = `${parts[2]}.${parts[1]}.${parts[0]}`;
        }

        // Определяем "VIP" статус (если больше 5 визитов)
        const isVip = client.visits >= 5;

        card.innerHTML = `
            <div>
                <h3 style="font-size: 16px; font-weight: 700; margin-bottom: 4px; display: flex; align-items: center; gap: 8px;">
                    ${client.name} 
                    ${isVip ? '<i class="fa-solid fa-crown" style="color: #ffd700; font-size: 12px;" title="VIP Клиент"></i>' : ''}
                </h3>
                <a href="tel:${client.phone}" style="color: var(--text-muted); text-decoration: none; font-size: 13px;">
                    ${client.phone}
                </a>
            </div>
            <div style="text-align: right;">
                <div style="font-size: 14px; font-weight: 800; color: var(--accent);">${client.totalSpent} BYN</div>
                <div style="font-size: 12px; color: var(--text-muted); font-weight: 600;">${client.visits} визитов</div>
                <div style="font-size: 11px; color: #555; margin-top: 4px;">Был: ${formattedDate}</div>
            </div>
        `;
        list.appendChild(card);
    });
}

// --- ПОИСК ПО КЛИЕНТАМ ---
document.getElementById('clientSearch').addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = allClients.filter(c => 
        c.name.toLowerCase().includes(query) || 
        c.phone.includes(query)
    );
    renderClients(filtered);
});


// --- СТАТИСТИКА (Выручка, Записи на сегодня) ---
function calculateStats() {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    let monthRevenue = 0;
    let monthCount = 0;

    allBookings.forEach(b => {
        if (b.name === 'ЗАБЛОКИРОВАНО' || b.status === 'Отменена') return;
        if (b.date) {
            const bDate = new Date(b.date);
            if (bDate.getMonth() === currentMonth && bDate.getFullYear() === currentYear) {
                monthCount++;
                monthRevenue += SERVICE_PRICES[b.service] || 40; 
            }
        }
    });

    const avgCheck = monthCount > 0 ? Math.round(monthRevenue / monthCount) : 0;
    document.getElementById('statRevenue').textContent = `${monthRevenue} BYN`;
    document.getElementById('statCount').textContent = monthCount;
    document.getElementById('statAvg').textContent = `${avgCheck} BYN`;

    const todayStr = new Date().toISOString().split('T')[0];
    const todayBookings = allBookings.filter(b => b.date === todayStr && b.name !== 'ЗАБЛОКИРОВАНО' && b.status !== 'Отменена');
    document.getElementById('todayCount').textContent = todayBookings.length;
}


// --- ОТРИСОВКА ЗАЯВОК (ОСТАЕТСЯ БЕЗ ИЗМЕНЕНИЙ) ---
function renderCards() {
    const list = document.getElementById('bookingsList');
    const hideCompleted = document.getElementById('hideCompleted').checked;
    document.getElementById('loading').style.display = 'none';
    list.innerHTML = '';

    let filteredData = allBookings;
    if (hideCompleted) {
        filteredData = allBookings.filter(b => b.status !== 'Выполнена' && b.status !== 'Подтверждена');
    }

    if (filteredData.length === 0) {
        list.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 40px 0;">Заявок пока нет</div>';
        return;
    }

    filteredData.forEach(booking => {
        const isDone = booking.status === 'Выполнена';
        const isConfirmed = booking.status === 'Подтверждена';
        const isBlocked = booking.name === 'ЗАБЛОКИРОВАНО';
        
        const card = document.createElement('div');
        card.style.background = 'var(--card-bg)';
        card.style.padding = '20px';
        card.style.borderRadius = '16px';
        card.style.border = isDone ? '1px solid #4caf50' : (isConfirmed ? '1px solid #2AABEE' : (isBlocked ? '1px dashed #555' : '1px solid var(--border)'));
        card.style.opacity = isDone ? '0.6' : '1';

        let formattedDate = booking.date;
        if (booking.date && booking.date.includes('-')) {
            const parts = booking.date.split('-');
            formattedDate = `${parts[2]}.${parts[1]}.${parts[0]}`;
        }

        if (isBlocked) {
            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h3 style="font-size: 16px; font-weight: 700; color: #888; margin-bottom: 4px;"><i class="fa-solid fa-lock"></i> Время закрыто</h3>
                        <div style="font-size: 14px; color: var(--text-muted);">${formattedDate} в ${booking.time}</div>
                    </div>
                    <button onclick="deleteBooking(${booking.id})" style="padding: 12px 16px; border-radius: 10px; border: none; background: rgba(255, 68, 68, 0.1); color: #ff4444; cursor: pointer;">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;
        } else {
            let statusBadge = '';
            if (isConfirmed) statusBadge = '<span style="background: rgba(42, 171, 238, 0.1); color: #2AABEE; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 700; margin-left: 8px;"><i class="fa-solid fa-check"></i> Подтверждена</span>';
            if (isDone) statusBadge = '<span style="background: rgba(76, 175, 80, 0.1); color: #4caf50; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 700; margin-left: 8px;">Выполнена</span>';

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                    <div>
                        <h3 style="font-size: 18px; font-weight: 700; margin-bottom: 4px; display: flex; align-items: center;">
                            ${booking.name || 'Без имени'} ${statusBadge}
                        </h3>
                        <a href="tel:${booking.phone}" style="color: var(--accent); text-decoration: none; font-size: 14px; font-weight: 600;">
                            <i class="fa-solid fa-phone" style="font-size: 12px; margin-right: 4px;"></i>${booking.phone || ''}
                        </a>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 15px; font-weight: 800; color: ${isDone ? '#4caf50' : 'var(--text-main)'};">${formattedDate}</div>
                        <div style="font-size: 13px; color: var(--text-muted); font-weight: 600;">${booking.time || ''}</div>
                    </div>
                </div>
                
                <div style="font-size: 14px; color: var(--text-muted); margin-bottom: 16px; background: var(--bg-color); padding: 10px 12px; border-radius: 8px;">
                    <i class="fa-solid fa-scissors" style="margin-right: 6px;"></i> ${booking.service || ''}
                </div>

                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                    <button onclick="toggleStatus(${booking.id}, '${booking.status}')" style="flex: 1; padding: 12px; border-radius: 10px; border: none; font-weight: 700; font-family: 'Manrope', sans-serif; font-size: 13px; cursor: pointer; background: ${isDone ? 'var(--border)' : '#4caf50'}; color: white; min-width: 120px;">
                        ${isDone ? 'Вернуть' : 'Завершить'}
                    </button>
                    
                    ${!isDone ? `
                    <button onclick="sendConfirmation(${booking.id}, '${booking.name.split(' ')[0]}', '${formattedDate}', '${booking.time}')" style="flex: 1; padding: 12px; border-radius: 10px; border: none; font-weight: 700; font-family: 'Manrope', sans-serif; font-size: 13px; cursor: pointer; background: #2AABEE; color: white; min-width: 120px;">
                        <i class="fa-solid fa-paper-plane"></i> Отправить
                    </button>
                    ` : ''}

                    <button onclick="deleteBooking(${booking.id})" style="padding: 12px 16px; border-radius: 10px; border: none; background: rgba(255, 68, 68, 0.1); color: #ff4444; cursor: pointer; font-size: 14px;">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;
        }
        list.appendChild(card);
    });
}

document.getElementById('hideCompleted').addEventListener('change', renderCards);

window.toggleStatus = async function(id, currentStatus) {
    const newStatus = currentStatus === 'Выполнена' ? 'Новая' : 'Выполнена';
    const { error } = await db.from('bookings').update({ status: newStatus }).eq('id', id);
    if (!error) loadBookings();
    else alert('Ошибка при обновлении статуса');
}

window.deleteBooking = async function(id) {
    if (!confirm('Точно удалить эту запись?')) return;
    const { error } = await db.from('bookings').delete().eq('id', id);
    if (!error) loadBookings();
    else alert('Ошибка при удалении');
}

window.sendConfirmation = function(id, name, date, time) {
    const link = `${window.location.origin}/confirm.html?id=${id}`;
    const text = `Привет, ${name}! Подтвердите, пожалуйста, вашу запись в DanyaBarber на ${date} в ${time}.\n\nСсылка для подтверждения: ${link}`;

    if (navigator.share) {
        navigator.share({ title: 'Подтверждение записи', text: text }).catch(console.error);
    } else {
        navigator.clipboard.writeText(text).then(() => {
            alert('Текст с ссылкой скопирован! Можешь вставить его в Telegram или Viber.');
        }).catch(err => alert('Не удалось скопировать. Вот текст:\n\n' + text));
    }
}

window.openBlockModal = function() {
    document.getElementById('blockModal').style.display = 'flex';
    document.getElementById('blockDate').value = new Date().toISOString().split('T')[0];
}

window.closeBlockModal = function() {
    document.getElementById('blockModal').style.display = 'none';
}

window.saveBlock = async function() {
    const date = document.getElementById('blockDate').value;
    const time = document.getElementById('blockTime').value;
    if (!date || !time) return alert('Заполните дату и время');

    const blockData = { name: 'ЗАБЛОКИРОВАНО', phone: '', service: 'Личное время', date: date, time: time, status: 'Новая' };

    try {
        const { error } = await db.from('bookings').insert([blockData]);
        if (error) throw error;
        alert('Время закрыто!');
        closeBlockModal();
        loadBookings(); 
    } catch (error) {
        alert('Ошибка при блокировке');
    }
}
// --- ВЫГРУЗКА В EXCEL ---
window.exportToExcel = function() {
    if (allBookings.length === 0) {
        alert('Нет данных для выгрузки.');
        return;
    }

    // Превращаем данные из базы в правильный формат для Excel
    const dataForExcel = allBookings.map(b => {
        return {
            "Дата": b.date,
            "Время": b.time,
            "Клиент": b.name,
            "Телефон": b.phone,
            "Услуга": b.service,
            "Статус": b.status
        };
    });

    // Создаем новую книгу Excel
    const ws = XLSX.utils.json_to_sheet(dataForExcel);
    
    // Делаем колонки пошире
    ws['!cols'] = [
        { wch: 12 }, // Дата
        { wch: 8 },  // Время
        { wch: 20 }, // Клиент
        { wch: 15 }, // Телефон
        { wch: 30 }, // Услуга
        { wch: 15 }  // Статус
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Записи");

    // Скачиваем файл
    const today = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `DanyaBarber_Отчет_${today}.xlsx`);
}