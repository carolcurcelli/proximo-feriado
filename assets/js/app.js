(() => {
    const { region, year, today, retry, syncURL, holidaysFor, format, message, showPhoto, showRegionalPhoto } = holidaySite;
    const result = document.getElementById('result');
    const title = document.getElementById('page-title');
    const name = document.getElementById('name');
    const date = document.getElementById('date');
    const countdown = document.getElementById('daysRemaining');
    const nationalPhotos = {
        'Ano Novo': 'ano-novo',
        'Carnaval': 'carnaval',
        'Sexta-feira Santa': 'sexta-feira-santa',
        'Páscoa': 'pascoa',
        'Tiradentes': 'tiradentes',
        'Dia do trabalho': 'dia-do-trabalho',
        'Corpus Christi': 'corpus-christi',
        'Independência do Brasil': 'independencia-do-brasil',
        'Nossa Senhora Aparecida': 'nossa-senhora',
        'Finados': 'finados',
        'Proclamação da República': 'proclamacao-da-republica',
        'Natal': 'natal'
    };
    let latestRequest = 0;

    async function update() {
        const request = ++latestRequest;
        const selectedRegion = region.value;
        syncURL();
        result.setAttribute('aria-busy', 'true');
        const loading = result.hidden;
        message(loading ? 'Carregando o próximo feriado…' : 'Atualizando o próximo feriado…', {
            screenReaderOnly: !loading
        });

        try {
            const holidays = await holidaysFor(year, selectedRegion);
            let next = holidays.find(holiday => holiday.date >= today);
            if (!next) {
                if (request !== latestRequest) return;
                [next] = await holidaysFor(year + 1, selectedRegion);
            }
            if (request !== latestRequest) return;

            const days = (Date.parse(next.date) - Date.parse(today)) / 86400000;
            title.textContent = selectedRegion === 'all' ? 'O próximo feriado nacional é' : 'O próximo feriado é';
            name.textContent = next.name;
            name.classList.toggle('holiday-name--long', next.name.length > 24);
            date.dateTime = next.date;
            date.textContent = format(next.date, 'full');
            countdown.textContent = days === 0 ? 'É hoje!' : days === 1 ? 'É amanhã!' : `Faltam ${days} dias`;
            showPhoto(nationalPhotos[next.name]);
            if (next.type !== 'national') {
                showRegionalPhoto(selectedRegion, () => request === latestRequest);
            }
            result.hidden = false;
            message(`${next.name}, ${date.textContent}. ${countdown.textContent}`, { screenReaderOnly: true });
        } catch {
            if (request !== latestRequest) return;
            result.hidden = true;
            title.textContent = 'Qual é o próximo feriado?';
            showPhoto();
            message('Não foi possível carregar os feriados. Tente novamente.', { error: true });
        } finally {
            if (request === latestRequest) result.removeAttribute('aria-busy');
        }
    }

    document.getElementById('filters').hidden = false;
    region.addEventListener('change', update);
    retry.addEventListener('click', update);
    update();
})();
