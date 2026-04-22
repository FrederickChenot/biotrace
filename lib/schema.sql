-- ============================================================
-- BioTrace — schéma PostgreSQL (Neon)
-- Multi-tenant : chaque labo a son organisation
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- Organisations (labos clients)
-- ============================================================
CREATE TABLE organisations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom         TEXT NOT NULL,
  finess      TEXT,                    -- N° FINESS établissement
  adresse     TEXT,
  telephone   TEXT,
  email       TEXT,
  plan        TEXT NOT NULL DEFAULT 'freemium', -- freemium | pro | entreprise
  actif       BOOLEAN NOT NULL DEFAULT true,
  cree_le     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  mis_a_jour  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Utilisateurs
-- ============================================================
CREATE TABLE utilisateurs (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  email          TEXT NOT NULL UNIQUE,
  nom            TEXT NOT NULL,
  prenom         TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'technicien', -- technicien | responsable | admin
  mot_de_passe   TEXT NOT NULL,                      -- hash bcrypt
  actif          BOOLEAN NOT NULL DEFAULT true,
  cree_le        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_utilisateurs_org ON utilisateurs(organisation_id);
CREATE INDEX idx_utilisateurs_email ON utilisateurs(email);

-- ============================================================
-- Sites partenaires (labos destinataires)
-- ============================================================
CREATE TABLE sites_partenaires (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  nom             TEXT NOT NULL,
  code            TEXT NOT NULL,       -- code court pour QR / scan
  adresse         TEXT,
  telephone       TEXT,
  delai_max_min   INTEGER DEFAULT 240, -- délai max transport en minutes
  actif           BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX idx_sites_org ON sites_partenaires(organisation_id);

-- ============================================================
-- Envois (cœur du système)
-- ============================================================
CREATE TABLE envois (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id   UUID NOT NULL REFERENCES organisations(id),
  numero_bordereau  TEXT NOT NULL,           -- généré auto : BT-YYYYMMDD-XXXX
  site_dest_id      UUID REFERENCES sites_partenaires(id),
  site_dest_nom     TEXT NOT NULL,           -- dénormalisé pour historique
  statut            TEXT NOT NULL DEFAULT 'en_preparation',
  -- en_preparation | expedie | en_transit | recu | non_conforme | annule

  -- Départ
  depart_at         TIMESTAMPTZ,
  depart_user_id    UUID REFERENCES utilisateurs(id),
  depart_user_nom   TEXT,
  depart_notes      TEXT,

  -- Transport (optionnel)
  transport_at      TIMESTAMPTZ,
  transport_user_id UUID REFERENCES utilisateurs(id),
  transporteur      TEXT,
  temperature       TEXT,               -- ex: "2-8°C", "ambiant"

  -- Réception
  reception_at      TIMESTAMPTZ,
  reception_user_id UUID REFERENCES utilisateurs(id),
  reception_user_nom TEXT,
  reception_notes   TEXT,
  conforme          BOOLEAN,
  motif_nc          TEXT,               -- motif non-conformité

  -- Métadonnées
  nombre_tubes      INTEGER DEFAULT 0,
  priorite          TEXT DEFAULT 'normal', -- normal | urgent | stat
  cree_le           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  mis_a_jour        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_envois_org ON envois(organisation_id);
CREATE INDEX idx_envois_statut ON envois(statut);
CREATE INDEX idx_envois_bordereau ON envois(numero_bordereau);
CREATE INDEX idx_envois_depart ON envois(depart_at DESC);

-- ============================================================
-- Échantillons (tubes / prélèvements dans un envoi)
-- ============================================================
CREATE TABLE echantillons (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  envoi_id    UUID NOT NULL REFERENCES envois(id) ON DELETE CASCADE,
  code_barre  TEXT NOT NULL,
  type_tube   TEXT,                    -- ex: "EDTA", "Sec", "Citraté"
  patient_id  TEXT,                    -- N° patient anonymisé ou IPP
  analyse     TEXT,                    -- ex: "NFS", "Coag", "Biochimie"
  notes       TEXT,
  scanne_le   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_echantillons_envoi ON echantillons(envoi_id);
CREATE INDEX idx_echantillons_code ON echantillons(code_barre);

-- ============================================================
-- Journal d'audit (toutes les actions tracées)
-- ============================================================
CREATE TABLE audit_log (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID REFERENCES organisations(id),
  envoi_id        UUID REFERENCES envois(id),
  user_id         UUID REFERENCES utilisateurs(id),
  user_nom        TEXT,
  action          TEXT NOT NULL,        -- DEPART, RECEPTION, SCAN, MODIF...
  details         JSONB,
  ip_address      TEXT,
  cree_le         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_envoi ON audit_log(envoi_id);
CREATE INDEX idx_audit_org ON audit_log(organisation_id);
CREATE INDEX idx_audit_date ON audit_log(cree_le DESC);

-- ============================================================
-- Fonction auto-update mis_a_jour
-- ============================================================
CREATE OR REPLACE FUNCTION update_mis_a_jour()
RETURNS TRIGGER AS $$
BEGIN NEW.mis_a_jour = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_envois_update
  BEFORE UPDATE ON envois
  FOR EACH ROW EXECUTE FUNCTION update_mis_a_jour();

CREATE TRIGGER trg_orgs_update
  BEFORE UPDATE ON organisations
  FOR EACH ROW EXECUTE FUNCTION update_mis_a_jour();

-- ============================================================
-- Données de démo (à supprimer en prod)
-- ============================================================
INSERT INTO organisations (id, nom, finess, plan) VALUES
  ('00000000-0000-0000-0000-000000000001', 'CH Emile Durkheim – Épinal', '880000001', 'pro');

INSERT INTO sites_partenaires (organisation_id, nom, code, delai_max_min) VALUES
  ('00000000-0000-0000-0000-000000000001', 'CHU Nancy – Biochimie', 'CHU-NC', 180),
  ('00000000-0000-0000-0000-000000000001', 'Cerba – Paris', 'CERBA', 480),
  ('00000000-0000-0000-0000-000000000001', 'Biomnis – Lyon', 'BIOMNIS', 360);
