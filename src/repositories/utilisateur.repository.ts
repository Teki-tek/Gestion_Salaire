import prisma from '../prisma';
import { Utilisateur } from '../entites/utilisateur.entity';

export class UtilisateurRepository {
  async creerUtilisateur(data: any): Promise<Utilisateur> {
    return prisma.utilisateur.create({ data }) as any;
  }

  async trouverParEmail(email: string): Promise<Utilisateur | null> {
    return prisma.utilisateur.findUnique({ where: { email } }) as any;
  }

  async trouverParId(id: number): Promise<Utilisateur | null> {
    return prisma.utilisateur.findUnique({ where: { id } }) as any;
  }

  async listerUtilisateurs(): Promise<Utilisateur[]> {
    return prisma.utilisateur.findMany() as any;
  }

  async mettreAJourUtilisateur(id: number, data: any): Promise<Utilisateur> {
    return prisma.utilisateur.update({ where: { id }, data }) as any;
  }

  async supprimerUtilisateur(id: number): Promise<void> {
    await prisma.utilisateur.delete({ where: { id } });
  }
}
