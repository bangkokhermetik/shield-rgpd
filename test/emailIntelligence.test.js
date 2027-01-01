const test = require('node:test');
const assert = require('node:assert/strict');
const { checkEmailIntelligence } = require('../src/emailIntelligenceClient');

test('rejette une adresse email invalide', async () => {
    await assert.rejects(() => checkEmailIntelligence('invalide', { apiKey: 'k', fetch: async () => {} }), { status: 400 });
});

test('gere une erreur 401 et 429', async () => {
    await assert.rejects(() => checkEmailIntelligence('a@b.com', { apiKey: 'k', fetch: async () => ({ status: 401, ok: false }) }), { status: 401 });
    await assert.rejects(() => checkEmailIntelligence('a@b.com', { apiKey: 'k', fetch: async () => ({ status: 429, ok: false }) }), { status: 429 });
});

test('formate la reponse valide et preserve null', async () => {
    const res = await checkEmailIntelligence('a@b.com', {
        apiKey: 'k',
        fetch: async () => ({
            status: 200, ok: true,
            json: async () => ({
                email_address: 'a@b.com',
                email_deliverability: { status: 'deliverable' },
                email_breaches: { total_breaches: 1, breached_domains: [{ domain: 'site.test', date_breached: '2020-01-01T00:00:00Z' }] }
            })
        })
    });
    assert.equal(res.deliverability, 'deliverable');
    assert.equal(res.riskStatus, null);
    assert.equal(res.breaches[0].Name, 'site.test');
});
