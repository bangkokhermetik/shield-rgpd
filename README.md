# 🛡️ ShieldRGPD — Assistant de confidentialité & nettoyage numérique

Application web légère permettant de vérifier l'exposition d'une adresse e-mail, d'un numéro de téléphone ou d'un mot de passe via des sources officielles, et de générer des demandes d'effacement RGPD (Article 17) en un clic.

## ✨ Fonctionnalités
- **Architecture Zero-Log** : Aucune base de données, aucune donnée personnelle enregistrée.
- **Audit E-mail** : Vérification via l'API officielle *Have I Been Pwned*.
- **Audit Téléphone** : Validation d'opérateur et liens directs vers Bloctel / PagesJaunes.
- **Test de mot de passe** : Hachage SHA-1 100 % local (*k-Anonymity*).
- **Générateur RGPD** : Annuaire filtrable de DPO français + ouverture directe du mail pré-rempli.

## 🚀 Installation locale
1. Cloner le dépôt :
   ```bash
   git clone https://github.com/bangkokhermetik/shield-rgpd.git
   cd shield-rgpd
   ```
2. Installer les dépendances :
   ```bash
   npm install
   ```
3. *(Optionnel)* Copier `.env.example` vers `.env` et renseigner vos clés API (sans clés, l'app tourne en mode démo).
4. Lancer le serveur :
   ```bash
   npm start
   ```
