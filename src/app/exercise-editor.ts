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
        this.type = exercise.type;
        if (exercise.type === 1) {
          const editable = await this.api.request<Exercise & { pairs: Pair[] }>(
            'GET',
            'exercises/' + this.id + '/matching',
          );
          this.pairs = editable.pairs;
          this.text = editable.text;
          this.competencyId = editable.competencyId;
        } else {
          this.text = exercise.text;
          this.competencyId = exercise.competencyId;
        }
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
    return (
      this.pairs.length > 0 && this.pairs.every((pair) => pair.term.trim() && pair.definition.trim())
    );
  }

  async save() {
    if (!this.validContent || this.pending()) return;
    this.error = '';
    const body = { text: this.text.trim(), competencyId: this.competencyId };
    const pairs = this.pairs.map((pair) => ({
      term: pair.term.trim(),
      definition: pair.definition.trim(),
    }));
    const requestBody =
      this.type === 1 ? { ...body, pairs } : { ...body, correctAnswer: this.correctAnswer.trim() };
    this.pending.set(true);
    try {
      if (this.id) {
        const path = 'exercises/' + this.id + (this.type === 1 ? '/matching' : '');
        await this.api.request('PUT', path, requestBody);
        await this.router.navigate(['/exercises', this.id]);
      } else {
        const path = this.type === 1 ? 'exercises/matching' : 'exercises';
        const created = await this.api.request<Exercise>('POST', path, requestBody);
        await this.router.navigate(['/exercises', created.id]);
      }
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }
}
