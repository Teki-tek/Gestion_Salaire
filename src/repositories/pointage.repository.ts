import { PrismaClient } from '@prisma/client';
import { Pointage } from '../entites/pointage.entity';

export class PointageRepository {
  private getPrisma() {
    return new PrismaClient();
  }

  async creerPointage(data: any): Promise<Pointage> {
    const prisma = this.getPrisma();
    try {
      return await prisma.pointage.create({ data }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async trouverParId(id: number): Promise<Pointage | null> {
    const prisma = this.getPrisma();
    try {
      return await prisma.pointage.findUnique({ where: { id } }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async listerPointages(): Promise<Pointage[]> {
    const prisma = this.getPrisma();
    try {
      return await prisma.pointage.findMany({
        include: { employe: true }
      }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async listerPointagesParEmploye(employeId: number): Promise<Pointage[]> {
    const prisma = this.getPrisma();
    try {
      return await prisma.pointage.findMany({
        where: { employeId },
        include: { employe: true }
      }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async listerPointagesParEntreprise(entrepriseId: number): Promise<Pointage[]> {
    const prisma = this.getPrisma();
    try {
      return await prisma.pointage.findMany({
        where: {
          employe: { entrepriseId }
        },
        include: { employe: true }
      }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async mettreAJourPointage(id: number, data: any): Promise<Pointage> {
    const prisma = this.getPrisma();
    try {
      return await prisma.pointage.update({ where: { id }, data }) as any;
    } finally {
      await prisma.$disconnect();
    }
  }

  async supprimerPointage(id: number): Promise<void> {
    const prisma = this.getPrisma();
    try {
      await prisma.pointage.delete({ where: { id } });
    } finally {
      await prisma.$disconnect();
    }
  }

  async calculerHeuresTravaillees(employeId: number, dateDebut: Date, dateFin: Date): Promise<number> {
    const prisma = this.getPrisma();
    try {
      const pointages = await prisma.pointage.findMany({
        where: {
          employeId,
          date: {
            gte: dateDebut,
            lte: dateFin
          }
        }
      });

      return pointages.reduce((total, pointage) => {
        return total + (pointage.totalHeures || 0);
      }, 0);
    } finally {
      await prisma.$disconnect();
    }
  }
}