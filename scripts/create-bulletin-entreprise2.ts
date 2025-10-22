import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Crée un employé pour l'entreprise 2
  const employe = await prisma.employe.create({
    data: {
      nomComplet: 'Test Entreprise 2',
      poste: 'Développeur',
      typeContrat: 'CDI',
      tauxSalaire: 2000,
      actif: true,
      entrepriseId: 2,
    },
  });

  // Prend le premier cycle de paie existant
  const cycle = await prisma.cyclePaie.findFirst({ where: { entrepriseId: 2 } });
  if (!cycle) {
    console.error('Aucun cycle de paie trouvé pour entrepriseId=2');
    return;
  }

  // Crée un bulletin pour cet employé
  await prisma.bulletin.create({
    data: {
      employeId: employe.id,
      cyclePaieId: cycle.id,
      brut: 2000,
      deductions: 200,
      net: 1800,
      statut: 'BROUILLON',
    },
  });

  console.log('Employé et bulletin créés pour entreprise 2 !');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
