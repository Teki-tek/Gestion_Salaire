import { z } from 'zod';

export const EntrepriseValidation = z.object({
  nom: z.string().min(2, "Le nom de l'entreprise est requis."),
  email: z.string().email('Email invalide.').optional(),
  telephone: z.string().optional(),
  devise: z.string().min(2, 'La devise est requise.'),
  typePeriode: z.string(),
  adresse: z.string().optional(),
  couleur: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Couleur invalide (format hexadécimal requis).'),
  logo: z.string().optional()
});

export const AdminValidation = z.object({
  prenom: z.string().min(2, 'Le prénom est requis.'),
  nom: z.string().min(2, 'Le nom est requis.'),
  email: z.string().email('Email invalide.'),
  motDePasse: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères.')
});

export const EntrepriseAdminValidation = z.object({
  entreprise: EntrepriseValidation,
  admin: AdminValidation
});
