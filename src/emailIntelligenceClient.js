async function checkEmailIntelligence(email, options = {}) {
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        const err = new Error('Adresse e-mail invalide.');
        err.status = 400;
        throw err;
    }
    const apiKey = options.apiKey ?? process.env.ABSTRACT_EMAIL_INTELLIGENCE_API_KEY;
    if (!apiKey) {
        const err = new Error('Clé API ABSTRACT_EMAIL_INTELLIGENCE_API_KEY manquante.');
        err.status = 401;
        throw err;
    }
    const fetchFn = options.fetch || global.fetch;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs || 10000);
    try {
        const host = ['emailreputation', 'abstractapi', 'com'].join('.');
        const response = await fetchFn(`https://${host}/v1/?email=${encodeURIComponent(cleanEmail)}`, {
            headers: { 'Authorization': `Bearer ${apiKey}`, 'Accept': 'application/json' },
            signal: controller.signal
        });
        if (response.status === 401 || response.status === 403) {
            const err = new Error('Clé API Abstract invalide ou quota épuisé.');
            err.status = response.status;
            throw err;
        }
        if (response.status === 429) {
            const err = new Error('Limite de requêtes Abstract API dépassée.');
            err.status = 429;
            throw err;
        }
        if (!response.ok) {
            const err = new Error(`Erreur upstream Abstract API (${response.status}).`);
            err.status = 502;
            throw err;
        }
        const data = await response.json();
        const breachedDomains = Array.isArray(data.email_breaches?.breached_domains)
            ? data.email_breaches.breached_domains.map(b => ({
                Name: b.domain || 'Inconnu',
                BreachDate: b.date_breached ? String(b.date_breached).slice(0, 10) : 'Date inconnue',
                DataClasses: ['Fuite détectée via Abstract Email Intelligence']
            }))
            : [];
        return {
            email: data.email_address ?? cleanEmail,
            deliverability: data.email_deliverability?.status ?? null,
            isDisposable: data.email_quality?.is_disposable ?? null,
            riskStatus: data.email_risk?.address_risk_status ?? null,
            totalBreaches: data.email_breaches?.total_breaches ?? null,
            breaches: breachedDomains
        };
    } catch (error) {
        if (error.name === 'AbortError') {
            const timeoutErr = new Error('Délai d’attente dépassé (10s) vers Abstract API.');
            timeoutErr.status = 504;
            throw timeoutErr;
        }
        throw error;
    } finally {
        clearTimeout(timer);
    }
}
module.exports = { checkEmailIntelligence };
