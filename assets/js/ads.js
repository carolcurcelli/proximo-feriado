(() => {
    const template = document.getElementById('ad-template');
    if (!matchMedia('(min-width: 320px)').matches) return;

    const { adClient } = template.content.querySelector('ins').dataset;
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}`;
    script.addEventListener('load', () => {
        template.replaceWith(template.content);
        (window.adsbygoogle ||= []).push({});
    }, { once: true });

    document.head.append(script);
})();
