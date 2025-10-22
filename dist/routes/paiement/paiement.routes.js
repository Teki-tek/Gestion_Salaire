"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const client_1 = require("@prisma/client");
const textes_enum_1 = require("../../enums/textes.enum");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const router = express_1.default.Router();
const prisma = new client_1.PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';
// Middleware de vérification du rôle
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
// Lister tous les paiements
router.get('/', verifierRole(['ADMIN', 'CAISSIER', 'SUPER_ADMIN']), async (req, res) => {
    try {
        const utilisateur = req.utilisateur;
        let whereClause = {};
        if (utilisateur.role !== 'SUPER_ADMIN') {
            // Pour les autres rôles, filtrer par entreprise de l'utilisateur
            // On doit récupérer l'entrepriseId via les relations
            const utilisateurData = await prisma.utilisateur.findUnique({
                where: { id: utilisateur.id },
                select: { entrepriseId: true }
            });
            if (!utilisateurData) {
                return res.status(404).json({ message: 'Utilisateur non trouvé.' });
            }
            whereClause = {
                bulletin: {
                    employe: {
                        entrepriseId: utilisateurData.entrepriseId
                    }
                }
            };
        }
        const paiements = await prisma.paiement.findMany({
            where: whereClause,
            include: {
                bulletin: {
                    include: {
                        employe: {
                            select: { nomComplet: true }
                        }
                    }
                }
            },
            orderBy: { datePaiement: 'desc' }
        });
        // Formater les données pour le frontend
        const paiementsFormates = paiements.map(paiement => ({
            id: paiement.id,
            montant: paiement.montant,
            mode: paiement.modePaiement,
            date: paiement.datePaiement.toISOString().split('T')[0], // Format YYYY-MM-DD
            employeNom: paiement.bulletin.employe.nomComplet
        }));
        return res.json(paiementsFormates);
    }
    catch (error) {
        console.error('Erreur paiement:', error);
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
// Enregistrer un paiement
router.post('/', verifierRole(['ADMIN', 'CAISSIER', 'SUPER_ADMIN']), async (req, res) => {
    try {
        const { bulletinId, montant, modePaiement } = req.body;
        // Ajoute la logique métier pour enregistrer le paiement et mettre à jour le statut du bulletin
        // Exemple simplifié :
        const paiement = await prisma.paiement.create({
            data: { bulletinId, montant, modePaiement }
        });
        await prisma.bulletin.update({
            where: { id: bulletinId },
            data: { statut: 'PAYE' }
        });
        return res.status(201).json({ message: 'Paiement enregistré.', paiement });
    }
    catch (error) {
        console.error('Erreur paiement:', error);
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
// Récupérer les paiements par bulletinId
router.get('/:bulletinId', verifierRole(['ADMIN', 'CAISSIER', 'SUPER_ADMIN']), async (req, res) => {
    try {
        const bulletinId = Number(req.params.bulletinId);
        const paiements = await prisma.paiement.findMany({ where: { bulletinId } });
        return res.json(paiements);
    }
    catch (error) {
        console.error('Erreur paiement:', error);
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
exports.default = router;
