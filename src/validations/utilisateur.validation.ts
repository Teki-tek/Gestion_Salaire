import { z } from 'zod';

export const UtilisateurValidation = z.object({
  prenom: z.string().min(2, 'Le prénom est requis.'),
  nom: z.string().min(2, 'Le nom est requis.'),
  email: z.string().email('Email invalide.'),
  motDePasse: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères.'),
  role: z.string(),
  entrepriseId: z.number().optional().nullable()
});
