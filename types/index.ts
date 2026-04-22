export type Statut =
  | 'en_preparation'
  | 'expedie'
  | 'en_transit'
  | 'recu'
  | 'non_conforme'
  | 'annule'

export type Priorite = 'normal' | 'urgent' | 'stat'

export const STATUT_LABELS: Record<Statut, string> = {
  en_preparation: 'En préparation',
  expedie: 'Expédié',
  en_transit: 'En transit',
  recu: 'Réceptionné',
  non_conforme: 'Non conforme',
  annule: 'Annulé',
}

export const PRIORITE_LABELS: Record<Priorite, string> = {
  normal: 'Normal',
  urgent: 'Urgent',
  stat: 'STAT',
}
