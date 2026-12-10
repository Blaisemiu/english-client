import { MatButtonModule } from '@angular/material/button';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, errorMessage, Exercise, exerciseTypes } from './api';

@Component({
  imports: [MatButtonModule, FormsModule, RouterLink],
  templateUrl: './exercise-details.html',
})
export class ExerciseDetails implements OnInit {
  readonly api = inject(Api);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly id = Number(this.route.snapshot.paramMap.get('id'));
  readonly types = exerciseTypes;
  readonly pending = signal(true);
  exercise?: Exercise;
  ownExercise?: { id: number; isPublished: boolean };
  matchingAnswers: Record<string, string> = Object.create(null);
  answer = '';
  result?: { score: number; isCorrect?: boolean };
  error = '';

  async ngOnInit() {
    try {
      this.exercise = await this.api.request<Exercise>('GET', 'exercises/' + this.id);
      const session = this.api.session();
      if (session?.role === 'Teacher') {
        const ownExercises = await this.api.request<{ id: number; isPublished: boolean }[]>(
          'GET',
          'reports/teachers/' + session.id + '/exercises',
        );
        this.ownExercise = ownExercises.find((item) => item.id === this.id);
      }
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }

  async checkAnswer() {
    if (!this.exercise || this.pending()) return;
    this.error = '';
    this.result = undefined;
    this.pending.set(true);
    try {
      const path = 'exercises/' + this.id;
      switch (this.exercise.type) {
        case 0:
          this.result = await this.api.request('POST', path + '/answers', {
            answer: this.answer.trim(),
          });
          break;
        case 1:
          this.result = await this.api.request('POST', path + '/matching-answers', {
            pairs: this.matchingAnswers,
          });
          break;
      }
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }

  async publish() {
    if (!this.ownExercise || this.pending()) return;
    this.error = '';
    this.pending.set(true);
    try {
      await this.api.request('POST', 'exercises/' + this.id + '/publish');
      this.ownExercise.isPublished = true;
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }

  async remove() {
    if (!this.ownExercise || this.pending() || !window.confirm('Удалить упражнение?')) return;
    this.error = '';
    this.pending.set(true);
    try {
      await this.api.request('DELETE', 'exercises/' + this.id);
      await this.router.navigateByUrl('/exercises');
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }
}
