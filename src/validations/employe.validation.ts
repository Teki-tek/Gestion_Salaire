import { z } from 'zod';

export const EmployeValidation = z.object({
  nomComplet: z.string().min(2, 'Le nom complet est requis.'),
  poste: z.string().min(2, 'Le poste est requis.'),
  typeContrat: z.string(),
  tauxSalaire: z.number().min(0, 'Le taux/salaire doit être positif.'),
  coordBancaire: z.string().optional(),
  actif: z.boolean(),
  entrepriseId: z.number().optional()
});
