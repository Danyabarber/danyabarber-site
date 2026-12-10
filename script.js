// --- НАСТРОЙКА ---
const SUPABASE_URL = 'https://vnwnkklqrmhpciectxbz.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZud25ra2xxcm1ocGNpZWN0eGJ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTA1ODYsImV4cCI6MjExMjQ4NjU4Nn0.tjx77NhXZJu6ZV6J2XeHle5d7ZdMrfcLONnPeVhngbg';
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const TG_TOKEN = '9192528196:AAFA8Oe_24ji2xfthM6DgfNFgNOPbNKEBWo'; 
const TG_CHAT_ID = '776838115';

// --- ПЕРЕМЕННЫЕ ---
let currentDate = new Date();
let selectedDateStr = ""; 
let selectedTimeStr = "";
let currentStep = 1;
let monthBookings = []; 

const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];

// --- УПРАВЛЕНИЕ ОКНОМ ---
function openBooking() {
    document.getElementById('bookingScreen').classList.add('open');
    loadMonthData(currentDate.getFullYear(), currentDate.getMonth());
}

function closeBooking() {
    if (currentStep === 2) {
        goToStep1();
    } else {
        document.getElementById('bookingScreen').classList.remove('open');
    }
}

function goToStep1() {
    currentStep = 1;
    document.getElementById('step2').style.display = 'none';
    document.getElementById('step1').style.display = 'block';
    document.getElementById('headerTitle').textContent = 'Новая запись';
    document.getElementById('mainActionBtn').textContent = 'Продолжить';
}

// --- ЗАГРУЗКА ЗАПИСЕЙ НА МЕСЯЦ ---
async function loadMonthData(year, month) {
    const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const endDate = `${year}-${String(month + 1).padStart(2, '0')}-${lastDay}`;

    try {
        const { data, error } = await db
            .from('bookings')
            .select('date, time')
            .gte('date', startDate)
            .lte('date', endDate)
            .neq('status', 'Отменена'); 

        if (error) throw error;
        monthBookings = data || [];
        
        // Если дата уже выбрана, обновляем слоты
        if (selectedDateStr) checkAvailability(selectedDateStr);
        
    } catch (error) {
        console.error('Ошибка загрузки месяца:', error);
    }
}

// --- ФИЛЬТРАЦИЯ И СКРЫТИЕ ЗАНЯТЫХ ---
function checkAvailability(dateStr) {
    const timeSlots = document.querySelectorAll('.time-slot');
    selectedTimeStr = ""; // Сбрасываем выбор времени при смене даты

    // Получаем текущий активный фильтр (Утро/День/Вечер)
    const activeFilterBtn = document.querySelector('.filter-btn.active');
    const currentFilter = activeFilterBtn ? activeFilterBtn.getAttribute('data-filter') : 'morning';

    // Получаем список занятых слотов на этот день
    const bookedTimes = monthBookings
        .filter(b => b.date === dateStr)
        .map(b => b.time);

    timeSlots.forEach(slot => {
        slot.classList.remove('active'); // Снимаем выделение
        const slotTime = slot.getAttribute('data-time');
        const slotPeriod = slot.getAttribute('data-period');

        const isBooked = bookedTimes.includes(slotTime);
        const isVisibleByFilter = (slotPeriod === currentFilter);

        // Показываем слот ТОЛЬКО если он не занят И соответствует фильтру
        if (!isBooked && isVisibleByFilter) {
            slot.style.display = 'block';
        } else {
            slot.style.display = 'none';
        }
    });
}

// --- КАЛЕНДАРЬ ---
function renderCalendar(date) {
    const year = date.getFullYear();
    const month = date.getMonth();
    document.getElementById('monthYearDisplay').textContent = `${monthNames[month]} ${year}`;

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const totalDays = lastDay.getDate();
    let startDayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; 

    const daysGrid = document.getElementById('daysGrid');
    daysGrid.innerHTML = ''; 

    for (let i = 0; i < startDayOfWeek; i++) {
        daysGrid.appendChild(document.createElement('div'));
    }

    for (let i = 1; i <= totalDays; i++) {
        const dayDiv = document.createElement('span');
        dayDiv.className = 'day';
        dayDiv.textContent = i;
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        
        // Добавляем желтую точку, если на день есть записи
        const hasBookings = monthBookings.some(b => b.date === dateStr);
        if (hasBookings) {
            dayDiv.style.borderBottom = '2px solid #ffd700';
        }

        if (dateStr === selectedDateStr) dayDiv.classList.add('active');

        dayDiv.addEventListener('click', () => {
            document.querySelectorAll('.days-grid .day').forEach(d => d.classList.remove('active'));
            dayDiv.classList.add('active');
            selectedDateStr = dateStr;
            checkAvailability(selectedDateStr);
        });
        daysGrid.appendChild(dayDiv);
    }
}

