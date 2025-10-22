"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const pdfkit_1 = __importDefault(require("pdfkit"));
const prisma_1 = __importDefault(require("../../prisma"));
const router = express_1.default.Router();
// Générer un reçu de paiement PDF
router.get('/recu/:paiementId', async (req, res) => {
    try {
        const paiementId = Number(req.params.paiementId);
        const paiement = await prisma_1.default.paiement.findUnique({
            where: { id: paiementId },
            include: { bulletin: { include: { employe: true, cyclePaie: true } } }
        });
        if (!paiement)
            return res.status(404).json({ message: 'Paiement non trouvé.' });
        const doc = new pdfkit_1.default();
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'inline; filename=recu_paiement.pdf');
        doc.pipe(res);
        doc.fontSize(20).text('Reçu de Paiement', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text(`Date : ${paiement.datePaiement.toLocaleString()}`);
        doc.text(`Montant : ${paiement.montant} ${paiement.bulletin.cyclePaie ? paiement.bulletin.cyclePaie.typePeriode : ''}`);
        doc.text(`Mode de paiement : ${paiement.modePaiement}`);
        doc.text(`Employé : ${paiement.bulletin.employe.nomComplet}`);
        doc.text(`Cycle de paie : ${paiement.bulletin.cyclePaie ? paiement.bulletin.cyclePaie.typePeriode : ''}`);
        doc.text(`Entreprise : ${paiement.bulletin.cyclePaie ? paiement.bulletin.cyclePaie.entrepriseId : ''}`);
        doc.end();
    }
    catch (error) {
        console.error('Erreur PDF:', error);
        res.status(500).json({ message: 'Erreur lors de la génération du PDF.' });
    }
});
exports.default = router;
