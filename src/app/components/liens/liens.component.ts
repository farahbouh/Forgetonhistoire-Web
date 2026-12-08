import { Component, OnInit, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { MessageService } from '../../services/message.service';

export type EntiteType = 'PERSONNAGE' | 'LIEUX' | 'EVENEMENT';

export interface Cible {
  id: number;
  type: EntiteType;
  nom: string;
}

export interface Lien {
  cibleType: EntiteType;
  cibleId: number;
  cibleNom: string;
  types: string[];
}

@Component({
  selector: 'app-liens',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './liens.component.html',
  styleUrl: './liens.component.css'
})
export class LiensComponent implements OnInit {
  sourceType = input.required<EntiteType>();
  sourceId = input.required<number>();
  ciblesDisponibles = input<Cible[]>([]);

  private api = inject(ApiService);
  private messages = inject(MessageService);

  liens = signal<Lien[] | null>(null);
  selection = '';
  typeChoisi = '';

  ngOnInit() {
    this.charger();
  }

  charger() {
    this.api.get<Lien[]>(
      `/api/liens?sourceType=${this.sourceType()}&sourceId=${this.sourceId()}`,
      (data) => this.liens.set(data)
    );
  }

  ciblesFiltrees(): Cible[] {
    return this.ciblesDisponibles().filter(
      c => !(c.type === this.sourceType() && c.id === this.sourceId())
    );
  }

  ajouter() {
    const [type, idStr] = this.selection.split(':');
    if (!type || !idStr) return;

    const payload = {
      sourceType: this.sourceType(),
      sourceId: this.sourceId(),
      cibleType: type,
      cibleId: parseInt(idStr, 10),
      type: this.typeChoisi
    };

    this.api.envoyer('POST', '/api/liens', payload, () => {
      this.selection = '';
      this.typeChoisi = '';
      this.charger();
      this.messages.afficher('Lien ajouté', 'global');
    }, 'global');
  }

  supprimer(lien: Lien) {
    if (!confirm(`Supprimer le lien vers "${lien.cibleNom}" ?`)) return;

    const chemin = `/api/liens`
      + `?sourceType=${this.sourceType()}`
      + `&sourceId=${this.sourceId()}`
      + `&cibleType=${lien.cibleType}`
      + `&cibleId=${lien.cibleId}`;

    this.api.envoyer('DELETE', chemin, null, () => {
      this.charger();
      this.messages.afficher('Lien supprimé', 'global');
    }, 'global');
  }
}
