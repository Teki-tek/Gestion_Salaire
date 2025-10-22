"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const client_1 = require("@prisma/client");
const router = express_1.default.Router();
const prisma = new client_1.PrismaClient();
// Dashboard Admin
router.get('/admin', async (req, res) => {
    try {
        // Masse salariale totale
        const masseSalariale = await prisma.employe.aggregate({ _sum: { tauxSalaire: true } });
        // Montant payé
        const montantPaye = await prisma.paiement.aggregate({ _sum: { montant: true } });
        // Montant restant (somme des bulletins non payés)
        const bulletins = await prisma.bulletin.findMany();
        const montantRestant = bulletins.reduce((acc, b) => acc + (b.net || 0), 0) - (montantPaye._sum.montant || 0);
        // Employés actifs
        const employesActifs = await prisma.employe.count({ where: { actif: true } });
        // Evolution masse salariale (6 derniers mois)
        const evolution = [];
        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const start = new Date(date.getFullYear(), date.getMonth(), 1);
            const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
            const cycles = await prisma.cyclePaie.findMany({
                where: { dateFin: { gte: start, lte: end } },
                include: { bulletins: true },
            });
            const sum = cycles.reduce((acc, c) => acc + c.bulletins.reduce((a, b) => a + (b.brut || 0), 0), 0);
            evolution.push(sum);
        }
        // Prochains paiements (bulletins non payés)
        const prochainsPaiements = await prisma.bulletin.findMany({
            where: { statut: { not: 'payé' } },
            include: { employe: true, cyclePaie: true }
        });
        res.json({
            masseSalariale: masseSalariale._sum?.tauxSalaire || 0,
            montantPaye: montantPaye._sum?.montant || 0,
            montantRestant,
            employesActifs,
            evolution,
            prochainsPaiements: prochainsPaiements.map(b => ({
                id: b.id,
                nomEmploye: b.employe.nomComplet,
                montant: b.net,
                date: b.cyclePaie?.dateFin
            })),
        });
    }
    catch (error) {
        res.status(500).json({ message: 'Erreur dashboard admin', error });
    }
});
// Dashboard SuperAdmin
router.get('/superadmin', async (req, res) => {
    try {
        const entreprises = await prisma.entreprise.count();
        const utilisateurs = await prisma.utilisateur.count();
        const masseSalarialeGlobale = await prisma.employe.aggregate({ _sum: { tauxSalaire: true } });
        const montantTotalPaye = await prisma.paiement.aggregate({ _sum: { montant: true } });
        // Evolution globale (6 derniers mois)
        const evolutionGlobale = [];
        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const start = new Date(date.getFullYear(), date.getMonth(), 1);
            const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
            const cycles = await prisma.cyclePaie.findMany({
                where: { dateFin: { gte: start, lte: end } },
                include: { bulletins: true },
            });
            const sum = cycles.reduce((acc, c) => acc + c.bulletins.reduce((a, b) => a + (b.brut || 0), 0), 0);
            evolutionGlobale.push(sum);
        }
        // Entreprises en attente
        const entreprisesEnAttente = await prisma.entreprise.findMany({ where: { statut: 'EN_ATTENTE' } });
        res.json({
            entreprises,
            utilisateurs,
            masseSalarialeGlobale: masseSalarialeGlobale._sum?.tauxSalaire || 0,
            montantTotalPaye: montantTotalPaye._sum?.montant || 0,
            evolutionGlobale,
            entreprisesEnAttente: entreprisesEnAttente.map(e => ({ id: e.id, nom: e.nom })),
        });
    }
    catch (error) {
        res.status(500).json({ message: 'Erreur dashboard superadmin', error });
    }
});
exports.default = router;
