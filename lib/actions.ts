'use server'

import { auth } from '@/lib/auth'
import sql, { genererNumeroBordereau, logAudit } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

// ============================================================
// Créer un nouvel envoi
// ============================================================
export async function creerEnvoi(formData: FormData) {
  const session = await auth()
  if (!session?.user) redirect('/auth/login')

  const orgId = session.user.orgId
  const bordereau = await genererNumeroBordereau(orgId)

  const [envoi] = await sql`
    INSERT INTO envois (
      organisation_id, numero_bordereau,
      site_dest_id, site_dest_nom,
      priorite, nombre_tubes,
      depart_at, depart_user_id, depart_user_nom, depart_notes,
      transporteur, temperature, statut
    ) VALUES (
      ${orgId}, ${bordereau},
      ${formData.get('site_dest_id') as string || null},
      ${formData.get('site_dest_nom') as string},
      ${formData.get('priorite') as string || 'normal'},
      ${parseInt(formData.get('nombre_tubes') as string) || 0},
      NOW(),
      ${session.user.id ?? null},
      ${session.user.name ?? ''},
      ${formData.get('depart_notes') as string || null},
      ${formData.get('transporteur') as string || null},
      ${formData.get('temperature') as string || null},
      'expedie'
    )
    RETURNING id
  `

  await logAudit({
    orgId,
    envoi_id: envoi.id,
    userId: session.user.id,
    userNom: session.user.name ?? '',
    action: 'DEPART',
    details: { bordereau, site: formData.get('site_dest_nom') },
  })

  revalidatePath('/dashboard')
  redirect(`/envoi/${envoi.id}`)
}

// ============================================================
// Ajouter des échantillons scannés
// ============================================================
export async function ajouterEchantillons(envoi_id: string, codes: string[]) {
  const session = await auth()
  if (!session?.user) throw new Error('Non authentifié')

  for (const code of codes) {
    await sql`
      INSERT INTO echantillons (envoi_id, code_barre)
      VALUES (${envoi_id}, ${code})
      ON CONFLICT DO NOTHING
    `
  }

  await sql`
    UPDATE envois SET nombre_tubes = (
      SELECT COUNT(*) FROM echantillons WHERE envoi_id = ${envoi_id}
    ) WHERE id = ${envoi_id}
  `

  revalidatePath(`/envoi/${envoi_id}`)
}

// ============================================================
// Confirmer la réception
// ============================================================
export async function confirmerReception(formData: FormData) {
  const session = await auth()
  if (!session?.user) redirect('/auth/login')

  const envoi_id = formData.get('envoi_id') as string
  const conforme = formData.get('conforme') === 'true'

  await sql`
    UPDATE envois SET
      statut = ${conforme ? 'recu' : 'non_conforme'},
      reception_at = NOW(),
      reception_user_id = ${session.user.id ?? null},
      reception_user_nom = ${session.user.name ?? ''},
      reception_notes = ${formData.get('reception_notes') as string || null},
      conforme = ${conforme},
      motif_nc = ${formData.get('motif_nc') as string || null}
    WHERE id = ${envoi_id}
      AND organisation_id = ${session.user.orgId}
  `

  await logAudit({
    orgId: session.user.orgId,
    envoi_id,
    userId: session.user.id,
    userNom: session.user.name ?? '',
    action: conforme ? 'RECEPTION_OK' : 'RECEPTION_NC',
    details: { motif_nc: formData.get('motif_nc') },
  })

  revalidatePath('/dashboard')
  revalidatePath(`/envoi/${envoi_id}`)
  redirect(`/envoi/${envoi_id}`)
}

// ============================================================
// Mettre en transit
// ============================================================
export async function mettreEnTransit(envoi_id: string) {
  const session = await auth()
  if (!session?.user) redirect('/auth/login')

  await sql`
    UPDATE envois SET
      statut = 'en_transit',
      transport_at = NOW(),
      transport_user_id = ${session.user.id ?? null}
    WHERE id = ${envoi_id}
      AND organisation_id = ${session.user.orgId}
  `

  revalidatePath(`/envoi/${envoi_id}`)
  revalidatePath('/dashboard')
}

// ============================================================
// Annuler un envoi
// ============================================================
export async function annulerEnvoi(envoi_id: string) {
  const session = await auth()
  if (!session?.user) redirect('/auth/login')

  await sql`
    UPDATE envois SET statut = 'annule'
    WHERE id = ${envoi_id}
      AND organisation_id = ${session.user.orgId}
      AND statut = 'en_preparation'
  `

  revalidatePath('/dashboard')
  redirect('/dashboard')
}
