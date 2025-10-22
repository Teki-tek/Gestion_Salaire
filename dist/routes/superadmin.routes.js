"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const entreprise_repository_1 = require("../repositories/entreprise.repository");
const textes_enum_1 = require("../enums/textes.enum");
const statut_entreprise_enum_1 = require("../enums/statut-entreprise.enum");
const router = express_1.default.Router();
const entrepriseRepo = new entreprise_repository_1.EntrepriseRepository();
// Lister les entreprises en attente
router.get('/demandes', async (req, res) => {
    try {
        const entreprises = await entrepriseRepo.listerEntreprises();
        const enAttente = entreprises.filter(e => e.statut === statut_entreprise_enum_1.StatutEntreprise.EN_ATTENTE);
        return res.status(200).json(enAttente);
    }
    catch (error) {
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
// Approuver ou rejeter une entreprise
router.post('/demande/:id', async (req, res) => {
    const { id } = req.params;
    const { approuver } = req.body;
    try {
        const statut = approuver ? statut_entreprise_enum_1.StatutEntreprise.APPROUVEE : statut_entreprise_enum_1.StatutEntreprise.REJETEE;
        const entreprise = await entrepriseRepo.mettreAJourEntreprise(Number(id), { statut });
        return res.status(200).json({ message: approuver ? textes_enum_1.TextesApplication.ENTREPRISE_APPROUVEE : textes_enum_1.TextesApplication.ENTREPRISE_REJETEE, entreprise });
    }
    catch (error) {
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
exports.default = router;
