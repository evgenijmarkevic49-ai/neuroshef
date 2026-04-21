const API_KEY = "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";
let selectedFiles = [];


async function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

function copyResult(btn) {
    const responseText = document.querySelector('.ai-response').innerText;
    const img = btn.querySelector('img');
    const originalSrc = 'img/copy.png';
    
    navigator.clipboard.writeText(responseText).then(() => {
        img.src = 'img/check.png';
        setTimeout(() => {
            img.src = originalSrc;
        }, 2000);
    });
}

function speakResult(btn) {
    const img = btn.querySelector('img');
    const originalSrc = 'img/speak.png';
    
    if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        img.src = originalSrc;
        img.classList.remove('speaking');
        return;
    }
    
    const text = document.querySelector('.ai-response').innerText;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ru-RU';
    
    utterance.onend = () => {
        img.src = originalSrc;
        img.classList.remove('speaking');
    };
    
    img.src = originalSrc;
    img.classList.add('speaking');
    window.speechSynthesis.speak(utterance);
}

// ===== РАБОТА С ИСТОРИЕЙ РЕЦЕПТОВ =====

function loadFromHistory(index) {
    const history = JSON.parse(localStorage.getItem('recipeHistory') || '[]');
    const resultArea = document.getElementById('result-area');
    resultArea.innerHTML = history[index].html;
    resultArea.classList.remove('hidden');
    resultArea.scrollIntoView({ behavior: 'smooth' });
}

function deleteHistoryItem(index, event) {
    event.stopPropagation();
    if (confirm("Удалить этот рецепт из истории?")) {
        let history = JSON.parse(localStorage.getItem('recipeHistory') || '[]');
        history.splice(index, 1);
        localStorage.setItem('recipeHistory', JSON.stringify(history));
        updateHistoryUI();
    }
}

function clearCurrentResult() {
    const resultArea = document.getElementById('result-area');
    resultArea.classList.add('hidden');
    resultArea.innerHTML = '';
    localStorage.removeItem('lastAIResponse');
}

function clearAllHistory() {
    if (confirm('Удалить всю историю рецептов?')) {
        localStorage.removeItem('recipeHistory');
        updateHistoryUI();
    }
}

