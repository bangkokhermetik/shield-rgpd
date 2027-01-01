const maxmind = require('maxmind');
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const { validate } = require('deep-email-validator');
const { parsePhoneNumberFromString } = require('libphonenumber-js');

let ipLookupReader = null;

async function initIpDatabase() {
    if (!ipLookupReader) {
        const gzPath = path.join(__dirname, '../node_modules/dbip-city-lite/dbip-city-lite.mmdb.gz');
        const mmdbPath = path.join('/tmp', 'dbip-city-lite.mmdb');

        if (!fs.existsSync(mmdbPath)) {
            const compressed = fs.readFileSync(gzPath);
            const decompressed = zlib.gunzipSync(compressed);
            fs.writeFileSync(mmdbPath, decompressed);
        }

        ipLookupReader = await maxmind.open(mmdbPath);
    }
}

// 1. Lookup IP gratuit & illimité
async function checkIpLocal(ip) {
    await initIpDatabase();
    const cleanIp = ip.replace('::ffff:', '');
    const geo = ipLookupReader.get(cleanIp);

    if (!geo) {
        return { ip: cleanIp, found: false, message: 'Aucune donnée géographique trouvée (IP locale ou privée).' };
    }

    return {
        ip: cleanIp,
        found: true,
        country: geo.country?.names?.fr || geo.country?.names?.en || 'Inconnu',
        country_code: geo.country?.iso_code || null,
        city: geo.city?.names?.fr || geo.city?.names?.en || 'Inconnue',
        latitude: geo.location?.latitude || null,
        longitude: geo.location?.longitude || null
    };
}

// 2. Lookup Email gratuit & illimité
async function checkEmailLocal(email) {
    const result = await validate({
        email,
        validateRegex: true,
        validateMx: true,
        validateTypo: true,
        validateDisposable: true,
        validateSMTP: false
    });

    return {
        email,
        valid: result.valid,
        reason: result.reason || 'valid',
        is_disposable: !result.validators?.disposable?.valid,
        mx_found: result.validators?.mx?.valid
    };
}

// 3. Lookup Téléphone gratuit & illimité
function checkPhoneLocal(phone) {
    const parsed = parsePhoneNumberFromString(phone, 'FR');
    if (!parsed || !parsed.isValid()) {
        return { phone, valid: false, message: 'Numéro invalide.' };
    }
    return {
        phone: parsed.formatInternational(),
        valid: true,
        country: parsed.country,
        type: parsed.getType() || 'INCONNU'
    };
}

module.exports = { checkIpLocal, checkEmailLocal, checkPhoneLocal };
