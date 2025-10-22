export class Pointage {
  id!: number;
  employeId!: number;
  date!: Date;
  heureArrivee?: Date;
  heureDepart?: Date;
  totalHeures?: number;
  statut!: string;
  commentaires?: string;
}