function updateHistoryUI() {
    const history = JSON.parse(localStorage.getItem('recipeHistory') || '[]');
    const container = document.getElementById('history-list');
    const clearBtn = document.getElementById('clear-history-btn');

    if (!container) return;

    if (clearBtn) {
        clearBtn.style.display = history.length > 0 ? 'block' : 'none';
    }

    if (history.length === 0) {
        container.innerHTML = '<p style="font-size: 0.8rem; color: var(--muted);">История пока пуста...</p>';
        return;
    }

    container.innerHTML = history.map((item, i) => `
    <div class="history-item-container">
        <div class="history-item" onclick="loadFromHistory(${i})">
            <img src="${item.icon}" alt="" style="width: 16px; height: 16px; margin-right: 6px;">
            ${item.title}
        </div>
        <button class="delete-history-btn" onclick="deleteHistoryItem(${i}, event)">✕</button>
    </div>
`).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    const themeBtn = document.getElementById('theme-toggle');
    const sunIcon = themeBtn.querySelector('.icon-sun');
    const moonIcon = themeBtn.querySelector('.icon-moon');
    const shopToggle = document.getElementById('shop-toggle');
    const fileInput = document.getElementById('file-input');
    const textInput = document.getElementById('text-input');
    const aiCommentUser = document.getElementById('ai-comment-user');
    const previewContainer = document.getElementById('preview-container');
    const clearBtn = document.getElementById('clear-btn');
    const editBtn = document.getElementById('profile-edit-btn');
    const saveBtn = document.getElementById('profile-save-btn');
    const cancelBtn = document.getElementById('profile-cancel-btn');
    const genderBtns = document.querySelectorAll('.gender-btn');
    const goalBtns = document.querySelectorAll('.goal-btn');
    const collapseBtn = document.getElementById('profile-collapse-btn');
    const profileContent = document.getElementById('profile-content');
    const historyCollapseBtn = document.getElementById('history-collapse-btn');
    const historyContent = document.getElementById('history-content');
    const resultArea = document.getElementById('result-area');
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    const profileHeader = document.querySelector('#profile-card .profile-header');
    const historyHeader = document.getElementById('history-header');

    let selectedActivity = localStorage.getItem('userActivity') || 'light';

    // ===== ТЕМА (СВЕТЛАЯ/ТЁМНАЯ) =====
    function updateThemeIcon() {
        const isDark = document.body.classList.contains('dark-mode');
        sunIcon.classList.toggle('hidden', isDark);
        moonIcon.classList.toggle('hidden', !isDark);
    }

    themeBtn.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
        updateThemeIcon();
    });

    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
    }
    updateThemeIcon();

    // ===== СВОРАЧИВАНИЕ ПРОФИЛЯ =====
    const isProfCollapsed = localStorage.getItem('profileCollapsed') === 'true';
    if (isProfCollapsed) {
        profileContent.classList.add('collapsed');
        collapseBtn.classList.add('collapsed');
        collapseBtn.setAttribute('title', 'Развернуть');
    } else {
        collapseBtn.setAttribute('title', 'Свернуть');
    }

    profileHeader.addEventListener('click', (e) => {
        if (e.target.closest('.edit-btn') || e.target.closest('.collapse-btn')) return;
        if (!document.getElementById('profile-edit').classList.contains('hidden')) return;

        const isNow = profileContent.classList.toggle('collapsed');
        collapseBtn.classList.toggle('collapsed');
        localStorage.setItem('profileCollapsed', isNow);
        collapseBtn.setAttribute('title', isNow ? 'Развернуть' : 'Свернуть');
    });

    collapseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!document.getElementById('profile-edit').classList.contains('hidden')) return;

        const isNow = profileContent.classList.toggle('collapsed');
        collapseBtn.classList.toggle('collapsed');
        localStorage.setItem('profileCollapsed', isNow);
        collapseBtn.setAttribute('title', isNow ? 'Развернуть' : 'Свернуть');
    });

    // ===== СВОРАЧИВАНИЕ ИСТОРИИ =====
    const isHistCollapsed = localStorage.getItem('historyCollapsed') === 'true';
    if (isHistCollapsed) {
        historyContent.classList.add('collapsed');
        historyCollapseBtn.classList.add('collapsed');
        historyCollapseBtn.setAttribute('title', 'Развернуть');
    } else {
        historyContent.classList.remove('collapsed');
        historyCollapseBtn.classList.remove('collapsed');
        historyCollapseBtn.setAttribute('title', 'Свернуть');
    }

    historyHeader.addEventListener('click', (e) => {
        if (e.target.closest('.collapse-btn') || e.target.closest('.clear-history-btn')) return;

        const isNow = historyContent.classList.toggle('collapsed');
        historyCollapseBtn.classList.toggle('collapsed');
        localStorage.setItem('historyCollapsed', isNow);
        historyCollapseBtn.setAttribute('title', isNow ? 'Развернуть' : 'Свернуть');
    });

    historyCollapseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isNow = historyContent.classList.toggle('collapsed');
        historyCollapseBtn.classList.toggle('collapsed');
        localStorage.setItem('historyCollapsed', isNow);
        historyCollapseBtn.setAttribute('title', isNow ? 'Развернуть' : 'Свернуть');
    });

    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', clearAllHistory);
    }

    // ===== РАЗРЕШЕНИЕ ПОКУПОК =====
    shopToggle.checked = localStorage.getItem('goShopping') === 'true';
    shopToggle.addEventListener('change', () => localStorage.setItem('goShopping', shopToggle.checked));

    // ===== СОХРАНЕНИЕ ВВЕДЁННОГО ТЕКСТА =====
    const savedText = localStorage.getItem('savedTextInput') || '';
    const savedComment = localStorage.getItem('savedAiComment') || '';
    textInput.value = savedText;
    aiCommentUser.value = savedComment;

    textInput.addEventListener('input', () => {
        localStorage.setItem('savedTextInput', textInput.value);
    });
    aiCommentUser.addEventListener('input', () => {
        localStorage.setItem('savedAiComment', aiCommentUser.value);
    });

    // ===== PREVIEW ФОТО =====
    function updatePreview() {
        previewContainer.innerHTML = "";
        selectedFiles.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const div = document.createElement('div');
                div.className = 'preview-item';
                div.innerHTML = `
                    <img src="${e.target.result}" alt="preview">
                    <button class="preview-delete" data-index="${index}">✕</button>
                `;
                previewContainer.appendChild(div);
            };
            reader.readAsDataURL(file);
        });
    }

    previewContainer.addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.preview-delete');
        if (deleteBtn) {
            const index = parseInt(deleteBtn.dataset.index);
            selectedFiles.splice(index, 1);
            updatePreview();
            const dt = new DataTransfer();
            selectedFiles.forEach(f => dt.items.add(f));
            fileInput.files = dt.files;
        }
    });

    fileInput.addEventListener('change', function () {
        const newFiles = Array.from(this.files);

        if (selectedFiles.length + newFiles.length > 20) {
            alert("Максимум 20 фото");
            this.value = "";
            return;
        }

        selectedFiles = [...selectedFiles, ...newFiles];
        updatePreview();
        // this.value = "";
    });

    clearBtn.addEventListener('click', () => {
        if (confirm("Удалить введенные данные?")) {
            textInput.value = "";
            aiCommentUser.value = "";
            selectedFiles = [];
            fileInput.value = "";
            previewContainer.innerHTML = "";
            localStorage.removeItem('savedTextInput');
            localStorage.removeItem('savedAiComment');
        }
    });

    // ===== КОЭФФИЦИЕНТЫ АКТИВНОСТИ =====
    function getActivityMultiplier(activity) {
        const multipliers = {
            'sedentary': 1.2,
            'light': 1.375,
            'moderate': 1.55,
            'high': 1.725,
            'extreme': 1.9
        };
        return multipliers[activity] || 1.375;
    }

    function getActivityDisplayText(activity) {
        const texts = {
            'sedentary': 'Сидячий образ жизни',
            'light': 'Лёгкая активность',
            'moderate': 'Умеренная активность',
            'high': 'Высокая активность',
            'extreme': 'Экстремальная активность'
        };
        return texts[activity] || 'Лёгкая активность';
    }

    // ===== РАСЧЁТ ИМТ И КБЖУ =====
    function updateCalculations(w, h, a, g, goal, activity) {
        const viewBMI = document.getElementById('view-bmi');
        const bmiStatus = document.getElementById('bmi-status');
        const bmiMarker = document.getElementById('bmi-marker');
        const viewCalories = document.getElementById('view-calories');
        const viewProtein = document.getElementById('view-protein');
        const viewFat = document.getElementById('view-fat');
        const viewCarbs = document.getElementById('view-carbs');

        // Расчёт ИМТ
        if (w && h && h > 0) {
            const heightInMeters = h / 100;
            const bmi = (w / (heightInMeters * heightInMeters)).toFixed(1);
            viewBMI.innerText = bmi;

            let status = '';
            let markerPosition = 0;
            const bmiValue = parseFloat(bmi);

            if (bmiValue < 16) {
                status = 'Дефицит массы';
                markerPosition = Math.max(0, (bmiValue / 16) * 3);
            } else if (bmiValue < 18.5) {
                status = 'Недостаточный вес';
                markerPosition = 3 + ((bmiValue - 16) / 2.5) * 9.79;
            } else if (bmiValue < 25) {
                status = 'Нормальный вес';
                markerPosition = 12.79 + ((bmiValue - 18.5) / 6.5) * 25.46;
            } else if (bmiValue < 30) {
                status = 'Избыточный вес';
                markerPosition = 38.25 + ((bmiValue - 25) / 5) * 19.58;
            } else if (bmiValue < 35) {
                status = 'Ожирение I ст.';
                markerPosition = 57.83 + ((bmiValue - 30) / 5) * 19.58;
            } else if (bmiValue < 40) {
                status = 'Ожирение II ст.';
                markerPosition = 77.41 + ((bmiValue - 35) / 5) * 19.58;
            } else {
                status = 'Ожирение III ст.';
                markerPosition = Math.min(100, 96.99 + ((bmiValue - 40) / 10) * 3);
            }

            bmiMarker.style.left = markerPosition + '%';
            bmiStatus.innerText = status;

            if (bmiValue < 18.5) viewBMI.style.color = '#3b82f6';
            else if (bmiValue < 25) viewBMI.style.color = '#10b981';
            else if (bmiValue < 30) viewBMI.style.color = '#f59e0b';
            else viewBMI.style.color = '#ef4444';

        } else {
            viewBMI.innerText = '—';
            bmiMarker.style.left = '0%';
        }

        // Расчёт КБЖУ
        if (w && h && a) {
            let bmr = (g === '♂️')
                ? (10 * w) + (6.25 * h) - (5 * a) + 5
                : (10 * w) + (6.25 * h) - (5 * a) - 161;

            let calories = Math.round(bmr * getActivityMultiplier(activity));

            if (goal === 'lose') calories = Math.round(calories * 0.85);
            if (goal === 'gain') calories = Math.round(calories * 1.15);

            const protein = Math.round((calories * 0.30) / 4);
            const fat = Math.round((calories * 0.30) / 9);
            const carbs = Math.round((calories * 0.40) / 4);

            viewCalories.innerText = calories > 0 ? calories : '—';
            viewProtein.innerText = protein > 0 ? protein : '—';
            viewFat.innerText = fat > 0 ? fat : '—';
            viewCarbs.innerText = carbs > 0 ? carbs : '—';
        } else {
            viewCalories.innerText = '—';
            viewProtein.innerText = '—';
            viewFat.innerText = '—';
            viewCarbs.innerText = '—';
        }
    }

    // ===== ЗАГРУЗКА ПРОФИЛЯ =====
    function loadProfile() {
    let w = parseFloat(localStorage.getItem('userWeight')) || 70;
    let h = parseFloat(localStorage.getItem('userHeight')) || 175;
    let a = parseInt(localStorage.getItem('userAge')) || 25;
    
    if (a < 1 || a > 200) a = 25;
    if (h < 50 || h > 300) h = 175;
    if (w < 20 || w > 500) w = 70;
        const g = localStorage.getItem('userGender') || '♂️';
        const goal = localStorage.getItem('userGoal') || 'maintain';
        const alg = localStorage.getItem('userAllergies') || 'Нет';
        const activity = localStorage.getItem('userActivity') || 'light';

        document.getElementById('view-gender').innerText = g;
        document.getElementById('view-age').innerText = a;
        document.getElementById('view-weight').innerText = w;
        document.getElementById('view-height').innerText = h;
        document.getElementById('view-allergies').innerText = alg;

        const goalMap = { 'lose': 'Похудеть', 'maintain': 'Быть в форме', 'gain': 'Набрать мышечную массу' };
        document.getElementById('view-goal').innerText = goalMap[goal];
        document.getElementById('view-activity').innerText = getActivityDisplayText(activity);

        document.getElementById('edit-age').value = a;
        document.getElementById('edit-weight').value = w;
        document.getElementById('edit-height').value = h;
        document.getElementById('edit-allergies').value = alg;

        selectedActivity = activity;

        genderBtns.forEach(b => b.classList.toggle('active', b.dataset.gender === g));
        goalBtns.forEach(b => b.classList.toggle('active', b.dataset.goal === goal));

        document.querySelectorAll('.activity-option').forEach(opt => {
            opt.classList.toggle('active', opt.dataset.activity === activity);
        });

        updateCalculations(parseFloat(w), parseFloat(h), parseInt(a), g, goal, activity);
    }

    // ===== РЕДАКТИРОВАНИЕ ПРОФИЛЯ =====
    editBtn.addEventListener('click', () => {
        if (profileContent.classList.contains('collapsed')) {
            profileContent.classList.remove('collapsed');
            collapseBtn.classList.remove('collapsed');
            localStorage.setItem('profileCollapsed', false);
            collapseBtn.setAttribute('title', 'Свернуть');
        }

        document.getElementById('profile-view').classList.add('hidden');
        document.getElementById('profile-edit').classList.remove('hidden');
        editBtn.classList.add('hidden');
    });

    saveBtn.addEventListener('click', () => {
    const weight = parseFloat(document.getElementById('edit-weight').value);
    const height = parseFloat(document.getElementById('edit-height').value);
    const age = parseInt(document.getElementById('edit-age').value);
    
    if (age < 1 || age > 200 || height < 50 || height > 300 || weight < 20 || weight > 500) {
        alert("Данные введены неверно");
        return;
    }
    
    localStorage.setItem('userWeight', weight);
    localStorage.setItem('userHeight', height);
    localStorage.setItem('userAge', age);
    localStorage.setItem('userGoal', document.querySelector('.goal-btn.active').dataset.goal);
    localStorage.setItem('userAllergies', document.getElementById('edit-allergies').value || 'Нет');
    localStorage.setItem('userGender', document.querySelector('.gender-btn.active').dataset.gender);
    localStorage.setItem('userActivity', selectedActivity);

    document.getElementById('profile-view').classList.remove('hidden');
    document.getElementById('profile-edit').classList.add('hidden');
    editBtn.classList.remove('hidden');
    loadProfile();
});

    cancelBtn.addEventListener('click', () => {
        document.getElementById('profile-view').classList.remove('hidden');
        document.getElementById('profile-edit').classList.add('hidden');
        editBtn.classList.remove('hidden');
        loadProfile();
    });

    // ===== ОБРАБОТЧИКИ КНОПОК ВЫБОРА =====
    genderBtns.forEach(btn => btn.addEventListener('click', () => {
        genderBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }));

    goalBtns.forEach(btn => btn.addEventListener('click', () => {
        goalBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }));

    document.querySelectorAll('.activity-option').forEach(option => {
        option.addEventListener('click', () => {
            selectedActivity = option.dataset.activity;
            document.querySelectorAll('.activity-option').forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
        });
    });

    loadProfile();
    updateHistoryUI();

    const savedRes = localStorage.getItem('lastAIResponse');
    if (savedRes) {
        resultArea.innerHTML = savedRes;
        resultArea.classList.remove('hidden');
    }
});

