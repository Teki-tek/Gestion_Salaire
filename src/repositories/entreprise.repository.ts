import prisma from '../prisma';
import { Entreprise } from '../entites/entreprise.entity';

export class EntrepriseRepository {
  async creerEntrepriseAvecAdmin(entrepriseData: any, adminData: any): Promise<any> {
    return await prisma.$transaction(async (tx) => {
      const nouvelleEntreprise = await tx.entreprise.create({ data: entrepriseData });
      const adminEntrepriseId = adminData.entrepriseId ? Number(adminData.entrepriseId) : nouvelleEntreprise.id;
      const nouvelAdmin = await tx.utilisateur.create({
        data: {
          ...adminData,
          role: 'ADMIN',
          entrepriseId: adminEntrepriseId
        }
      });
      return { entreprise: nouvelleEntreprise, admin: nouvelAdmin };
    });
  }

  async trouverParId(id: number): Promise<Entreprise | null> {
    return prisma.entreprise.findUnique({ where: { id } }) as any;
  }

  async listerEntreprises(): Promise<Entreprise[]> {
    return prisma.entreprise.findMany() as any;
  }

  async mettreAJourEntreprise(id: number, data: any): Promise<Entreprise> {
    return prisma.entreprise.update({ where: { id }, data }) as any;
  }

  async supprimerEntreprise(id: number): Promise<void> {
    await prisma.entreprise.delete({ where: { id } });
  }
}
