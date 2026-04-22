import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import sql, { getEnvoisByOrg, getStatsOrg } from '@/lib/db'
import Link from 'next/link'
import { STATUT_LABELS, PRIORITE_LABELS, type Statut, type Priorite } from '@/types'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'

export const metadata = { title: 'Tableau de bord' }

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect('/auth/login')

  const orgId = session.user.orgId
  const [stats, envois] = await Promise.all([
    getStatsOrg(orgId),
    getEnvoisByOrg(orgId, 20),
  ])

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Tableau de bord</div>
          <div className="page-subtitle">Envois des 30 derniers jours</div>
        </div>
        <Link href="/envoi/nouveau" className="btn btn-primary">
          <IconPlus /> Nouvel envoi
        </Link>
      </div>

      <div className="page-body">
        {/* Stats */}
        <div className="stats-grid">
          <StatCard value={stats.total ?? 0} label="Total envois" color="var(--text-primary)" />
          <StatCard value={stats.en_cours ?? 0} label="En cours" color="var(--accent)" />
          <StatCard value={stats.recus ?? 0} label="Réceptionnés" color="var(--green)" />
          <StatCard value={stats.en_retard ?? 0} label="En retard" color="var(--red)" />
          <StatCard value={stats.non_conformes ?? 0} label="Non conformes" color="var(--amber)" />
        </div>

        {/* Alerte retards */}
        {Number(stats.en_retard) > 0 && (
          <div className="alert alert-warning" style={{ marginBottom: 20 }}>
            <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16" style={{ flexShrink: 0, marginTop: 1 }}>
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span><strong>{stats.en_retard} envoi{Number(stats.en_retard) > 1 ? 's' : ''}</strong> dépass{Number(stats.en_retard) > 1 ? 'ent' : 'e'} le délai maximum de transport.</span>
          </div>
        )}

        {/* Table envois récents */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Envois récents</span>
            <Link href="/historique" className="btn btn-ghost btn-sm">Voir tout</Link>
          </div>
          <div className="table-wrapper">
            {envois.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">🧪</span>
                <div className="empty-title">Aucun envoi pour le moment</div>
                <p style={{ fontSize: 13 }}>Créez votre premier envoi en cliquant sur "Nouvel envoi"</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Bordereau</th>
                    <th>Destination</th>
                    <th>Priorité</th>
                    <th>Tubes</th>
                    <th>Statut</th>
                    <th>Départ</th>
                  </tr>
                </thead>
                <tbody>
                  {envois.map((e: any) => (
                    <tr key={e.id}>
                      <td>
                        <Link href={`/envoi/${e.id}`} className="table-link">
                          {e.numero_bordereau}
                        </Link>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{e.site_dest_nom}</td>
                      <td>
                        <span className={`badge badge-${e.priorite}`}>
                          {PRIORITE_LABELS[e.priorite as Priorite] ?? e.priorite}
                        </span>
                      </td>
                      <td style={{ fontVariantNumeric: 'tabular-nums' }}>{e.nombre_tubes}</td>
                      <td>
                        <span className={`badge badge-${e.statut}`}>
                          <span className="badge-dot" style={{ background: 'currentColor' }} />
                          {STATUT_LABELS[e.statut as Statut] ?? e.statut}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                        {e.depart_at
                          ? formatDistanceToNow(new Date(e.depart_at), { addSuffix: true, locale: fr })
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

function StatCard({ value, label, color }: { value: number | string; label: string; color: string }) {
  return (
    <div className="stat-card">
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

function IconPlus() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16">
      <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd"/>
    </svg>
  )
}