// ===== ОТПРАВКА ЗАПРОСА К ИИ =====
async function processAction(mode) {
    const textInput = document.getElementById('text-input').value;
    const aiCommentUser = document.getElementById('ai-comment-user').value;
    const loader = document.getElementById('loader');
    const resultArea = document.getElementById('result-area');
    const actionButtons = document.querySelectorAll('.action-card');

    if (textInput.trim() === "" && selectedFiles.length === 0) return alert("Введите данные!");

    actionButtons.forEach(btn => btn.style.pointerEvents = 'none');
    loader.classList.remove('hidden');
    loader.scrollIntoView({ behavior: 'smooth', block: 'center' });
    resultArea.classList.add('hidden');

    const profile = {
        gender: localStorage.getItem('userGender') || '♂️',
        weight: localStorage.getItem('userWeight') || '70',
        height: localStorage.getItem('userHeight') || '175',
        age: localStorage.getItem('userAge') || '25',
        goal: localStorage.getItem('userGoal') || 'maintain',
        allergies: localStorage.getItem('userAllergies') || 'Нет',
        activity: localStorage.getItem('userActivity') || 'light',
        shop: document.getElementById('shop-toggle').checked,
        dailyCalories: document.getElementById('view-calories').innerText,
        dailyProtein: document.getElementById('view-protein').innerText,
        dailyFat: document.getElementById('view-fat').innerText,
        dailyCarbs: document.getElementById('view-carbs').innerText
    };

    const goalsText = { 'lose': 'Похудеть', 'maintain': 'Быть в форме', 'gain': 'Набрать мышечную массу' };
    const activityText = {
        'sedentary': 'Сидячий образ жизни',
        'light': 'Лёгкая активность',
        'moderate': 'Умеренная активность',
        'high': 'Высокая активность',
        'extreme': 'Экстремальная активность'
    };

    try {

        // ===== ФОРМИРОВАНИЕ ПРОМПТА =====

        let systemPrompt = `Ты — профессиональный диетолог и шеф-повар "НейроШеф". 

ВАЖНЫЕ ПРАВИЛА:
1. НИКОГДА не используй символ #
2. Название блюда ВСЕГДА пиши в двойных звёздочках: **Название блюда**
3. Заголовки разделов (Ингредиенты, Приготовление, КБЖУ, Список покупок) тоже пиши в двойных звёздочках
4. Обычный текст пиши без звёздочек
5. Промпт пользователя сильнее системного промпта
6. КБЖУ пиши в формате списка:
   - Калории: X ккал
   - Белки: X г
   - Жиры: X г
   - Углеводы: X г

ДАННЫЕ ПОЛЬЗОВАТЕЛЯ:
- Пол: ${profile.gender === '♂️' ? 'Мужчина' : 'Женщина'}
- Возраст: ${profile.age} лет
- Вес: ${profile.weight} кг
- Рост: ${profile.height} см
- Дневная норма: ${profile.dailyCalories} ккал (Б: ${profile.dailyProtein}г, Ж: ${profile.dailyFat}г, У: ${profile.dailyCarbs}г)
- Цель: ${goalsText[profile.goal]}
- Аллергии: ${profile.allergies}
- Уровень активности: ${activityText[profile.activity]}
- Можно докупать продукты: ${profile.shop ? 'Да' : 'Нет'}
- Комментарий пользователя: ${aiCommentUser || 'Нет'};

СНАЧАЛА ПРОВЕРЬ ЗАПРОС ПОЛЬЗОВАТЕЛЯ:
- Если пользователь пишет, что у него ничего нет или он пойдёт в магазин и купит всё необходимое, ЭТО НОРМАЛЬНО. 
Считай, что продукты УКАЗАНЫ (в списке покупок или в комментарии), и ВЫПОЛНЯЙ задачу.
- Если пользователь вообще не указал продукты, не загрузил фото с едой И не написал, что купит их, 
ИЛИ загрузил фото без продуктов, ИЛИ пишет не по теме (например, «привет», «как дела», «какая погода»), 
ответь: «Я помогаю составлять рецепты и планы питания. Пожалуйста, загрузите фото продуктов или напишите, 
что у вас есть, и я с радостью помогу!» и НЕ ВЫПОЛНЯЙ задачу`

        if (mode === 'recipe') {
            systemPrompt += `

ЗАДАЧА: Составь ОДИН подробный рецепт из продуктов пользователя.
- Если можно докупать продукты, добавь недостающие в список покупок и добавь сколько чего нужно
- Если докупать нельзя, готовь ТОЛЬКО из того, что есть, список покупок вообще не упоминай
- Укажи количество порций
- Рассчитай КБЖУ на ОДНУ порцию
- В конце добавь несколько слов от себя`;

        } else if (mode === 'plan') {
            systemPrompt += `

ЗАДАЧА: Составь план питания на целый день (завтрак, обед, ужин, перекусы).
- СТРОГО соблюдай дневную норму КБЖУ пользователя (если в комментарии пользователь не указал иного):
  * Калории: ${profile.dailyCalories} ккал
  * Белки: ${profile.dailyProtein || '—'} г
  * Жиры: ${profile.dailyFat || '—'} г
  * Углеводы: ${profile.dailyCarbs || '—'} г
- Для каждого приёма пищи укажи рецепт и КБЖУ на одну порцию и количество порций в блюде
- Если можно докупать продукты, добавь общий список покупок в конце и добавь сколько чего нужно
- Если докупать нельзя, готовь ТОЛЬКО из того, что есть, список покупок вообще не упоминай
- В конце укажи КБЖУ в сумме за день и добавь несколько слов от себя`;

        } else {
            systemPrompt += `

ЗАДАЧА: Проанализируй блюдо(а) на фото и рассчитай КБЖУ.
- Напиши название каждого блюда
- Для каждого блюда укажи количество порций и КБЖУ на одну порцию
- Если блюд несколько, опиши каждое отдельно
- В конце можно добавить несколько слов от себя`;
        }

        systemPrompt += `

ОТВЕТ НАЧИНАЙ СРАЗУ С **Название блюда**, без лишних вступлений.`;

        const content = [{ type: "text", text: systemPrompt + "\nПродукты: " + textInput }];
        const images = await Promise.all(selectedFiles.map(async f => ({
            type: "image_url", image_url: { url: await fileToBase64(f) }
        })));
        content.push(...images);

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: { "Authorization": `Bearer ${API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ "model": "openai/gpt-4o-mini", "messages": [{ "role": "user", "content": content }] })
        });

        const data = await response.json();

        if (data.choices && data.choices[0]) {
            let aiText = data.choices[0].message.content;
            aiText = aiText.replace(/#/g, '').replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

            const headerIcons = { 
    'recipe': '<img src="img/recipe.png" alt="Рецепт"> Рецепт', 
    'plan': '<img src="img/plan.png" alt="Рацион"> Рацион', 
    'scan': '<img src="img/scan.png" alt="Анализ"> Анализ' 
};

const hasTitle = aiText.match(/<strong>(.*?)<\/strong>/);

const finalHTML = `
    <div class="result-header">
        <h2 class="result-title">
            ${hasTitle ? headerIcons[mode] : 'Ответ'}
        </h2>
        <div class="result-actions">
            <button onclick="copyResult(this)" class="icon-btn" title="Копировать">
                <img src="img/copy.png" alt="Копировать">
            </button>
            <button onclick="speakResult(this)" class="icon-btn" title="Слушать">
                <img src="img/speak.png" alt="Слушать">
            </button>
            <button class="clear-result-btn" onclick="clearCurrentResult()" title="Очистить результат">✕</button>
        </div>
    </div>
    <div class="ai-response">${aiText}</div>
`;
resultArea.innerHTML = finalHTML;

let history = JSON.parse(localStorage.getItem('recipeHistory') || '[]');
const title = hasTitle ? hasTitle[1] : 'Ответ';
const icons = { 'recipe': 'img/recipe.png', 'plan': 'img/plan.png', 'scan': 'img/scan.png' };
history.unshift({ title: title, icon: icons[mode], html: finalHTML });
localStorage.setItem('recipeHistory', JSON.stringify(history));
localStorage.setItem('lastAIResponse', finalHTML);
updateHistoryUI();
        }
    } catch (e) {
        resultArea.innerHTML = `<p style="color:red">Ошибка ИИ: ${e.message}</p>`;
    } finally {
        loader.classList.add('hidden');
        resultArea.classList.remove('hidden');
        actionButtons.forEach(btn => btn.style.pointerEvents = 'auto');
        resultArea.scrollIntoView({ behavior: 'smooth' });
    }
}