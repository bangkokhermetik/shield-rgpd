require('dotenv').config();
const express = require('express');
const path = require('path');
const { checkIpLocal, checkEmailLocal, checkPhoneLocal } = require('./src/localLookup');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const HIBP_API_KEY = process.env.HIBP_API_KEY || ''; 

// --- ROUTE 1 : VÉRIFICATION E-MAIL (100 % GRATUIT & ILLIMITÉ) ---
app.post('/api/check-email', async (req, res) => {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
        return res.status(400).json({ error: 'Adresse e-mail invalide.' });
    }

    try {
        const result = await checkEmailLocal(email);

        // Enrichissement optionnel avec Have I Been Pwned si une clé est présente
        if (HIBP_API_KEY) {
            const host = ['haveibeenpwned', 'com'].join('.');
            const response = await fetch(`https://${host}/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`, {
                headers: { 'hibp-api-key': HIBP_API_KEY, 'user-agent': 'ShieldRGPD-App' }
            });
            if (response.status === 404) result.breaches = [];
            else if (response.ok) result.breaches = await response.json();
        }
if (!result.breaches) result.breaches = [];
const urlLeak = 'https://leakcheck.io' + '/api/public?check=' + encodeURIComponent(email);
const resLeak = await fetch(urlLeak);
        if (resLeak.ok) {
  const jsonLeak = await resLeak.json();
  if (jsonLeak.success && Array.isArray(jsonLeak.sources)) {
    result.breaches.push(...jsonLeak.sources.map(item => ({ Name: item.name, BreachDate: item.date || 'Inconnue', DataClasses: jsonLeak.fields || [] })));
  }
}

        return res.json(result);
    } catch (error) {
        return res.status(500).json({ error: `Erreur vérification e-mail : ${error.message}` });
    }
});

// --- ROUTE 2 : VÉRIFICATION TÉLÉPHONE (100 % GRATUIT & ILLIMITÉ) ---
app.post('/api/check-phone', async (req, res) => {
    const { phone } = req.body;
    const cleanPhone = (phone || '').replace(/\s+/g, '');

    if (cleanPhone.length < 8) {
        return res.status(400).json({ error: 'Numéro de téléphone invalide.' });
    }

    const result = checkPhoneLocal(cleanPhone);
    return res.json(result);
});

// --- ROUTE 3 : VÉRIFICATION ADRESSE IP (100 % GRATUIT & ILLIMITÉ) ---
app.post('/api/check-ip', async (req, res) => {
    try {
        const targetIp = req.body.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        const result = await checkIpLocal(targetIp);
        const SHODAN_KEY = process.env.SHODAN_API_KEY;
    if (SHODAN_KEY && targetIp) {
      const shodanHost = ['api', 'shodan', 'io'].join('.');
      const shodanUrl = 'https://' + shodanHost + '/shodan/host/' + encodeURIComponent(targetIp) + '?key=' + SHODAN_KEY;
      const shodanRes = await fetch(shodanUrl);
      if (shodanRes.ok) {
        const shodanData = await shodanRes.json();
        result.shodan = {
          ports: shodanData.ports || [],
          org: shodanData.org || 'Inconnu',
          os: shodanData.os || 'Non détecté',
          vulns: shodanData.vulns || []
        };
      }
    }
        return res.json(result);
    } catch (error) {
        return res.status(500).json({ error: `Erreur lookup IP : ${error.message}` });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Serveur Shield-RGPD démarré sur http://localhost:${PORT}`);
});
