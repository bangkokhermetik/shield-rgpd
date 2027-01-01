const test = require('node:test');
const assert = require('node:assert/strict');
const { checkEmailIntelligence } = require('../src/emailIntelligenceClient');

test('rejette une adresse email invalide avant tout appel reseau', async () => {
    let called = false;
    await assert.rejects(
        () => checkEmailIntelligence('email-invalide', {
            apiKey: 'fake-key',
            fetch: async () => { called = true; }
        }),
        { status: 400 }
    );
    assert.equal(called, false);
});

test('gere une erreur d authentification 401', async () => {
    await assert.rejects(
        () => checkEmailIntelligence('press@figma.com', {
            apiKey: 'bad-key',
            fetch: async () => ({ status: 401, ok: false })
        }),
        { status: 401 }
    );
});

test('gere une limite de requetes 429', async () => {
    await assert.rejects(
        () => checkEmailIntelligence('press@figma.com', {
            apiKey: 'fake-key',
            fetch: async () => ({ status: 429, ok: false })
        }),
        { status: 429 }
    );
});

test('retourne les donnees formatees et preserve null pour les champs absents', async () => {
    const result = await checkEmailIntelligence('press@figma.com', {
        apiKey: 'fake-key',
        fetch: async () => ({
            status: 200,
            ok: true,
            json: async () => ({
                email_address: 'press@figma.com',
                email_deliverability: { status: 'deliverable' },
                email_quality: { is_disposable: false },
                email_risk: {},
                email_breaches: {
                    total_breaches: 1,
                    breached_domains: [{ domain: 'apollo.io', date_breached: '2018-07-23T14:30:00Z' }]
                }
            })
        })
    });

    assert.equal(result.email, 'press@figma.com');
    assert.equal(result.deliverability, 'deliverable');
    assert.equal(result.riskStatus, null);
    assert.equal(result.breaches.length, 1);
    assert.equal(result.breaches[0].Name, 'apollo.io');
});
