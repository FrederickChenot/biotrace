import { neon } from '@neondatabase/serverless'

const sql = neon(process.env.DATABASE_URL!)

export default sql

// ============================================================
// Helpers requêtes fréquentes
// ============================================================

export async function getEnvoisByOrg(orgId: string, limit = 50) {
  return sql`
    SELECT e.*,
      (SELECT COUNT(*) FROM echantillons ec WHERE ec.envoi_id = e.id) AS nb_echantillons
    FROM envois e
    WHERE e.organisation_id = ${orgId}
    ORDER BY e.cree_le DESC
    LIMIT ${limit}
  `
}

export async function getEnvoiById(id: string, orgId: string) {
  const [envoi] = await sql`
    SELECT * FROM envois
    WHERE id = ${id} AND organisation_id = ${orgId}
  `
  if (!envoi) return null
  const echantillons = await sql`
    SELECT * FROM echantillons WHERE envoi_id = ${id} ORDER BY scanne_le ASC
  `
  return { ...envoi, echantillons }
}

export async function getSitesPartenaires(orgId: string) {
  return sql`
    SELECT * FROM sites_partenaires
    WHERE organisation_id = ${orgId} AND actif = true
    ORDER BY nom ASC
  `
}

export async function genererNumeroBordereau(orgId: string): Promise<string> {
  const date = new Date()
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, '')
  const [{ count }] = await sql`
    SELECT COUNT(*) as count FROM envois
    WHERE organisation_id = ${orgId}
      AND DATE(cree_le) = CURRENT_DATE
  `
  const seq = String(Number(count) + 1).padStart(4, '0')
  return `BT-${ymd}-${seq}`
}

export async function logAudit(params: {
  orgId: string
  envoi_id?: string
  userId?: string
  userNom?: string
  action: string
  details?: Record<string, unknown>
  ip?: string
}) {
  await sql`
    INSERT INTO audit_log (organisation_id, envoi_id, user_id, user_nom, action, details, ip_address)
    VALUES (
      ${params.orgId}, ${params.envoi_id ?? null},
      ${params.userId ?? null}, ${params.userNom ?? null},
      ${params.action}, ${JSON.stringify(params.details ?? {})},
      ${params.ip ?? null}
    )
  `
}

export async function getStatsOrg(orgId: string) {
  const [stats] = await sql`
    SELECT
      COUNT(*) FILTER (WHERE statut != 'annule') AS total,
      COUNT(*) FILTER (WHERE statut = 'en_preparation') AS en_preparation,
      COUNT(*) FILTER (WHERE statut = 'expedie' OR statut = 'en_transit') AS en_cours,
      COUNT(*) FILTER (WHERE statut = 'recu') AS recus,
      COUNT(*) FILTER (WHERE statut = 'non_conforme') AS non_conformes,
      COUNT(*) FILTER (WHERE statut = 'expedie'
        AND depart_at < NOW() - INTERVAL '1 minute' * (
          SELECT COALESCE(MAX(sp.delai_max_min), 240)
          FROM sites_partenaires sp
          WHERE sp.id = envois.site_dest_id
        )
      ) AS en_retard
    FROM envois
    WHERE organisation_id = ${orgId}
      AND cree_le > NOW() - INTERVAL '30 days'
  `
  return stats
}
