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
            const host = ['api', 'apilayer', 'com'].join('.');
            const response = await fetch(`https://${host}/email_verification/check?email=${encodeURIComponent(email)}`, {
                headers: { 'apikey': EMAIL_API_KEY }
            });
            const data = await response.json();
            if (!response.ok || data.message) {
                return res.status(400).json({ error: `APILayer : ${data.message || 'Clé invalide'}` });
            }
            const alerts = [];
            if (data.disposable) alerts.push({ Name: 'Adresse jetable détectée', BreachDate: 'Actif', DataClasses: ['Risque spam / temporaire'] });
            if (data.smtp_check === false || data.format_valid === false) alerts.push({ Name: 'Adresse inexistante ou invalide', BreachDate: 'Actif', DataClasses: ['Non délivrable'] });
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
        const host = ['api', 'apilayer', 'com'].join('.');
        const response = await fetch(`https://${host}/number_verification/validate?number=${encodeURIComponent(cleanPhone)}`, {
            headers: { 'apikey': PHONE_API_KEY }
        });
        const data = await response.json();

        if (!response.ok || data.message) {
            return res.status(400).json({ error: `APILayer : ${data.message || 'Clé invalide'}` });
        }

        return res.json({
            valid: data.valid ?? false,
            format: data.international_format || cleanPhone,
            country: data.country_name || 'Inconnu',
            carrier: data.carrier || 'Non renseigné',
            type: data.line_type || 'Standard'
        });
    } catch (error) {
        return res.status(500).json({ error: `Erreur serveur : ${error.message}` });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`ShieldRGPD actif sur http://localhost:${PORT}`);
});
