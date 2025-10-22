"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const utilisateur_repository_1 = require("../repositories/utilisateur.repository");
const utilisateur_validation_1 = require("../validations/utilisateur.validation");
const textes_enum_1 = require("../enums/textes.enum");
const router = express_1.default.Router();
const utilisateurRepo = new utilisateur_repository_1.UtilisateurRepository();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';
// Inscription
router.post('/inscription', async (req, res) => {
    try {
        const validation = utilisateur_validation_1.UtilisateurValidation.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ message: validation.error.issues[0].message });
        }
        const { prenom, nom, email, motDePasse, role, entrepriseId } = req.body;
        const utilisateurExistant = await utilisateurRepo.trouverParEmail(email);
        if (utilisateurExistant) {
            return res.status(400).json({ message: 'Email déjà utilisé.' });
        }
        const hash = await bcryptjs_1.default.hash(motDePasse, 10);
        const nouvelUtilisateur = await utilisateurRepo.creerUtilisateur({ prenom, nom, email, motDePasse: hash, role, entrepriseId });
        return res.status(201).json({ message: textes_enum_1.TextesApplication.UTILISATEUR_CREE, utilisateur: nouvelUtilisateur });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_INSCRIPTION });
    }
});
// Création utilisateur (pour dashboard)
router.post('/utilisateurs', async (req, res) => {
    try {
        const validation = utilisateur_validation_1.UtilisateurValidation.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ message: validation.error.issues[0].message });
        }
        const { prenom, nom, email, motDePasse, role, entrepriseId } = req.body;
        const utilisateurExistant = await utilisateurRepo.trouverParEmail(email);
        if (utilisateurExistant) {
            return res.status(400).json({ message: 'Email déjà utilisé.' });
        }
        const hash = await bcryptjs_1.default.hash(motDePasse, 10);
        const nouvelUtilisateur = await utilisateurRepo.creerUtilisateur({ prenom, nom, email, motDePasse: hash, role, entrepriseId });
        return res.status(201).json({ message: textes_enum_1.TextesApplication.UTILISATEUR_CREE, utilisateur: nouvelUtilisateur });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_INSCRIPTION });
    }
});
// Connexion
router.post('/connexion', async (req, res) => {
    try {
        const { email, motDePasse } = req.body;
        const utilisateur = await utilisateurRepo.trouverParEmail(email);
        if (!utilisateur) {
            return res.status(401).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
        }
        const match = await bcryptjs_1.default.compare(motDePasse, utilisateur.motDePasse);
        if (!match) {
            return res.status(401).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
        }
        const token = jsonwebtoken_1.default.sign({ id: utilisateur.id, role: utilisateur.role }, JWT_SECRET, { expiresIn: '1d' });
        return res.status(200).json({ token, utilisateur });
    }
    catch (error) {
        console.error('Erreur lors de connexion:', error);
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
exports.default = router;
