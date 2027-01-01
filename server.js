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
        const response = await fetch(`https://abstractapi.com{PHONE_API_KEY}&phone=${encodeURIComponent(cleanPhone)}`);
        const data = await response.json();

        return res.json({
            valid: data.valid,
            format: data.format?.international || cleanPhone,
            country: data.country?.name || 'Inconnu',
            carrier: data.carrier || 'Non renseigné',
            type: data.type || 'Standard'
        });
    } catch (error) {
        return res.status(500).json({ error: 'Erreur lors de la vérification du numéro.' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ ShieldRGPD actif sur http://localhost:${PORT}`));
