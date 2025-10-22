"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EntrepriseAdminValidation = exports.AdminValidation = exports.EntrepriseValidation = void 0;
const zod_1 = require("zod");
exports.EntrepriseValidation = zod_1.z.object({
    nom: zod_1.z.string().min(2, "Le nom de l'entreprise est requis."),
    email: zod_1.z.string().email('Email invalide.').optional(),
    telephone: zod_1.z.string().optional(),
    devise: zod_1.z.string().min(2, 'La devise est requise.'),
    typePeriode: zod_1.z.string(),
    adresse: zod_1.z.string().optional()
});
exports.AdminValidation = zod_1.z.object({
    prenom: zod_1.z.string().min(2, 'Le prénom est requis.'),
    nom: zod_1.z.string().min(2, 'Le nom est requis.'),
    email: zod_1.z.string().email('Email invalide.'),
    motDePasse: zod_1.z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères.')
});
exports.EntrepriseAdminValidation = zod_1.z.object({
    entreprise: exports.EntrepriseValidation,
    admin: exports.AdminValidation
});
