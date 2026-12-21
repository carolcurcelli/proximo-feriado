(() => {
    const { region, year, today, retry, syncURL, holidaysFor, format, message, showPhoto, showRegionalPhoto } = holidaySite;
    const yearSelection = document.getElementById('year');
    const calendar = document.getElementById('calendar');
    const upcomingLink = document.getElementById('jump-to-dates');
    const calendarEnd = document.getElementById('calendar-end');
    let displayedRegion = 'all';
    let latestRequest = 0;

    yearSelection.replaceChildren();
    for (const optionYear of [year - 1, year, year + 1]) {
        yearSelection.add(new Option(optionYear, optionYear));
    }
    const yearFromURL = new URLSearchParams(location.search).get('ano');
    yearSelection.value = [...yearSelection.options].some(option => option.value === yearFromURL)
        ? yearFromURL
        : year;

    function makeEntry(holiday) {
        const entry = document.createElement('li');
        entry.className = 'calendar-entry';

        const date = document.createElement('time');
        date.dateTime = holiday.date;
        const dayNumber = document.createElement('span');
        dayNumber.className = 'day-number';
        dayNumber.textContent = format(holiday.date, 'short');
        date.append(dayNumber, ' ', format(holiday.date, 'weekday'));

        const name = document.createElement('span');
        name.className = 'holiday-label';
        name.textContent = holiday.name;

        const kind = document.createElement('span');
        kind.className = 'holiday-kind';
        const kinds = { national: 'Nacional', estadual: 'Estadual', comercio: 'Comércio local' };
        kind.textContent = kinds[holiday.type];
        entry.append(date, name, kind);
        return entry;
    }

    function render(holidays, selectedYear) {
        const upcoming = selectedYear === year ? holidays.find(holiday => holiday.date >= today) : null;
        const content = document.createDocumentFragment();
        let previousMonth;
        let list;

        for (const holiday of holidays) {
            const month = holiday.date.slice(0, 7);
            if (month !== previousMonth) {
                const section = document.createElement('section');
                section.className = 'calendar-month';
                const heading = document.createElement('h2');
                heading.textContent = format(holiday.date, 'month');
                list = document.createElement('ol');
                list.className = 'calendar-list';
                list.setAttribute('role', 'list');
                section.append(heading, list);
                content.append(section);
                previousMonth = month;
            }
            const entry = makeEntry(holiday);
            if (holiday === upcoming) {
                entry.id = 'proximas-datas';
                entry.tabIndex = -1;
            }
            list.append(entry);
        }
        calendar.replaceChildren(content);
        upcomingLink.hidden = !upcoming;
        calendarEnd.hidden = false;
    }

    async function update() {
        const request = ++latestRequest;
        const selectedYear = Number(yearSelection.value);
        const selectedRegion = region.value;
        syncURL(selectedYear);
        calendar.setAttribute('aria-busy', 'true');
        message(`Carregando o calendário de ${selectedYear}…`);
        if (selectedRegion !== displayedRegion) {
            displayedRegion = selectedRegion;
            if (selectedRegion === 'all') {
                showPhoto();
            } else {
                showRegionalPhoto(selectedRegion, () => region.value === selectedRegion);
            }
        }

        try {
            const holidays = await holidaysFor(selectedYear, selectedRegion);
            if (request !== latestRequest) return;
            render(holidays, selectedYear);
            message(`${holidays.length} datas em ${selectedYear}`);
        } catch {
            if (request !== latestRequest) return;
            calendar.replaceChildren();
            upcomingLink.hidden = true;
            calendarEnd.hidden = true;
            message('Não foi possível carregar o calendário. Tente novamente.', { error: true });
        } finally {
            if (request === latestRequest) calendar.removeAttribute('aria-busy');
        }
    }

    region.addEventListener('change', update);
    yearSelection.addEventListener('change', update);
    retry.addEventListener('click', update);
    region.disabled = false;
    yearSelection.disabled = false;
    update();
})();
