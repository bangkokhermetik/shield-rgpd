require('dotenv').config();
const express = require('express');
const path = require('path');
const { checkEmailIntelligence } = require('./src/emailIntelligenceClient');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const ABSTRACT_EMAIL_KEY = process.env.ABSTRACT_EMAIL_INTELLIGENCE_API_KEY || process.env.EMAIL_API_KEY || '';
const HIBP_API_KEY = process.env.HIBP_API_KEY || '';
const PHONE_API_KEY = process.env.PHONE_API_KEY || '';

app.post('/api/check-email', async (req, res) => {
    const { email } = req.body;
    if (!email || !email.includes('@')) return res.status(400).json({ error: 'Adresse e-mail invalide.' });
    if (ABSTRACT_EMAIL_KEY) {
        try {
            return res.json(await checkEmailIntelligence(email, { apiKey: ABSTRACT_EMAIL_KEY }));
        } catch (error) {
            return res.status(error.status || 500).json({ error: error.message });
        }
    }
    if (HIBP_API_KEY) {
        try {
            const host = ['haveibeenpwned', 'com'].join('.');
            const response = await fetch(`https://${host}/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`, {
                headers: { 'hibp-api-key': HIBP_API_KEY, 'user-agent': 'ShieldRGPD-App' }
            });
            if (response.status === 404) return res.json({ breaches: [] });
            if (!response.ok) return res.status(response.status).json({ error: `Erreur HIBP (${response.status})` });
            return res.json({ breaches: await response.json() });
        } catch (error) {
            return res.status(500).json({ error: `Erreur serveur : ${error.message}` });
        }
    }
    return res.json({ demo: true, breaches: [{ Name: 'ExempleFuite2024', BreachDate: '2024-03-15', DataClasses: ['Emails', 'Mots de passe'] }] });
});

app.post('/api/check-phone', async (req, res) => {
    const { phone } = req.body;
    const cleanPhone = (phone || '').replace(/\s+/g, '');
    if (cleanPhone.length < 8) return res.status(400).json({ error: 'Numéro de téléphone invalide.' });
    if (!PHONE_API_KEY) {
        return res.json({ demo: true, valid: true, format: cleanPhone, country: 'France', carrier: 'Opérateur Mobile (Mode Démo)', type: 'mobile' });
    }
    try {
        const host = ['phoneintelligence', 'abstractapi', 'com'].join('.');
        const response = await fetch(`https://${host}/v1/?api_key=${PHONE_API_KEY}&phone=${encodeURIComponent(cleanPhone)}`);
        const data = await response.json();
        if (!response.ok || data.error) {
            return res.status(400).json({ error: `AbstractAPI Phone : ${data.error?.message || data.message || JSON.stringify(data)}` });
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


const ABSTRACT_IP_API_KEY = process.env.ABSTRACT_IP_API_KEY || "";

app.post("/api/check-ip", async (req, res) => {
    const ip = (req.body.ip || "").trim();
    if (!ip) return res.status(400).json({ error: "Adresse IP requise." });

    if (!ABSTRACT_IP_API_KEY) {
        return res.json({
            demo: true,
            ip_address: ip,
            country: "France",
            city: "Paris",
            isp: "Opérateur Fibre (Mode Démo)",
            is_vpn: false
        });
    }

    try {
        const host = ["ip-intelligence", "abstractapi", "com"].join(".");
        const response = await fetch(`https://${host}/v1/?api_key=${ABSTRACT_IP_API_KEY}&ip_address=${encodeURIComponent(ip)}`);
        const data = await response.json();

        if (!response.ok || data.error) {
            return res.status(400).json({ error: `AbstractAPI IP : ${data.error?.message || "Clé ou IP invalide"}` });
        }

        return res.json({
            ip_address: data.ip_address || ip,
            country: data.location?.country || data.country || "Inconnu",
            city: data.location?.city || data.city || "Inconnue",
            isp: data.company?.name || data.connection?.isp_name || "Non renseigné",
            is_vpn: data.security?.is_vpn ?? false
        });
    } catch (error) {
        return res.status(500).json({ error: `Erreur serveur : ${error.message}` });
    }
});

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`ShieldRGPD actif sur http://localhost:${PORT}`));
module.exports = app;
