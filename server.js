const express = require('express');
const path = require('path');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Protection contre les abus : max 20 requêtes par minute et par IP
const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    message: { error: 'Trop de requêtes, veuillez patienter une minute.' }
});
app.use('/api/', apiLimiter);

const HIBP_API_KEY = process.env.HIBP_API_KEY || '';
const PHONE_API_KEY = process.env.PHONE_API_KEY || '';

// 1. Vérification E-mail (Have I Been Pwned)
app.post('/api/check-email', async (req, res) => {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
        return res.status(400).json({ error: 'Adresse e-mail invalide.' });
    }

    if (!HIBP_API_KEY) {
        return res.json({
            demo: true,
            breaches: [
                { Name: "ExempleFuite2024", BreachDate: "2024-03-15", DataClasses: ["Adresses e-mail", "Mots de passe"] }
            ]
        });
    }

    try {
        const response = await fetch(`https://haveibeenpwned.com{encodeURIComponent(email)}?truncateResponse=false`, {
            headers: {
                'hibp-api-key': HIBP_API_KEY,
                'user-agent': 'ShieldRGPD-App'
            }
        });

        if (response.status === 404) return res.json({ breaches: [] });
        if (!response.ok) throw new Error('Erreur API HIBP');

        const data = await response.json();
        if (!response.ok || data.error) {
            return res.status(400).json({ error: data.error?.message || "Erreur AbstractAPI (" + response.status + ")" });
        }
        return res.json({ breaches: data });
    } catch (error) {
        return res.status(500).json({ error: 'Impossible de vérifier cette adresse pour le moment.' });
    }
});

// 2. Vérification Téléphone (AbstractAPI)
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
            country: "France",
            carrier: "Opérateur Mobile (Mode Démo)",
            type: "mobile"
        });
    }

    try {
        let response = await fetch(`https://phonevalidation.abstractapi + 'com/v1/?api_key=${PHONE_API_KEY}&phone=${encodeURIComponent(cleanPhone)}`);
        let data = await response.json();

        if (!response.ok || data.error) {
            response = await fetch(`https://phoneintelligence.abstractapi + 'com/v1/?api_key=${PHONE_API_KEY}&phone=${encodeURIComponent(cleanPhone)}`);
            data = await response.json();
        }

        if (!response.ok || data.error) {
            const msg = data.error?.message || data.message || JSON.stringify(data);
            return res.status(400).json({ error: `AbstractAPI : ${msg}` });
        }

        return res.json({
            valid: data.valid ?? data.phone_validation?.is_valid ?? false,
            format: data.format?.international || data.phone_format?.international || cleanPhone,
            country: data.country?.name || data.phone_location?.country_name || 'Inconnu',
            carrier: data.carrier || data.phone_carrier?.name || 'Non renseigné',
            type: data.type || data.phone_carrier?.line_type || 'Standard'
        });
    } catch (error) {
        return res.status(500).json({ error: `Erreur serveur : ${error.message}` });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ ShieldRGPD actif sur http://localhost:${PORT}`));
