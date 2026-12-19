const holidaySite = (() => {
    const region = document.getElementById('state');
    const status = document.getElementById('status');
    const retry = document.getElementById('retry');
    const photo = document.querySelector('.photo');
    const author = document.getElementById('author');
    const originalCredit = [...author.childNodes];
    const links = [...document.querySelectorAll('[data-region-link]')].map(link => ({
        link,
        original: link.getAttribute('href')
    }));
    const cache = new Map();
    const formatters = new Map();
    const now = new Date();
    const year = now.getFullYear();
    const today = [
        year,
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
    ].join('-');

    const regionFromURL = new URLSearchParams(location.search).get('estado');
    if ([...region.options].some(option => option.value === regionFromURL)) {
        region.value = regionFromURL;
    }

    function setParam(url, key, value) {
        if (value) {
            url.searchParams.set(key, value);
        } else {
            url.searchParams.delete(key);
        }
    }

    function syncURL(selectedYear) {
        const url = new URL(location.href);
        const regionParam = region.value === 'all' ? '' : region.value;
        setParam(url, 'estado', regionParam);
        setParam(url, 'ano', selectedYear && selectedYear !== year ? selectedYear : '');
        if (url.href !== location.href) {
            history.replaceState(null, '', url);
        }

        for (const { link, original } of links) {
            const target = new URL(original, location.href);
            setParam(target, 'estado', regionParam);
            link.href = target;
        }
    }

    async function fetchJSON(url) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        try {
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const items = await response.json();
            if (!Array.isArray(items)) throw new Error('Resposta inválida');
            return items;
        } finally {
            clearTimeout(timeout);
        }
    }

    function getJSON(url) {
        if (!cache.has(url)) {
            cache.set(url, fetchJSON(url).catch(error => {
                cache.delete(url);
                throw error;
            }));
        }
        return cache.get(url);
    }

    function regionData(regionName) {
        return getJSON(`assets/data/${regionName}.json`);
    }

    function regionalDate(holiday, selectedYear) {
        if (!holiday.recurrence) return `${selectedYear}-${holiday.date}`;

        const { month, weekday, occurrence } = holiday.recurrence;
        const first = new Date(Date.UTC(selectedYear, month - 1, 1));
        const offset = (weekday - first.getUTCDay() + 7) % 7;
        first.setUTCDate(1 + offset + (occurrence - 1) * 7);
        return first.toISOString().slice(0, 10);
    }

    async function holidaysFor(selectedYear, regionName) {
        const [national, regional] = await Promise.all([
            getJSON(`https://brasilapi.com.br/api/feriados/v1/${selectedYear}`),
            regionName === 'all' ? [] : regionData(regionName)
        ]);
        const dates = new Map();

        function add(date, name, type) {
            if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
            const parsedDate = new Date(date);
            if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) return;
            if (typeof name !== 'string' || !name.trim()) return;
            const key = `${date}|${name.trim().toLocaleLowerCase('pt-BR')}`;
            if (!dates.has(key)) {
                dates.set(key, { date, name: name === 'Confraternização mundial' ? 'Ano Novo' : name, type });
            }
        }

        for (const holiday of national) {
            if (holiday && typeof holiday.date === 'string' && holiday.date.startsWith(`${selectedYear}-`)) {
                add(holiday.date, holiday.name, 'national');
            }
        }
        if (!dates.size) throw new Error('Datas nacionais indisponíveis');

        for (const holiday of regional) {
            if (holiday) add(regionalDate(holiday, selectedYear), holiday.name, holiday.type);
        }

        return [...dates.values()].sort((a, b) => a.date.localeCompare(b.date));
    }

    function format(date, kind) {
        if (!formatters.has(kind)) {
            const options = {
                full: { dateStyle: 'full' },
                month: { month: 'long' },
                short: { day: '2-digit', month: '2-digit' },
                weekday: { weekday: 'long' }
            };
            formatters.set(kind, new Intl.DateTimeFormat('pt-BR', {
                ...options[kind],
                timeZone: 'UTC'
            }));
        }
        return formatters.get(kind).format(new Date(date));
    }

    function message(text, { error = false, screenReaderOnly = false } = {}) {
        status.classList.toggle('sr-only', screenReaderOnly);
        status.textContent = text;
        retry.hidden = !error;
    }

    function showPhoto(file) {
        author.replaceChildren(...originalCredit);
        if (file) {
            const url = new URL(`assets/img/${file}.jpg`, document.baseURI);
            photo.style.backgroundImage = `url("${url.href}")`;
        } else {
            photo.style.removeProperty('background-image');
        }
    }

    async function showRegionalPhoto(regionName, isCurrent) {
        try {
            const credits = await regionData('estados');
            if (!isCurrent()) return;
            const credit = credits.find(item => item.slug === regionName);
            if (!credit) {
                showPhoto();
                return;
            }
            const link = document.createElement('a');
            link.href = credit.url;
            link.textContent = credit.author;
            showPhoto(regionName);
            author.replaceChildren('Fotografia por ', link);
        } catch {
            if (isCurrent()) showPhoto();
        }
    }

    return { region, year, today, retry, syncURL, holidaysFor, format, message, showPhoto, showRegionalPhoto };
})();
