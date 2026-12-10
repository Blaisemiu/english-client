import { MatButtonModule } from '@angular/material/button';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, Competency, errorMessage, Exercise, Pair } from './api';

@Component({
  imports: [MatButtonModule, FormsModule, RouterLink],
  templateUrl: './exercise-editor.html',
})
export class ExerciseEditor implements OnInit {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  readonly loading = signal(true);
  readonly pending = signal(false);
  competencies: Competency[] = [];
  text = '';
  competencyId = 0;
  type = 0;
  correctAnswer = '';
  pairs: Pair[] = [{ term: '', definition: '' }];
  ready = false;
  error = '';

  async ngOnInit() {
    try {
      this.competencies = await this.api.request<Competency[]>('GET', 'competencies');
      if (this.id) {
        const exercise = await this.api.request<Exercise>('GET', 'exercises/' + this.id);
        if (exercise.type !== 0) {
          this.error = 'Редактировать можно упражнения на заполнение пропусков.';
          return;
        }
        this.text = exercise.text;
        this.competencyId = exercise.competencyId;
      }
      this.ready = true;
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.loading.set(false);
    }
  }

  get validContent() {
    if (!this.text.trim() || !this.competencyId) return false;
    if (this.type === 0) return !!this.correctAnswer.trim();
    return this.pairs.every((pair) => pair.term.trim() && pair.definition.trim());
  }

  async save() {
    if (!this.validContent || this.pending()) return;
    this.error = '';
    const body = { text: this.text.trim(), competencyId: this.competencyId };
    const pairs = this.pairs.map((pair) => ({
      term: pair.term.trim(),
      definition: pair.definition.trim(),
    }));
    const terms = pairs.map((pair) => pair.term.toLowerCase());
    if (this.type === 1 && new Set(terms).size !== terms.length) {
      this.error = 'Термины в парах должны быть разными.';
      return;
    }
    this.pending.set(true);
    try {
      if (this.id) {
        await this.api.request('PUT', 'exercises/' + this.id, {
          ...body,
          correctAnswer: this.correctAnswer.trim(),
        });
        await this.router.navigate(['/exercises', this.id]);
      } else {
        const created =
          this.type === 1
            ? await this.api.request<Exercise>('POST', 'exercises/matching', { ...body, pairs })
            : await this.api.request<Exercise>('POST', 'exercises', {
                ...body,
                correctAnswer: this.correctAnswer.trim(),
              });
        await this.router.navigate(['/exercises', created.id]);
      }
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }
}
