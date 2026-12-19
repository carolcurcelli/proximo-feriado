(() => {
    const { region, year, retry, syncURL, holidaysFor, format, message, showPhoto, showRegionalPhoto } = holidaySite;
    const yearSelection = document.getElementById('year');
    const calendar = document.getElementById('calendar');
    let latestRequest = 0;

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
        kind.classList.toggle('holiday-kind--regional', holiday.type !== 'national');
        kind.textContent = kinds[holiday.type];
        entry.append(date, name, kind);
        return entry;
    }

    function render(holidays) {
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
            list.append(makeEntry(holiday));
        }
        calendar.replaceChildren(content);
    }

    async function update() {
        const request = ++latestRequest;
        const selectedYear = Number(yearSelection.value);
        const selectedRegion = region.value;
        syncURL(selectedYear);
        calendar.replaceChildren();
        message(`Carregando o calendário de ${selectedYear}…`);
        showPhoto();
        if (selectedRegion !== 'all') {
            showRegionalPhoto(selectedRegion, () => request === latestRequest);
        }

        try {
            const holidays = await holidaysFor(selectedYear, selectedRegion);
            if (request !== latestRequest) return;
            render(holidays);
            message(`${holidays.length} datas em ${selectedYear}`);
        } catch {
            if (request !== latestRequest) return;
            message('Não foi possível carregar o calendário. Tente novamente.', { error: true });
        }
    }

    document.getElementById('filters').hidden = false;
    region.addEventListener('change', update);
    yearSelection.addEventListener('change', update);
    retry.addEventListener('click', update);
    update();
})();
