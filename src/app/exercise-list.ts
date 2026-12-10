import { MatButtonModule } from '@angular/material/button';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, Competency, errorMessage, Exercise, exerciseTypes } from './api';

type SortColumn = 'id' | 'text' | 'type' | 'competency';

@Component({
  imports: [MatButtonModule, FormsModule, RouterLink],
  templateUrl: './exercise-list.html',
})
export class ExerciseList implements OnInit {
  readonly api = inject(Api);
  readonly types = exerciseTypes;
  readonly loading = signal(true);
  exercises: Exercise[] = [];
  competencies: Competency[] = [];
  search = '';
  selectedType = -1;
  selectedCompetency = -1;
  view = 'table';
  sortColumn: SortColumn = 'id';
  ascending = true;
  error = '';

  async ngOnInit() {
    try {
      [this.exercises, this.competencies] = await Promise.all([
        this.api.request<Exercise[]>('GET', 'exercises'),
        this.api.request<Competency[]>('GET', 'competencies'),
      ]);
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.loading.set(false);
    }
  }

  competencyName(id: number) {
    return this.competencies.find((item) => item.id === id)?.name ?? '#' + id;
  }

  sortBy(column: SortColumn) {
    this.ascending = this.sortColumn !== column || !this.ascending;
    this.sortColumn = column;
  }

  sortMark(column: SortColumn) {
    if (this.sortColumn !== column) return '';
    return this.ascending ? ' ↑' : ' ↓';
  }

  get visibleExercises() {
    const search = this.search.trim().toLowerCase();
    return this.exercises
      .filter(
        (exercise) =>
          exercise.text.toLowerCase().includes(search) &&
          (this.selectedType === -1 || exercise.type === this.selectedType) &&
          (this.selectedCompetency === -1 || exercise.competencyId === this.selectedCompetency),
      )
      .sort((first, second) => {
        const a = this.sortValue(first);
        const b = this.sortValue(second);
        const order =
          typeof a === 'number' && typeof b === 'number'
            ? a - b
            : String(a).localeCompare(String(b), 'ru');
        return this.ascending ? order : -order;
      });
  }

  private sortValue(exercise: Exercise) {
    switch (this.sortColumn) {
      case 'competency':
        return this.competencyName(exercise.competencyId);
      case 'type':
        return this.types[exercise.type] ?? '';
      default:
        return exercise[this.sortColumn];
    }
  }
}
