# BioTrace — Traçabilité des prélèvements biologiques

Application web SaaS de traçabilité des envois de prélèvements entre laboratoires d'analyses médicales.

**Conforme ISO 15189 · COFRAC · RGPD**

---

## Stack technique

- **Framework** : Next.js 15 (App Router, Server Actions)
- **Base de données** : Neon PostgreSQL (multi-tenant)
- **Auth** : NextAuth.js v5 (JWT, credentials)
- **Scan** : html5-qrcode (caméra navigateur)
- **PDF** : jsPDF + jsPDF-AutoTable
- **Déploiement** : Vercel
- **Dev** : VSCode + Claude Code

---

## Démarrage

```bash
# 1. Cloner et installer
npm install

# 2. Configurer l'environnement
cp .env.local.example .env.local
# Remplir DATABASE_URL (Neon) et NEXTAUTH_SECRET

# 3. Créer le schéma en base
# Aller sur neon.tech > SQL Editor > coller lib/schema.sql

# 4. Lancer en développement
npm run dev
```

---

## Structure des dossiers

```
biotrace/
├── app/
│   ├── auth/login/          Page de connexion
│   ├── dashboard/           Tableau de bord (stats + envois récents)
│   ├── envoi/
│   │   ├── nouveau/         Formulaire nouvel envoi + scanner
│   │   └── [id]/            Détail envoi + timeline + réception
│   ├── reception/           Page réception rapide (scan bordereau)
│   ├── historique/          Liste complète avec filtres + pagination
│   └── admin/               Gestion sites partenaires + utilisateurs
├── components/
│   ├── layout/Sidebar.tsx   Navigation latérale
│   └── scanner/             Composant scanner caméra
├── lib/
│   ├── db.ts                Connexion Neon + helpers SQL
│   ├── auth.ts              Configuration NextAuth
│   ├── actions.ts           Server Actions (mutations)
│   └── schema.sql           Schéma PostgreSQL complet
└── types/index.ts           Types TypeScript + constantes
```

---

## Fonctionnalités v1

### Traçabilité complète
- ✅ Création d'un envoi avec sélection du laboratoire destinataire
- ✅ Scan des codes-barres tubes via caméra (mobile) ou lecteur USB filaire
- ✅ Horodatage automatique de chaque étape (départ, transit, réception)
- ✅ Enregistrement de l'opérateur à chaque étape
- ✅ Gestion des conditions de transport (température)
- ✅ Confirmation de réception avec conformité OK / Non conforme
- ✅ Motifs de non-conformité normalisés (hémolyse, coagulation, etc.)
- ✅ Journal d'audit complet de toutes les actions

### Dashboard
- ✅ Compteurs en temps réel (en cours, reçus, en retard, non conformes)
- ✅ Alerte automatique si dépassement du délai de transport
- ✅ Liste des envois récents avec statuts colorés
- ✅ Historique filtrable par statut et recherche textuelle

### Multi-tenant SaaS
- ✅ Chaque laboratoire a ses propres données isolées
- ✅ Gestion des utilisateurs par rôle (technicien / responsable / admin)
- ✅ Paramétrage des sites partenaires avec délais max personnalisables

---

## Variables d'environnement

| Variable | Description |
|---|---|
| `DATABASE_URL` | URL de connexion Neon PostgreSQL |
| `NEXTAUTH_URL` | URL de l'application (ex: https://biotrace.fr) |
| `NEXTAUTH_SECRET` | Secret JWT — générer avec `openssl rand -base64 32` |

---

## Déploiement Vercel

```bash
# Configurer les variables dans Vercel Dashboard
# puis déployer depuis GitHub (push sur main)
vercel --prod
```

---

## Roadmap v2

- [ ] Génération PDF des bordereaux horodatés (jsPDF)
- [ ] Notifications email lors des retards (Resend + cron Vercel)
- [ ] Import/export CSV des historiques
- [ ] API REST pour intégration SGL (Système de Gestion de Laboratoire)
- [ ] Statistiques avancées (temps moyen de transport par site, taux NC)
- [ ] Page publique de suivi par numéro de bordereau (sans connexion)
- [ ] Gestion de la facturation Stripe (plan Pro 29€/mois)
- [ ] Certification HDS pour les données de santé

---

## Monétisation

| Plan | Prix | Limites |
|---|---|---|
| Freemium | Gratuit | 1 site, 50 envois/mois |
| Pro | 29€/mois | Sites illimités, envois illimités, export PDF |
| Entreprise | Sur devis | API, intégration SGL, SLA, support dédié |
