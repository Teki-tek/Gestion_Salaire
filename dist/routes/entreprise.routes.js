"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const entreprise_repository_1 = require("../repositories/entreprise.repository");
const entreprise_validation_1 = require("../validations/entreprise.validation");
const textes_enum_1 = require("../enums/textes.enum");
const router = express_1.default.Router();
const entrepriseRepo = new entreprise_repository_1.EntrepriseRepository();
// Créer une entreprise et son administrateur
router.post('/', async (req, res) => {
    const validation = entreprise_validation_1.EntrepriseAdminValidation.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({ message: validation.error.issues[0].message });
    }
    try {
        const { entreprise, admin } = req.body;
        const resultat = await entrepriseRepo.creerEntrepriseAvecAdmin(entreprise, admin);
        return res.status(201).json({ message: textes_enum_1.TextesApplication.ENTREPRISE_CREEE, ...resultat });
    }
    catch (error) {
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_INSCRIPTION });
    }
});
// Lister toutes les entreprises
router.get('/', async (req, res) => {
    try {
        const entreprises = await entrepriseRepo.listerEntreprises();
        return res.status(200).json(entreprises);
    }
    catch (error) {
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
// Récupérer une entreprise par son ID
router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ message: 'ID invalide.' });
        }
        const entreprise = await entrepriseRepo.trouverParId(id);
        if (!entreprise) {
            return res.status(404).json({ message: 'Entreprise non trouvée.' });
        }
        return res.status(200).json(entreprise);
    }
    catch (error) {
        return res.status(500).json({ message: 'Erreur serveur.' });
    }
});
exports.default = router;
