require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const HIBP_API_KEY = process.env.HIBP_API_KEY || '';
const EMAIL_API_KEY = process.env.EMAIL_API_KEY || '';
const PHONE_API_KEY = process.env.PHONE_API_KEY || '';

app.post('/api/check-email', async (req, res) => {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
        return res.status(400).json({ error: 'Adresse e-mail invalide.' });
    }

    if (HIBP_API_KEY) {
        try {
            const host = ['haveibeenpwned', 'com'].join('.');
            const response = await fetch(`https://${host}/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`, {
                headers: { 'hibp-api-key': HIBP_API_KEY, 'user-agent': 'ShieldRGPD-App' }
            });
            if (response.status === 404) return res.json({ breaches: [] });
            if (!response.ok) return res.status(response.status).json({ error: `Erreur HIBP (${response.status})` });
            const breaches = await response.json();
            return res.json({ breaches });
        } catch (error) {
            return res.status(500).json({ error: `Erreur serveur : ${error.message}` });
        }
    }

    if (EMAIL_API_KEY) {
        try {
            const host = ['emailvalidation', 'abstractapi', 'com'].join('.');
            const response = await fetch(`https://${host}/v1/?api_key=${EMAIL_API_KEY}&email=${encodeURIComponent(email)}`);
            const data = await response.json();
            if (!response.ok || data.error) {
                return res.status(400).json({ error: `AbstractAPI : ${data.error?.message || 'Clé invalide'}` });
            }
            const alerts = [];
            if (data.is_disposable_email?.value) alerts.push({ Name: 'Adresse jetable détectée', BreachDate: 'Actif', DataClasses: ['Risque spam / temporaire'] });
            if (data.deliverability === 'UNDELIVERABLE') alerts.push({ Name: 'Adresse inexistante ou bloquée', BreachDate: 'Actif', DataClasses: ['Non délivrable'] });
            return res.json({ breaches: alerts });
        } catch (error) {
            return res.status(500).json({ error: `Erreur serveur : ${error.message}` });
        }
    }

    return res.json({
        demo: true,
        breaches: [{ Name: 'ExempleFuite2024', BreachDate: '2024-03-15', DataClasses: ['Emails', 'Mots de passe'] }]
    });
});

app.post('/api/check-phone', async (req, res) => {
    const { phone } = req.body;
    const cleanPhone = (phone || '').replace(/\s+/g, '');

    if (cleanPhone.length < 8) {
        return res.status(400).json({ error: 'Numéro de téléphone invalide.' });
    }

    if (!PHONE_API_KEY) {
        return res.json({
            demo: true,
            valid: true,
            format: cleanPhone,
            country: 'France',
            carrier: 'Opérateur Mobile (Mode Démo)',
            type: 'mobile'
        });
    }

    try {
        const host = ['phonevalidation', 'abstractapi', 'com'].join('.');
        const response = await fetch(`https://${host}/v1/?api_key=${PHONE_API_KEY}&phone=${encodeURIComponent(cleanPhone)}`);
        const data = await response.json();

        if (!response.ok || data.error) {
            const msg = data.error?.message || data.message || JSON.stringify(data);
            return res.status(400).json({ error: `AbstractAPI : ${msg}` });
        }

        return res.json({
            valid: data.phone_validation?.is_valid ?? data.valid ?? false,
            format: data.phone_format?.international || data.format?.international || cleanPhone,
            country: data.phone_location?.country_name || data.country?.name || 'Inconnu',
            carrier: data.phone_carrier?.name || data.carrier || 'Non renseigné',
            type: data.phone_carrier?.line_type || data.type || 'Standard'
        });
    } catch (error) {
        return res.status(500).json({ error: `Erreur serveur : ${error.message}` });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`ShieldRGPD actif sur http://localhost:${PORT}`);
});
