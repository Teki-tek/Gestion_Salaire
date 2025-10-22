"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const client_1 = require("@prisma/client");
const textes_enum_1 = require("../../enums/textes.enum");
const router = express_1.default.Router();
const prisma = new client_1.PrismaClient();
// Middleware de vérification du rôle (admin ou super-admin)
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
// Créer un bulletin de paie
router.post('/', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
    try {
        const { employeId, cyclePaieId, brut, deductions, net } = req.body;
        const nouveauBulletin = await prisma.bulletin.create({
            data: { employeId, cyclePaieId, brut, deductions, net, statut: 'BROUILLON' }
        });
        return res.status(201).json({ message: 'Bulletin créé.', bulletin: nouveauBulletin });
    }
    catch (error) {
        console.error('Erreur bulletin:', error);
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
// Lister les bulletins d'un cycle de paie
router.get('/cycle/:cyclePaieId', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
    try {
        const cyclePaieId = Number(req.params.cyclePaieId);
        const bulletins = await prisma.bulletin.findMany({ where: { cyclePaieId } });
        return res.json(bulletins);
    }
    catch (error) {
        console.error('Erreur bulletin:', error);
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
// Lister les bulletins d'un employé
router.get('/employe/:employeId', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
    try {
        const employeId = Number(req.params.employeId);
        const bulletins = await prisma.bulletin.findMany({
            where: { employeId },
            include: { cyclePaie: true }
        });
        return res.json(bulletins);
    }
    catch (error) {
        console.error('Erreur bulletin:', error);
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
exports.default = router;
