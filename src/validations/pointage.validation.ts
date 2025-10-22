import { z } from 'zod';

export const PointageValidation = z.object({
  employeId: z.number().min(1, 'L\'employé est requis.'),
  date: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: 'La date doit être valide.'
  }),
  heureArrivee: z.string().optional(),
  heureDepart: z.string().optional(),
  totalHeures: z.number().min(0, 'Les heures totales doivent être positives.').optional(),
  statut: z.enum(['PRESENT', 'ABSENT', 'RETARD', 'CONGE'], {
    message: 'Le statut doit être PRESENT, ABSENT, RETARD ou CONGE.'
  }),
  commentaires: z.string().optional()
});

export const PointageArriveeValidation = z.object({
  employeId: z.number().min(1, 'L\'employé est requis.'),
  date: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: 'La date doit être valide.'
  }),
  heureArrivee: z.string().refine((heure) => {
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(heure);
  }, {
    message: 'L\'heure d\'arrivée doit être au format HH:MM.'
  }),
  statut: z.enum(['PRESENT', 'RETARD']).optional()
});

export const PointageDepartValidation = z.object({
  pointageId: z.number().min(1, 'L\'ID du pointage est requis.'),
  heureDepart: z.string().refine((heure) => {
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(heure);
  }, {
    message: 'L\'heure de départ doit être au format HH:MM.'
  })
});