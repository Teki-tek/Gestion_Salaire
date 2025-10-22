"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const client_1 = require("@prisma/client");
const textes_enum_1 = require("../../enums/textes.enum");
const statut_entreprise_enum_1 = require("../../enums/statut-entreprise.enum");
const router = express_1.default.Router();
const prisma = new client_1.PrismaClient();
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || 'secret';
function verifierRole(roles) {
    return (req, res, next) => {
        let utilisateur = null;
        const authHeader = req.headers['authorization'];
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            try {
                const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
                if (typeof decoded === 'object' && decoded && 'role' in decoded) {
                    utilisateur = decoded;
                }
            }
            catch {
                return res.status(401).json({ message: textes_enum_1.TextesApplication.TOKEN_INVALIDE });
            }
        }
        if (!utilisateur || !roles.includes(utilisateur.role)) {
            return res.status(403).json({ message: textes_enum_1.TextesApplication.ACCES_REFUSE });
        }
        req.utilisateur = utilisateur;
        next();
    };
}
// Dashboard Super-Admin : stats globales et demandes
router.get('/superadmin', verifierRole(['SUPER_ADMIN']), async (req, res) => {
    try {
        const totalEntreprises = await prisma.entreprise.count();
        const enAttente = await prisma.entreprise.count({ where: { statut: statut_entreprise_enum_1.StatutEntreprise.EN_ATTENTE } });
        const approuvees = await prisma.entreprise.count({ where: { statut: statut_entreprise_enum_1.StatutEntreprise.APPROUVEE } });
        const rejetees = await prisma.entreprise.count({ where: { statut: statut_entreprise_enum_1.StatutEntreprise.REJETEE } });
        return res.json({ totalEntreprises, enAttente, approuvees, rejetees });
    }
    catch (error) {
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
// Dashboard Admin : stats entreprise
router.get('/admin/:entrepriseId', verifierRole(['ADMIN']), async (req, res) => {
    try {
        const entrepriseId = Number(req.params.entrepriseId);
        const entreprise = await prisma.entreprise.findUnique({ where: { id: entrepriseId } });
        const nbEmployes = await prisma.employe.count({ where: { entrepriseId, actif: true } });
        // Masse salariale, cycles, paiements à calculer selon la logique métier
        return res.json({ entreprise, nbEmployes });
    }
    catch (error) {
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
exports.default = router;
