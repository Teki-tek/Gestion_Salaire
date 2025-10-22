
import { PrismaClient } from '@prisma/client';
import { Employe } from '../entites/employe.entity';

export class EmployeRepository {
  private getPrisma() {
    return new PrismaClient();
  }

  async creerEmploye(data: any): Promise<Employe> {
    const prisma = this.getPrisma();
    try {
      return await prisma.employe.create({ data }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async trouverParId(id: number): Promise<Employe | null> {
    const prisma = this.getPrisma();
    try {
      return await prisma.employe.findUnique({
        where: { id },
        select: {
          id: true,
          nomComplet: true,
          poste: true,
          typeContrat: true,
          tauxSalaire: true,
          coordBancaire: true,
          actif: true,
          entrepriseId: true,
          dateCreation: true
        }
      }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async listerEmployes(): Promise<Employe[]> {
    const prisma = this.getPrisma();
    try {
      return await prisma.employe.findMany({
        select: {
          id: true,
          nomComplet: true,
          poste: true,
          typeContrat: true,
          tauxSalaire: true,
          coordBancaire: true,
          actif: true,
          entrepriseId: true,
          dateCreation: true
        }
      }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async listerEmployesParEntreprise(entrepriseId: number): Promise<Employe[]> {
    const prisma = this.getPrisma();
    try {
      return await prisma.employe.findMany({
        where: { entrepriseId },
        select: {
          id: true,
          nomComplet: true,
          poste: true,
          typeContrat: true,
          tauxSalaire: true,
          coordBancaire: true,
          actif: true,
          entrepriseId: true,
          dateCreation: true
        }
      }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async mettreAJourEmploye(id: number, data: any): Promise<Employe> {
    const prisma = this.getPrisma();
    try {
      return await prisma.employe.update({ where: { id }, data }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async supprimerEmploye(id: number): Promise<void> {
    const prisma = this.getPrisma();
    try {
      await prisma.employe.delete({ where: { id } });
    } finally {
      await prisma.$disconnect();
    }
  }

  async modifierStatutEmploye(id: number, actif: boolean): Promise<Employe> {
    const prisma = this.getPrisma();
    try {
      return await prisma.employe.update({
        where: { id },
        data: { actif }
      }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }
}