// --- ПЕРЕКЛЮЧЕНИЕ МЕСЯЦЕВ ---
document.getElementById('prevMonthBtn').addEventListener('click', async () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    await loadMonthData(currentDate.getFullYear(), currentDate.getMonth());
    renderCalendar(currentDate);
});

document.getElementById('nextMonthBtn').addEventListener('click', async () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    await loadMonthData(currentDate.getFullYear(), currentDate.getMonth());
    renderCalendar(currentDate);
});

// Инициализация
loadMonthData(currentDate.getFullYear(), currentDate.getMonth()).then(() => {
    renderCalendar(currentDate);
    // Показываем свободные слоты на утро по умолчанию (даже если дата не выбрана)
    checkAvailability(selectedDateStr); 
});

// --- ФИЛЬТРЫ (Утро/День/Вечер) ---
const filterBtns = document.querySelectorAll('.filter-btn');
const timeSlots = document.querySelectorAll('.time-slot');

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        // При смене фильтра просто пересчитываем видимость слотов
        checkAvailability(selectedDateStr);
    });
});

// --- ВЫБОР ВРЕМЕНИ ---
timeSlots.forEach(slot => {
    slot.addEventListener('click', () => {
        // Если слот скрыт или занят, клик игнорируется
        if (slot.style.display === 'none') return;

        timeSlots.forEach(s => s.classList.remove('active'));
        slot.classList.add('active');
        selectedTimeStr = slot.getAttribute('data-time');
    });
});

// --- ОТПРАВКА ---
const mainActionBtn = document.getElementById('mainActionBtn');

mainActionBtn.addEventListener('click', async () => {
    if (currentStep === 1) {
        if (!selectedDateStr) return alert('Пожалуйста, выберите дату');
        if (!selectedTimeStr) return alert('Пожалуйста, выберите время');

        currentStep = 2;
        document.getElementById('step1').style.display = 'none';
        document.getElementById('step2').style.display = 'block';
        document.getElementById('headerTitle').textContent = 'Подтверждение';
        mainActionBtn.textContent = 'Записаться';
        
        document.getElementById('bookingSummary').innerHTML = `
            <p class="summary-text">Дата: <span>${selectedDateStr}</span></p>
            <p class="summary-text" style="margin-bottom:0;">Время: <span>${selectedTimeStr}</span></p>
        `;
    } 
    else if (currentStep === 2) {
        const name = document.getElementById('clientName').value.trim();
        const phone = document.getElementById('clientPhone').value.trim();
        const service = document.getElementById('clientService').value;

        if (!name || !phone) return alert('Заполните имя и телефон');

        mainActionBtn.textContent = 'Отправка...';

        const newBooking = { name, phone, service, date: selectedDateStr, time: selectedTimeStr, status: 'Новая' };

        // Telegram
        try {
            const textMessage = `🔥 Новая заявка!\n\n👤 Имя: ${name}\n📞 Телефон: ${phone}\n✂️ Услуга: ${service}\n📅 Дата: ${selectedDateStr}\n⏰ Время: ${selectedTimeStr}`;
            await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: TG_CHAT_ID, text: textMessage })
            });
        } catch (e) { console.error('Ошибка TG', e); }

        // Supabase
        try {
            await db.from('bookings').insert([newBooking]);
            alert(`Спасибо, ${name}! Вы записаны на ${selectedDateStr} в ${selectedTimeStr}.`);
            window.location.reload(); 
        } catch (error) {
            alert('Ошибка при отправке.');
            mainActionBtn.textContent = 'Записаться';
        }
    }
});