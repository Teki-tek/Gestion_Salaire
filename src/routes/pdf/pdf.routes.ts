import express from 'express';
import PDFDocument from 'pdfkit';
import prisma from '../../prisma';

const router = express.Router();

// Générer un reçu de paiement PDF
router.get('/recu/:paiementId', async (req, res) => {
  try {
    const paiementId = Number(req.params.paiementId);
    const paiement = await prisma.paiement.findUnique({
      where: { id: paiementId },
      include: { bulletin: { include: { employe: true, cyclePaie: true } } }
    });
    if (!paiement) return res.status(404).json({ message: 'Paiement non trouvé.' });

    const doc = new PDFDocument();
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
  } catch (error) {
    console.error('Erreur PDF:', error);
    res.status(500).json({ message: 'Erreur lors de la génération du PDF.' });
  }
});

// Générer tous les bulletins d'une entreprise en PDF (lot)
router.get('/bulletins-lot/:entrepriseId', async (req, res) => {
  try {
    const entrepriseId = Number(req.params.entrepriseId);

    // Récupérer tous les bulletins de l'entreprise
    const bulletins = await prisma.bulletin.findMany({
      where: {
        employe: { entrepriseId }
      },
      include: {
        employe: true,
        cyclePaie: true
      },
      orderBy: [
        { cyclePaie: { dateDebut: 'desc' } },
        { employe: { nomComplet: 'asc' } }
      ]
    });

    if (bulletins.length === 0) {
      return res.status(404).json({ message: 'Aucun bulletin trouvé pour cette entreprise.' });
    }

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=bulletins_lot_${entrepriseId}.pdf`);

    doc.pipe(res);

    // Titre du document
    doc.fontSize(20).text('Lot de Bulletins de Salaire', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Entreprise ID: ${entrepriseId}`, { align: 'center' });
    doc.text(`Nombre de bulletins: ${bulletins.length}`, { align: 'center' });
    doc.text(`Généré le: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(2);

    // Générer chaque bulletin
    bulletins.forEach((bulletin, index) => {
      // Nouvelle page pour chaque bulletin
      if (index > 0) {
        doc.addPage();
      }

      // En-tête du bulletin
      doc.fontSize(18).text('Bulletin de Salaire', { align: 'center' });
      doc.moveDown();

      // Informations employé
      doc.fontSize(14).text('Informations Employé:', { underline: true });
      doc.fontSize(10);
      doc.text(`Nom: ${bulletin.employe.nomComplet}`);
      doc.text(`Poste: ${bulletin.employe.poste || 'Non spécifié'}`);
      doc.text(`Type de contrat: ${bulletin.employe.typeContrat}`);
      doc.moveDown();

      // Informations cycle de paie
      if (bulletin.cyclePaie) {
        doc.fontSize(14).text('Période de Paie:', { underline: true });
        doc.fontSize(10);
        doc.text(`Cycle: ${bulletin.cyclePaie.nom || bulletin.cyclePaie.typePeriode}`);
        doc.text(`Début: ${new Date(bulletin.cyclePaie.dateDebut).toLocaleDateString()}`);
        doc.text(`Fin: ${new Date(bulletin.cyclePaie.dateFin).toLocaleDateString()}`);
        doc.moveDown();
      }

      // Détails du salaire
      doc.fontSize(14).text('Détails du Salaire:', { underline: true });
      doc.fontSize(10);
      doc.text(`Salaire brut: ${bulletin.brut?.toLocaleString() || '0'} €`);
      doc.text(`Déductions: ${bulletin.deductions?.toLocaleString() || '0'} €`);
      doc.text(`Salaire net: ${bulletin.net?.toLocaleString() || '0'} €`);
      doc.moveDown();

      // Statut
      doc.fontSize(14).text('Statut:', { underline: true });
      doc.fontSize(10);
      doc.text(`Statut: ${bulletin.statut || 'Non défini'}`);
      doc.moveDown();

      // Pied de page
      doc.fontSize(8).text(`Bulletin généré automatiquement le ${new Date().toLocaleString()}`, {
        align: 'center',
        oblique: true
      });

      // Séparateur entre bulletins
      if (index < bulletins.length - 1) {
        doc.moveDown();
        doc.fontSize(10).text('─'.repeat(50), { align: 'center' });
        doc.moveDown();
      }
    });

    doc.end();
  } catch (error) {
    console.error('Erreur génération PDF lot:', error);
    res.status(500).json({ message: 'Erreur lors de la génération du PDF.' });
  }
});

// Générer la liste des paiements PDF
router.get('/liste-paiements/:entrepriseId', async (req, res) => {
  try {
    const entrepriseId = Number(req.params.entrepriseId);

    // Récupérer tous les paiements de l'entreprise
    const paiements = await prisma.paiement.findMany({
      where: {
        bulletin: {
          employe: { entrepriseId }
        }
      },
      include: {
        bulletin: {
          include: {
            employe: true,
            cyclePaie: true
          }
        }
      },
      orderBy: { datePaiement: 'desc' }
    });

    if (paiements.length === 0) {
      return res.status(404).json({ message: 'Aucun paiement trouvé pour cette entreprise.' });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=liste_paiements_${entrepriseId}.pdf`);

    doc.pipe(res);

    // Titre
    doc.fontSize(20).text('Liste des Paiements', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Entreprise ID: ${entrepriseId}`, { align: 'center' });
    doc.text(`Nombre de paiements: ${paiements.length}`, { align: 'center' });
    doc.text(`Généré le: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(2);

    // En-tête du tableau
    const tableTop = doc.y;
    const colWidths = [80, 100, 60, 80, 80];
    const rowHeight = 30;

    // En-têtes
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Employé', 50, tableTop);
    doc.text('Montant', 50 + colWidths[0], tableTop);
    doc.text('Mode', 50 + colWidths[0] + colWidths[1], tableTop);
    doc.text('Date', 50 + colWidths[0] + colWidths[1] + colWidths[2], tableTop);
    doc.text('Cycle', 50 + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], tableTop);

    // Ligne de séparation
    doc.moveTo(50, tableTop + 20).lineTo(550, tableTop + 20).stroke();

    // Données
    doc.font('Helvetica');
    paiements.forEach((paiement, index) => {
      const y = tableTop + 25 + (index * rowHeight);

      doc.text(paiement.bulletin.employe.nomComplet.substring(0, 15), 50, y);
      doc.text(`${paiement.montant}€`, 50 + colWidths[0], y);
      doc.text(paiement.modePaiement, 50 + colWidths[0] + colWidths[1], y);
      doc.text(new Date(paiement.datePaiement).toLocaleDateString(), 50 + colWidths[0] + colWidths[1] + colWidths[2], y);
      doc.text(paiement.bulletin.cyclePaie?.typePeriode || 'N/A', 50 + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], y);
    });

    doc.end();
  } catch (error) {
    console.error('Erreur génération liste paiements PDF:', error);
    res.status(500).json({ message: 'Erreur lors de la génération du PDF.' });
  }
});

export default router;
