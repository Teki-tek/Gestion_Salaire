import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function creerDonneesTestCaissier() {
  try {
    console.log('🚀 Création des données de test pour le caissier...');

    // 1. Créer une entreprise
    const entreprise = await prisma.entreprise.upsert({
      where: { id: 1 },
      update: {},
      create: {
        nom: 'Entreprise Test Caissier',
        email: 'contact@test-caissier.com',
        telephone: '+221771234567',
        devise: 'XOF',
        typePeriode: 'MENSUELLE',
        adresse: 'Dakar, Sénégal',
        couleur: '#3B82F6',
        logo: null,
        statut: 'APPROUVEE'
      }
    });
    console.log('✅ Entreprise créée:', entreprise.nom);

    // 2. Créer un utilisateur caissier
    const motDePasseHash = await bcrypt.hash('password123', 10);
    const caissier = await prisma.utilisateur.upsert({
      where: { id: 1 },
      update: {},
      create: {
        prenom: 'Marie',
        nom: 'Sall',
        email: 'caissier@test.com',
        motDePasse: motDePasseHash,
        role: 'CAISSIER',
        entrepriseId: entreprise.id,
        avatar: null
      }
    });
    console.log('✅ Caissier créé:', caissier.prenom, caissier.nom);

    // 3. Créer des employés
    const employes: any[] = [];
    const employesData = [
      { nom: 'Diouf Ahmadou', poste: 'Développeur', salaire: 500000 },
      { nom: 'Ndiaye Fatou', poste: 'Designer', salaire: 400000 },
      { nom: 'Sow Mamadou', poste: 'Chef de Projet', salaire: 600000 },
      { nom: 'Fall Aïssatou', poste: 'Analyste', salaire: 450000 }
    ];

    for (let i = 0; i < employesData.length; i++) {
      const emp = employesData[i];
      const nouvelEmploye = await prisma.employe.upsert({
        where: {
          id: i + 1
        },
        update: {},
        create: {
          nomComplet: emp.nom,
          poste: emp.poste,
          typeContrat: 'SALAIRE_FIXE',
          tauxSalaire: emp.salaire,
          coordBancaire: 'SN123456789',
          actif: true,
          entrepriseId: entreprise.id
        }
      });
      employes.push(nouvelEmploye);
      console.log(`✅ Employé créé: ${nouvelEmploye.nomComplet} - ${nouvelEmploye.poste}`);
    }

    // 4. Créer un cycle de paie
    const dateDebut = new Date('2024-01-01');
    const dateFin = new Date('2024-01-31');

    const cyclePaie = await prisma.cyclePaie.upsert({
      where: { id: 1 },
      update: {},
      create: {
        entrepriseId: entreprise.id,
        nom: 'Janvier 2024',
        typePeriode: 'MENSUELLE',
        dateDebut,
        dateFin,
        statut: 'CLOTURE'
      }
    });
    console.log('✅ Cycle de paie créé:', cyclePaie.nom);

    // 5. Créer des bulletins avec différents statuts
    const bulletinsData = [
      { employeId: employes[0].id, brut: 500000, deductions: 25000, net: 475000, statut: 'APPROUVE' }, // En attente
      { employeId: employes[1].id, brut: 400000, deductions: 20000, net: 380000, statut: 'APPROUVE' }, // En attente
      { employeId: employes[2].id, brut: 600000, deductions: 30000, net: 570000, statut: 'CLOTURE' },  // Payé
      { employeId: employes[3].id, brut: 450000, deductions: 22500, net: 427500, statut: 'APPROUVE' }  // En attente
    ];

    for (const bulletinData of bulletinsData) {
      const bulletin = await prisma.bulletin.upsert({
        where: {
          id: bulletinsData.indexOf(bulletinData) + 1
        },
        update: {},
        create: {
          employeId: bulletinData.employeId,
          cyclePaieId: cyclePaie.id,
          brut: bulletinData.brut,
          deductions: bulletinData.deductions,
          net: bulletinData.net,
          statut: bulletinData.statut
        }
      });
      console.log(`✅ Bulletin créé: ${bulletin.id} - Statut: ${bulletin.statut}`);
    }

    // 6. Créer quelques paiements (simplifié)
    try {
      const paiement1 = await prisma.paiement.create({
        data: {
          bulletinId: 35, // Bulletin payé (ID réel créé)
          montant: 570000,
          modePaiement: 'VIREMENT',
          datePaiement: new Date()
        }
      });
      console.log('✅ Paiement créé pour le bulletin payé');
    } catch (error) {
      console.log('⚠️ Paiement déjà existant ou erreur:', error);
    }

    // 7. Créer des pointages du jour
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 3; i++) {
      const pointage = await prisma.pointage.upsert({
        where: { id: i + 1 },
        update: {},
        create: {
          employeId: employes[i].id,
          date: today,
          heureArrivee: new Date(today.getTime() + (8 + i) * 60 * 60 * 1000), // 8h, 9h, 10h
          heureDepart: new Date(today.getTime() + (17 + i) * 60 * 60 * 1000), // 17h, 18h, 19h
          totalHeures: 9,
          statut: i === 0 ? 'PRESENT' : i === 1 ? 'EN_RETARD' : 'PRESENT'
        }
      });
      console.log(`✅ Pointage créé pour ${employes[i].nomComplet}`);
    }

    console.log('\n🎉 Toutes les données de test ont été créées avec succès !');
    console.log('\n📋 Informations de connexion pour le caissier:');
    console.log('Email: caissier@test.com');
    console.log('Mot de passe: password123');
    console.log('\n🔗 URLs:');
    console.log('Frontend: http://localhost:3001');
    console.log('Backend: http://localhost:4000');

  } catch (error) {
    console.error('❌ Erreur lors de la création des données de test:', error);
  } finally {
    await prisma.$disconnect();
  }
}

creerDonneesTestCaissier();