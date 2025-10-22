export interface IEmploye {
  id: number;
  nomComplet: string;
  poste: string;
  typeContrat: string;
  tauxSalaire: number;
  coordBancaire?: string;
  actif: boolean;
  entrepriseId: number;
}
