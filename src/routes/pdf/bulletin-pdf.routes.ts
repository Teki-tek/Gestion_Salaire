import express from 'express';
import PDFDocument from 'pdfkit';
import prisma from '../../prisma';

const router = express.Router();

// Générer un PDF pour tous les bulletins d’un cycle de paie
router.get('/bulletins/:cyclePaieId', async (req, res) => {
  try {
    const cyclePaieId = Number(req.params.cyclePaieId);
    const bulletins = await prisma.bulletin.findMany({
      where: { cyclePaieId },
      include: { employe: true, cyclePaie: true }
    });
    if (!bulletins || bulletins.length === 0) {
      return res.status(404).json({ message: 'Aucun bulletin trouvé pour ce cycle.' });
    }

    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=bulletins_cycle.pdf');
    doc.pipe(res);

    doc.fontSize(20).text('Bulletins de Paie - Cycle', { align: 'center' });
    doc.moveDown();

    bulletins.forEach((bulletin, idx) => {
      doc.fontSize(14).text(`Bulletin #${idx + 1}`);
      doc.fontSize(12).text(`Employé : ${bulletin.employe.nomComplet}`);
      doc.text(`Poste : ${bulletin.employe.poste}`);
      doc.text(`Type de contrat : ${bulletin.employe.typeContrat}`);
      doc.text(`Cycle de paie : ${bulletin.cyclePaie.typePeriode}`);
      doc.text(`Période : du ${bulletin.cyclePaie.dateDebut.toLocaleDateString()} au ${bulletin.cyclePaie.dateFin.toLocaleDateString()}`);
      doc.text(`Brut : ${bulletin.brut}`);
      doc.text(`Déductions : ${bulletin.deductions}`);
      doc.text(`Net à payer : ${bulletin.net}`);
      doc.text(`Statut : ${bulletin.statut}`);
      doc.moveDown();
      doc.moveDown();
    });

    doc.end();
  } catch (error) {
    console.error('Erreur PDF bulletins cycle:', error);
    res.status(500).json({ message: 'Erreur lors de la génération du PDF.' });
  }
});

// Générer un bulletin de paie PDF pour un employé
router.get('/bulletin/:bulletinId', async (req, res) => {
  try {
    const bulletinId = Number(req.params.bulletinId);
    const bulletin = await prisma.bulletin.findUnique({
      where: { id: bulletinId },
      include: { employe: true, cyclePaie: true }
    });
    if (!bulletin) return res.status(404).json({ message: 'Bulletin non trouvé.' });

    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=bulletin_paie.pdf');
    doc.pipe(res);

    doc.fontSize(20).text('Bulletin de Paie', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Employé : ${bulletin.employe.nomComplet}`);
    doc.text(`Poste : ${bulletin.employe.poste}`);
    doc.text(`Type de contrat : ${bulletin.employe.typeContrat}`);
    doc.text(`Cycle de paie : ${bulletin.cyclePaie.typePeriode}`);
    doc.text(`Période : du ${bulletin.cyclePaie.dateDebut.toLocaleDateString()} au ${bulletin.cyclePaie.dateFin.toLocaleDateString()}`);
    doc.text(`Brut : ${bulletin.brut}`);
    doc.text(`Déductions : ${bulletin.deductions}`);
    doc.text(`Net à payer : ${bulletin.net}`);
    doc.text(`Statut : ${bulletin.statut}`);
    doc.end();
  } catch (error) {
    console.error('Erreur PDF bulletin:', error);
    res.status(500).json({ message: 'Erreur lors de la génération du PDF.' });
  }
});

// Fonction utilitaire pour générer les bulletins d'un cycle de paie
const generateBulletinsPDF = async (cyclePaieId: number, res: any) => {
  try {
    const bulletins = await prisma.bulletin.findMany({
      where: { cyclePaieId },
      include: { employe: true, cyclePaie: true }
    });
    if (!bulletins || bulletins.length === 0) {
      return res.status(404).json({ message: 'Aucun bulletin trouvé pour ce cycle.' });
    }

    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=bulletins_cycle.pdf');
    doc.pipe(res);

    doc.fontSize(20).text('Bulletins de Paie - Cycle', { align: 'center' });
    doc.moveDown();

    bulletins.forEach((bulletin, idx) => {
      doc.fontSize(14).text(`Bulletin #${idx + 1}`);
      doc.fontSize(12).text(`Employé : ${bulletin.employe.nomComplet}`);
      doc.text(`Poste : ${bulletin.employe.poste}`);
      doc.text(`Type de contrat : ${bulletin.employe.typeContrat}`);
      doc.text(`Cycle de paie : ${bulletin.cyclePaie.typePeriode}`);
      doc.text(`Période : du ${bulletin.cyclePaie.dateDebut.toLocaleDateString()} au ${bulletin.cyclePaie.dateFin.toLocaleDateString()}`);
      doc.text(`Brut : ${bulletin.brut}`);
      doc.text(`Déductions : ${bulletin.deductions}`);
      doc.text(`Net à payer : ${bulletin.net}`);
      doc.text(`Statut : ${bulletin.statut}`);
      doc.moveDown();
      doc.moveDown();
    });

    doc.end();
  } catch (error) {
    console.error('Erreur PDF bulletins cycle:', error);
    res.status(500).json({ message: 'Erreur lors de la génération du PDF.' });
  }
};

// Générer un PDF pour tous les bulletins d’un cycle de paie
router.get('/bulletins/:cyclePaieId', async (req, res) => {
  const cyclePaieId = Number(req.params.cyclePaieId);
  await generateBulletinsPDF(cyclePaieId, res);
});

// Générer un bulletin de paie PDF pour un employé
router.get('/bulletin/:bulletinId', async (req, res) => {
  try {
    const bulletinId = Number(req.params.bulletinId);
    const bulletin = await prisma.bulletin.findUnique({
      where: { id: bulletinId },
      include: { employe: true, cyclePaie: true }
    });
    if (!bulletin) return res.status(404).json({ message: 'Bulletin non trouvé.' });

    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=bulletin_paie.pdf');
    doc.pipe(res);

    doc.fontSize(20).text('Bulletin de Paie', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Employé : ${bulletin.employe.nomComplet}`);
    doc.text(`Poste : ${bulletin.employe.poste}`);
    doc.text(`Type de contrat : ${bulletin.employe.typeContrat}`);
    doc.text(`Cycle de paie : ${bulletin.cyclePaie.typePeriode}`);
    doc.text(`Période : du ${bulletin.cyclePaie.dateDebut.toLocaleDateString()} au ${bulletin.cyclePaie.dateFin.toLocaleDateString()}`);
    doc.text(`Brut : ${bulletin.brut}`);
    doc.text(`Déductions : ${bulletin.deductions}`);
    doc.text(`Net à payer : ${bulletin.net}`);
    doc.text(`Statut : ${bulletin.statut}`);
    doc.end();
  } catch (error) {
    console.error('Erreur PDF bulletin:', error);
    res.status(500).json({ message: 'Erreur lors de la génération du PDF.' });
  }
});

export default router;
