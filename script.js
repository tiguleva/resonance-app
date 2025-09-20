(function(){
  const tg = window.Telegram?.WebApp;
  if (tg) {
    tg.ready();
    document.body.setAttribute('data-theme', tg.colorScheme);
    tg.onEvent('themeChanged', () => {
      document.body.setAttribute('data-theme', tg.colorScheme);
    });
    
    // Настройка Telegram WebApp
    tg.MainButton.setText('Начать обучение');
    tg.MainButton.show();
    tg.MainButton.onClick(() => {
      scrollToSection('vocalizations');
    });
    
    // Настройка кнопки "Назад"
    tg.BackButton.show();
    tg.BackButton.onClick(() => {
      tg.close();
    });
  }

  const GOOGLE_JSON_URL = 'https://script.google.com/macros/s/AKfycbyNMafMVsHLn2zjmb-q4frlpwod2Motz98rodh0XupZR7bnd6CSnMhflfgv8eut98XcsA/exec';

  const els = {
    accordion: document.getElementById('accordion'),
    shareBtn: document.getElementById('shareBtn'),
    maleHighLevels: document.getElementById('male-high-levels'),
    maleLowLevels: document.getElementById('male-low-levels'),
    femaleHighLevels: document.getElementById('female-high-levels'),
    femaleLowLevels: document.getElementById('female-low-levels'),
    videoLessons: document.getElementById('video-lessons'),
    songsGrid: document.getElementById('songs-grid'),
    testimonialsSlider: document.getElementById('testimonials-slider')
  };

  fetch(GOOGLE_JSON_URL)
    .then(r => r.json())
    .then(data => {
      // Поддержка двух форматов: уже структурированный объект (vocalizations, videoLessons, songs)
      // или плоский массив строк.
      if (data && (data.vocalizations || data.videoLessons || data.songs)) {
        renderNewInterface(data);
        // Также рендерим старый интерфейс для совместимости
        if (els.accordion) {
          renderAccordionStructured(data);
        }
      } else {
        const normalizedData = normalizeRows(data);
        renderNewInterface(groupData(normalizedData));
        // Также рендерим старый интерфейс для совместимости
        if (els.accordion) {
          renderAccordion(normalizedData);
        }
      }
    })
    .catch(() => { 
      if (els.accordion) {
        els.accordion.innerHTML = '<div class="item"><div class="hdr"><span class="ttl">Ошибка</span></div><div class="body">Не удалось загрузить данные</div></div>';
      }
      // Показываем ошибку в новом интерфейсе
      const errorMessage = document.createElement('div');
      errorMessage.className = 'error-message';
      errorMessage.innerHTML = '<p>Не удалось загрузить данные. Проверьте подключение к интернету.</p>';
      document.querySelector('.content').appendChild(errorMessage);
    });

  els.shareBtn.addEventListener('click', () => {
    const url = window.location.href;
    const text = 'Резонанс — мини‑приложение';
    if (tg && tg.shareURL) return tg.shareURL(url);
    if (navigator.share) return navigator.share({ title: 'Резонанс', text, url }).catch(()=>{});
    alert(url);
  });

  function normalizeRows(rows){
    const clean = Array.isArray(rows) ? rows.filter(r => r && Object.keys(r).length) : [];
    // Поддержка возможных названий колонок
    return clean.map(r => ({
      title: r['Материал'] || r['Title'] || '',
      gender: (r['Гендер'] || r['Gender'] || '').toLowerCase(),
      range: (r['Диапазон'] || r['Range'] || '').toLowerCase(),
      level: String(r['Уровень'] || r['Level'] || '').toLowerCase(),
      type: (r['Тип'] || r['Type'] || '').toLowerCase(), // vocalization | video | song | chords | backing | demo
      urls: Object.values(r).map(v => String(v || '')).filter(v => /^https?:\/\//i.test(v))
    }));
  }

  function renderAccordionStructured(data){
    els.accordion.innerHTML = '';

    const vocal = createItem('1. 🎵 Распевки', renderVocalizations(data.vocalizations || {
      male:{high:{level1:[],level2:[],level3:[]},low:{level1:[],level2:[],level3:[]}},
      female:{high:{level1:[],level2:[],level3:[]},low:{level1:[],level2:[],level3:[]}}
    }));
    const vids = createItem('2. 📺 Видео-уроки', renderVideos(data.videoLessons || {level1:[],level2:[],level3:[]}));
    const songs = createItem('3. 🎸 Аккорды/минусы', renderSongsStructured(data.songs || []));

    els.accordion.append(vocal, vids, songs);
  }

  function groupData(items){
    const result = {
      vocalizations: { male: { high: { level1: [], level2: [], level3: [] }, low: { level1: [], level2: [], level3: [] } }, female: { high: { level1: [], level2: [], level3: [] }, low: { level1: [], level2: [], level3: [] } } },
      videos: { level1: [], level2: [], level3: [] },
      songs: []
    };
    items.forEach(it => {
      const links = it.urls.map(toDirectUrl);
      if (it.type === 'vocalization'){
        const g = it.gender === 'male' ? 'male' : it.gender === 'female' ? 'female' : null;
        const r = it.range === 'high' ? 'high' : it.range === 'low' ? 'low' : null;
        const lvl = it.level.includes('1') ? 'level1' : it.level.includes('2') ? 'level2' : it.level.includes('3') ? 'level3' : null;
        if (g && r && lvl){ result.vocalizations[g][r][lvl].push(...links); }
        return;
      }
      if (it.type === 'video'){
        const lvl = it.level.includes('1') ? 'level1' : it.level.includes('2') ? 'level2' : it.level.includes('3') ? 'level3' : null;
        if (lvl){ result.videos[lvl].push(...links); }
        return;
      }
      if (it.type === 'song' || it.type === 'chords' || it.type === 'backing' || it.type === 'demo'){
        result.songs.push({ title: it.title || 'Песня', links });
        return;
      }
      // если тип не указан, пробуем угадать по ссылкам
      if (links.some(u => /\.(mp3|wav)(\?|$)/i.test(u))) {
        result.vocalizations.male.high.level1.push(...links);
      } else if (links.some(u => /\.(mp4|webm|mov)(\?|$)/i.test(u))) {
        result.videos.level1.push(...links);
      } else {
        result.songs.push({ title: it.title || 'Материал', links });
      }
    });
    return result;
  }

  function renderAccordion(items){
    const data = groupData(items);
    els.accordion.innerHTML = '';

    const vocal = createItem('1. 🎵 Распевки', renderVocalizations(data.vocalizations));
    const vids = createItem('2. 📺 Видео-уроки', renderVideos(data.videos));
    const songs = createItem('3. 🎸 Аккорды/минусы', renderSongs(data.songs));

    els.accordion.append(vocal, vids, songs);
  }

  function createItem(title, bodyEl){
    const wrap = document.createElement('div');
    wrap.className = 'item';
    const hdr = document.createElement('div');
    hdr.className = 'hdr';
    const ttl = document.createElement('span');
    ttl.className = 'ttl';
    ttl.textContent = title;
    const mark = document.createElement('span');
    mark.textContent = '▸';
    hdr.append(ttl, mark);
    const body = document.createElement('div');
    body.className = 'body hidden';
    body.appendChild(bodyEl);
    hdr.addEventListener('click', () => { const open = body.classList.toggle('hidden'); mark.textContent = open ? '▸' : '▾'; });
    wrap.append(hdr, body);
    return wrap;
  }

  function renderVocalizations(v){
    const root = document.createElement('div');
    root.className = 'group';
    root.append(
      createSubItem('А. 👨 Мужские', renderGender(v.male)),
      createSubItem('Б. 👩 Женские', renderGender(v.female))
    );
    return root;
  }
  function renderGender(g){
    const wrap = document.createElement('div');
    wrap.className = 'group';
    wrap.append(
      createSubItem('А.1 🎼 Высокий голос', renderLevels(g.high)),
      createSubItem('А.2 🎵 Низкий голос', renderLevels(g.low))
    );
    return wrap;
  }
  function renderLevels(levels){
    const wrap = document.createElement('div');
    wrap.className = 'group';
    wrap.append(
      createSubItem('I. 1 уровень', renderLinks(levels.level1)),
      createSubItem('II. 2 уровень', renderLinks(levels.level2)),
      createSubItem('III. 3 уровень', renderLinks(levels.level3))
    );
    return wrap;
  }

  function renderVideos(v){
    const wrap = document.createElement('div');
    wrap.className = 'group';
    wrap.append(
      createSubItem('I. 1 уровень', renderLinks(v.level1)),
      createSubItem('II. 2 уровень', renderLinks(v.level2)),
      createSubItem('III. 3 уровень', renderLinks(v.level3))
    );
    return wrap;
  }

  function renderSongs(list){
    const wrap = document.createElement('div');
    wrap.className = 'group';
    if (!list.length){ wrap.textContent = 'Нет материалов'; return wrap; }
    list.forEach(s => {
      wrap.appendChild(createSubItem(s.title || 'Песня', renderLinks(s.links)));
    });
    return wrap;
  }

  function renderSongsStructured(list){
    const wrap = document.createElement('div');
    wrap.className = 'group';
    if (!list.length){ wrap.textContent = 'Нет материалов'; return wrap; }
    list.forEach(s => {
      const links = [];
      if (isValidUrl(s.chords)) links.push(labeledLink('🎼 Аккорды', s.chords));
      if (isValidUrl(s.backing_track)) links.push(labeledLink('🎧 Минус', s.backing_track));
      if (isValidUrl(s.demo)) {
        // demo может быть YouTube/аудио — отрисуем как embed/плеер
        links.push(renderUrl(s.demo));
      }
      const body = document.createElement('div');
      body.className = 'group';
      if (links.length){ links.forEach(el => body.appendChild(el)); } else { body.textContent = 'Нет ссылок'; }
      wrap.appendChild(createSubItem(s.title || 'Песня', body));
    });
    return wrap;
  }

  function labeledLink(label, href){
    const a = document.createElement('a');
    a.href = toDirectUrl(href);
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = label;
    a.className = 'btn';
    return a;
  }

  function isValidUrl(u){
    return typeof u === 'string' && /^https?:\/\//i.test(u);
  }

  function createSubItem(title, bodyEl){
    const item = document.createElement('div');
    item.className = 'item';
    const hdr = document.createElement('div');
    hdr.className = 'hdr';
    const ttl = document.createElement('span');
    ttl.className = 'ttl';
    ttl.textContent = title;
    const mark = document.createElement('span');
    mark.textContent = '▸';
    hdr.append(ttl, mark);
    const body = document.createElement('div');
    body.className = 'body hidden';
    body.appendChild(bodyEl);
    hdr.addEventListener('click', () => { const open = body.classList.toggle('hidden'); mark.textContent = open ? '▸' : '▾'; });
    item.append(hdr, body);
    return item;
  }

  function renderLinks(urls){
    const box = document.createElement('div');
    box.className = 'group';
    if (!urls || !urls.length){ box.textContent = 'Нет ссылок'; return box; }
    urls.forEach(u => box.appendChild(renderUrl(u)));
    return box;
  }

  function renderUrl(url){
    const direct = toDirectUrl(url);
    // Простейшая эвристика
    if (/\.(mp3|wav)(\?|$)/i.test(direct)){
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.src = direct;
      return audio;
    }
    if (/\.(mp4|webm|mov)(\?|$)/i.test(direct)){
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.src = direct;
      return video;
    }
    if (/\.(png|jpg|jpeg|gif|webp)(\?|$)/i.test(direct)){
      const img = document.createElement('img');
      img.src = direct;
      img.alt = '';
      img.style.maxWidth = '100%';
      img.style.borderRadius = '8px';
      return img;
    }
    if (/\.(pdf)(\?|$)/i.test(direct)){
      const a = document.createElement('a');
      a.href = direct; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = 'Открыть PDF';
      return a;
    }
    // YouTube
    if (/^https?:\/\/(www\.)?youtube\.com\/watch\?v=|^https?:\/\/(youtu\.be)\//i.test(direct)){
      const iframe = document.createElement('iframe');
      iframe.width = '100%';
      iframe.height = '300';
      iframe.style.border = '0';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.src = toYoutubeEmbed(direct);
      return iframe;
    }
    // По умолчанию — ссылка
    const a = document.createElement('a');
    a.href = direct; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = direct;
    return a;
  }

  function toDirectUrl(url){
    // Google Drive file link → direct
    const m = String(url).match(/drive\.google\.com\/file\/d\/([^/]+)/i);
    if (m && m[1]) return 'https://drive.google.com/uc?export=download&id=' + m[1];
    return url;
  }
  function toYoutubeEmbed(url){
    const m1 = url.match(/[?&]v=([^&]+)/); // youtube.com/watch?v=
    if (m1 && m1[1]) return `https://www.youtube.com/embed/${m1[1]}`;
    const m2 = url.match(/youtu\.be\/([^?]+)/);
    if (m2 && m2[1]) return `https://www.youtube.com/embed/${m2[1]}`;
    return url;
  }

  // Функции для нового интерфейса
  function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // Глобальные функции для кнопок
  window.scrollToSection = scrollToSection;

  // Обработка вкладок
  function setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabButtons.forEach(button => {
      button.addEventListener('click', () => {
        const targetTab = button.dataset.tab;
        
        // Убираем активный класс со всех кнопок и панелей
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabPanels.forEach(panel => panel.classList.remove('active'));
        
        // Добавляем активный класс к выбранной кнопке и панели
        button.classList.add('active');
        const targetPanel = document.getElementById(`${targetTab}-panel`);
        if (targetPanel) {
          targetPanel.classList.add('active');
        }
      });
    });
  }

  // Рендеринг уровней для распевок
  function renderVocalizationLevels(container, levels) {
    if (!container || !levels) return;
    
    container.innerHTML = '';
    levels.forEach((level, index) => {
      const levelCard = document.createElement('div');
      levelCard.className = 'level-card';
      levelCard.innerHTML = `
        <div class="level-card__number">${index + 1}</div>
        <div class="level-card__content">
          <h4>Уровень ${index + 1}</h4>
          <p>${level.description || 'Упражнения для развития голоса'}</p>
        </div>
        <div class="level-card__link">
          ${level.files ? level.files.map(file => 
            `<a href="${toDirectUrl(file)}" target="_blank">
              <i class="fas fa-play"></i>
            </a>`
          ).join('') : '<i class="fas fa-play"></i>'}
        </div>
      `;
      container.appendChild(levelCard);
    });
  }

  // Рендеринг видео-уроков
  function renderVideoLessons(container, lessons) {
    if (!container || !lessons) return;
    
    container.innerHTML = '';
    lessons.forEach((lesson, index) => {
      const lessonCard = document.createElement('div');
      lessonCard.className = 'lesson-card';
      lessonCard.innerHTML = `
        <div class="lesson-card__icon">
          <i class="fas fa-video"></i>
        </div>
        <div class="lesson-card__level">Уровень ${index + 1}</div>
        <h3>${lesson.title || 'Видео-урок'}</h3>
        <p>${lesson.description || 'Профессиональный урок от наших преподавателей'}</p>
        <div class="lesson-card__duration">
          <i class="fas fa-clock"></i>
          ${lesson.duration || '45 минут'}
        </div>
        <a href="${lesson.url || '#'}" class="lesson-card__button" target="_blank">
          <i class="fas fa-play"></i>
          Смотреть
        </a>
      `;
      container.appendChild(lessonCard);
    });
  }

  // Рендеринг песен
  function renderSongs(container, songs) {
    if (!container || !songs) return;
    
    container.innerHTML = '';
    songs.forEach(song => {
      const songCard = document.createElement('div');
      songCard.className = 'song-card';
      songCard.innerHTML = `
        <div class="song-card__image">
          <i class="fas fa-music"></i>
        </div>
        <div class="song-card__content">
          <h3>${song.title || 'Песня'}</h3>
          <p class="song-card__artist">${song.artist || 'Исполнитель'}</p>
          <div class="song-card__buttons">
            ${song.backing_track ? 
              `<a href="${toDirectUrl(song.backing_track)}" class="song-card__button" target="_blank">
                <i class="fas fa-play"></i>
                Слушать минус
              </a>` : ''
            }
            ${song.chords ? 
              `<a href="${toDirectUrl(song.chords)}" class="song-card__button" target="_blank">
                <i class="fas fa-download"></i>
                Скачать аккорды
              </a>` : ''
            }
          </div>
        </div>
      `;
      container.appendChild(songCard);
    });
  }

  // Рендеринг отзывов
  function renderTestimonials(container, testimonials) {
    if (!container || !testimonials) return;
    
    container.innerHTML = '';
    testimonials.forEach((testimonial, index) => {
      const testimonialCard = document.createElement('div');
      testimonialCard.className = `testimonial-card ${index === 0 ? 'active' : ''}`;
      testimonialCard.innerHTML = `
        <div class="testimonial-card__avatar">
          <i class="fas fa-user"></i>
        </div>
        <div class="testimonial-card__text">"${testimonial.text || 'Отличная студия!'}"</div>
        <div class="testimonial-card__author">
          <h4>${testimonial.name || 'Ученик'}</h4>
          <span>${testimonial.period || '6 месяцев'}</span>
        </div>
      `;
      container.appendChild(testimonialCard);
    });
  }

  // Обновленная функция рендеринга данных
  function renderNewInterface(data) {
    // Рендеринг распевок
    if (data.vocalizations) {
      const vocal = data.vocalizations;
      
      if (vocal.male?.high?.level1 && els.maleHighLevels) {
        renderVocalizationLevels(els.maleHighLevels, [
          { files: vocal.male.high.level1, description: 'Базовые упражнения для высокого мужского голоса' },
          { files: vocal.male.high.level2, description: 'Развитие диапазона и техники' },
          { files: vocal.male.high.level3, description: 'Сложные вокальные техники' }
        ]);
      }
      
      if (vocal.male?.low?.level1 && els.maleLowLevels) {
        renderVocalizationLevels(els.maleLowLevels, [
          { files: vocal.male.low.level1, description: 'Базовые упражнения для низкого мужского голоса' },
          { files: vocal.male.low.level2, description: 'Развитие диапазона и техники' },
          { files: vocal.male.low.level3, description: 'Сложные вокальные техники' }
        ]);
      }
      
      if (vocal.female?.high?.level1 && els.femaleHighLevels) {
        renderVocalizationLevels(els.femaleHighLevels, [
          { files: vocal.female.high.level1, description: 'Базовые упражнения для высокого женского голоса' },
          { files: vocal.female.high.level2, description: 'Развитие диапазона и техники' },
          { files: vocal.female.high.level3, description: 'Сложные вокальные техники' }
        ]);
      }
      
      if (vocal.female?.low?.level1 && els.femaleLowLevels) {
        renderVocalizationLevels(els.femaleLowLevels, [
          { files: vocal.female.low.level1, description: 'Базовые упражнения для низкого женского голоса' },
          { files: vocal.female.low.level2, description: 'Развитие диапазона и техники' },
          { files: vocal.female.low.level3, description: 'Сложные вокальные техники' }
        ]);
      }
    }

    // Рендеринг видео-уроков
    if (data.videoLessons && els.videoLessons) {
      const lessons = [
        { title: 'Основы вокала', description: 'Дыхание, постановка голоса, базовые упражнения', duration: '45 минут', files: data.videoLessons.level1 },
        { title: 'Техника и стиль', description: 'Развитие диапазона, работа с микрофоном', duration: '60 минут', files: data.videoLessons.level2 },
        { title: 'Мастерство', description: 'Сложные техники, импровизация', duration: '75 минут', files: data.videoLessons.level3 }
      ];
      renderVideoLessons(els.videoLessons, lessons);
    }

    // Рендеринг песен
    if (data.songs && els.songsGrid) {
      renderSongs(els.songsGrid, data.songs);
    }

    // Рендеринг отзывов (заглушка)
    if (els.testimonialsSlider) {
      const testimonials = [
        { name: 'Алексей Петров', text: 'За полгода обучения в студии «Резонанс» я полностью изменил свой подход к пению. Теперь я чувствую уверенность на сцене!', period: '6 месяцев' },
        { name: 'Мария Сидорова', text: 'Преподаватели студии помогли мне раскрыть мой голос. Я никогда не думала, что смогу петь так красиво!', period: '1 год' },
        { name: 'Дмитрий Козлов', text: 'Отличная атмосфера и профессиональный подход. Рекомендую всем, кто хочет научиться петь!', period: '2 года' }
      ];
      renderTestimonials(els.testimonialsSlider, testimonials);
    }
  }

  // Анимации при скролле
  function setupScrollAnimations() {
    const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-in');
        }
      });
    }, observerOptions);

    // Наблюдаем за элементами для анимации
    const animatedElements = document.querySelectorAll(`
      .hero-content,
      .hero-image,
      .about-content,
      .voice-range-card,
      .lesson-card,
      .song-card,
      .motivation-card,
      .video-content,
      .testimonial-card
    `);

    animatedElements.forEach(el => {
      el.classList.add('animate-on-scroll');
      observer.observe(el);
    });
  }

  // Инициализация после загрузки DOM
  document.addEventListener('DOMContentLoaded', () => {
    setupTabs();
    setupScrollAnimations();
  });
})();



