export class Employe {
  id!: number;
  nomComplet!: string;
  poste!: string;
  typeContrat!: string;
  tauxSalaire!: number;
  coordBancaire?: string;
  actif!: boolean;
  entrepriseId!: number;
  dateCreation!: Date;
}
