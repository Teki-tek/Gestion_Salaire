"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmployeValidation = void 0;
const zod_1 = require("zod");
exports.EmployeValidation = zod_1.z.object({
    nomComplet: zod_1.z.string().min(2, 'Le nom complet est requis.'),
    poste: zod_1.z.string().min(2, 'Le poste est requis.'),
    typeContrat: zod_1.z.string(),
    tauxSalaire: zod_1.z.number().min(0, 'Le taux/salaire doit être positif.'),
    coordBancaire: zod_1.z.string().optional(),
    actif: zod_1.z.boolean(),
    entrepriseId: zod_1.z.number()
});
