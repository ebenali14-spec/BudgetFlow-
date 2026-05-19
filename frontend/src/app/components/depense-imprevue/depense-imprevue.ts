import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { PeriodeService } from '../../services/periode.service';
import { Depense, LigneBudget, PeriodeBudgetaire } from '../../models/periode.model';

interface LigneImpact {
  categorieId:    string;
  nom:            string;
  montantRestant: number;
  pourcentage:    number;
  montantImpute:  number;
  resteApres:     number;
}

@Component({
  selector: 'app-depense-imprevue',
  imports: [CommonModule, DecimalPipe, FormsModule],
  templateUrl: './depense-imprevue.html',
  styleUrl: './depense-imprevue.css',
})
export class DepenseImprevue implements OnInit {

  periodeId: string = '';

  // Mode édition
  modeEdition      = false;
  depenseExistante: Depense | null = null;

  periode:  PeriodeBudgetaire | null = null;
  lignes:   LigneBudget[]            = [];

  loadingData  = true;
  loading      = false;
  erreur       = '';
  erreurForm   = '';

  description = '';
  montant:    number | null = null;

  simulationPrete  = false;
  totalRestant     = 0;
  lignesImpact:    LigneImpact[] = [];

  depensesExistantes: Depense[] = [];

  readonly COLORS: Record<string, string> = {
    LOGEMENT: '#2d6a4f', TRANSPORT: '#1a5276', ALIMENTATION: '#784212',
    LOISIRS: '#6c3483', SANTE: '#1b4f72',
  };
  readonly COLORS_CUSTOM = '#b45309';

  constructor(
    private route:  ActivatedRoute,
    private router: Router,
    private periodeService: PeriodeService
  ) {}

  ngOnInit(): void {
    this.periodeId = this.route.snapshot.paramMap.get('periodeId') ?? '';
    const depenseId = this.route.snapshot.queryParamMap.get('depenseId');

    this.periodeService.getPeriodeById(this.periodeId).subscribe({
      next: data => {
        this.periode = data;
        this.lignes  = data.lignes ?? [];
        this.chargerDepenses(depenseId);
      },
      error: () => { this.erreur = 'Impossible de charger la période.'; this.loadingData = false; }
    });
  }

  chargerDepenses(depenseId: string | null): void {
    this.periodeService.getDepensesByPeriode(this.periodeId).subscribe({
      next: deps => {
        this.depensesExistantes = deps.filter(d => !d.estImprevue);

        if (depenseId) {
          // Mode édition : on récupère la dépense existante
          this.depenseExistante = deps.find(d => d.id === depenseId) ?? null;
          if (this.depenseExistante) {
            this.modeEdition = true;
            this.description = this.depenseExistante.description;
            this.montant     = this.depenseExistante.montant;

            // Annuler l'ancien effet pour avoir les vrais restants avant cette dépense
            const totalAlloue = this.lignes.reduce((s, l) => s + l.montantAlloue, 0);
            this.lignes = this.lignes.map(ligne => {
              const part = totalAlloue > 0
                ? Math.round(this.depenseExistante!.montant * (ligne.montantAlloue / totalAlloue) * 100) / 100
                : 0;
              return {
                ...ligne,
                montantAlloue: Math.round((ligne.montantAlloue + part) * 100) / 100,
              };
            });
          }
        }

        this.loadingData = false;
      },
      error: () => { this.loadingData = false; }
    });
  }

  get todayStr(): string { return new Date().toISOString().split('T')[0]; }

  couleur(catId: string): string { return this.COLORS[catId] ?? this.COLORS_CUSTOM; }

  montantDepenseCategorie(catId: string): number {
    return this.depensesExistantes
      .filter(d => d.categorieId === catId)
      .reduce((s, d) => s + d.montant, 0);
  }

  restantCategorie(ligne: LigneBudget): number {
    return Math.max(0, ligne.montantAlloue - this.montantDepenseCategorie(ligne.categorieId));
  }

  calculerSimulation(): void {
    this.erreurForm = '';
    this.simulationPrete = false;

    if (!this.description.trim()) { this.erreurForm = 'La description est requise.'; return; }
    if (!this.montant || this.montant <= 0) { this.erreurForm = 'Le montant doit être positif.'; return; }

    const restants = this.lignes.map(l => ({
      ligne: l,
      restant: this.restantCategorie(l),
    }));

    this.totalRestant = restants.reduce((s, r) => s + r.restant, 0);

    if (this.montant > this.totalRestant) {
      this.erreurForm = `Montant trop élevé — budget global restant : ${this.totalRestant.toFixed(2)} DT.`;
      return;
    }

    this.lignesImpact = restants.map(({ ligne: l, restant }) => {
      const pct    = this.totalRestant > 0 ? Math.round(restant * 1000 / this.totalRestant) / 10 : 0;
      const impute = Math.round(pct * this.montant! / 100 * 100) / 100;
      return {
        categorieId:    l.categorieId,
        nom:            l.nom,
        montantRestant: restant,
        pourcentage:    pct,
        montantImpute:  impute,
        resteApres:     Math.round((restant - impute) * 100) / 100,
      };
    }).filter(l => l.montantImpute > 0)
      .sort((a, b) => b.pourcentage - a.pourcentage);

    this.simulationPrete = true;
  }

  enregistrer(): void {
    if (!this.simulationPrete || !this.montant || !this.periode?.id) return;
    this.loading = true;

    // Lignes mises à jour avec le nouvel effet
    const lignesMisesAJour = this.lignes.map(ligne => {
      const impact = this.lignesImpact.find(li => li.categorieId === ligne.categorieId);
      if (!impact) return ligne;
      return {
        ...ligne,
        montantAlloue: Math.round((ligne.montantAlloue - impact.montantImpute) * 100) / 100,
      };
    });

    const periodeMiseAJour = { ...this.periode, lignes: lignesMisesAJour };

    if (this.modeEdition && this.depenseExistante) {
      // Modifier la dépense existante
      const depModifiee: Depense = {
        ...this.depenseExistante,
        description: this.description.trim(),
        montant:     this.montant,
        date:        this.todayStr,
      };

      this.periodeService.updatePeriode(periodeMiseAJour).subscribe({
        next: () => {
          this.periodeService.updateDepense(depModifiee).subscribe({
            next: () => {
              this.loading = false;
              this.router.navigate(['/periodes/edit', this.periodeId], { queryParams: { imprevue: '1' } });
            },
            error: () => { this.loading = false; this.erreurForm = 'Erreur lors de la modification.'; }
          });
        },
        error: () => { this.loading = false; this.erreurForm = 'Erreur lors de la mise à jour des catégories.'; }
      });

    } else {
      // Nouvelle dépense
      const depImprevue: Depense = {
        description: this.description.trim(),
        montant:     this.montant,
        date:        this.todayStr,
        estImprevue: true,
        periodeId:   this.periodeId,
        categorieId: 'IMPREVUE',
      };

      this.periodeService.updatePeriode(periodeMiseAJour).subscribe({
        next: () => {
          this.periodeService.addDepense(depImprevue).subscribe({
            next: () => {
              this.loading = false;
              this.router.navigate(['/periodes/edit', this.periodeId], { queryParams: { imprevue: '1' } });
            },
            error: () => { this.loading = false; this.erreurForm = 'Erreur lors de l\'enregistrement.'; }
          });
        },
        error: () => { this.loading = false; this.erreurForm = 'Erreur lors de la mise à jour des catégories.'; }
      });
    }
  }

  retour(): void { this.router.navigate(['/periodes/edit', this.periodeId]); }
}