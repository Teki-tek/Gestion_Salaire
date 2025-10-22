"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UtilisateurValidation = void 0;
const zod_1 = require("zod");
exports.UtilisateurValidation = zod_1.z.object({
    prenom: zod_1.z.string().min(2, 'Le prénom est requis.'),
    nom: zod_1.z.string().min(2, 'Le nom est requis.'),
    email: zod_1.z.string().email('Email invalide.'),
    motDePasse: zod_1.z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères.'),
    role: zod_1.z.string(),
    entrepriseId: zod_1.z.number().optional()
});
