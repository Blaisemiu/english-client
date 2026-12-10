import { MatButtonModule } from '@angular/material/button';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, errorMessage } from './api';

const reports = {
  published: {
    path: 'reports/published-exercises',
    columns: [
      { key: 'id', label: '№' },
      { key: 'text', label: 'Упражнение' },
      { key: 'authorLogin', label: 'Автор' },
      { key: 'competencyName', label: 'Компетенция' },
    ],
  },
  counts: {
    path: 'reports/competency-counts',
    columns: [
      { key: 'name', label: 'Компетенция' },
      { key: 'publishedCount', label: 'Опубликовано' },
    ],
  },
  teacher: {
    path: 'reports/teachers',
    columns: [
      { key: 'id', label: '№' },
      { key: 'text', label: 'Упражнение' },
      { key: 'competencyName', label: 'Компетенция' },
      { key: 'isPublished', label: 'Опубликовано' },
    ],
  },
};

@Component({
  imports: [MatButtonModule, FormsModule],
  template: `
    <h1>Отчёты</h1>
    <form class="filters" #form="ngForm" (ngSubmit)="load()">
      <label
        >Отчёт
        <select
          name="report"
          [(ngModel)]="selected"
          [disabled]="pending()"
          (ngModelChange)="rows = null; error = ''"
        >
          <option value="published">Опубликованные упражнения</option>
          <option value="counts">Количество упражнений по компетенциям</option>
          <option value="teacher">Упражнения преподавателя</option>
        </select>
      </label>
      @if (selected === 'teacher') {
        <label
          >ID преподавателя
          <input type="number" name="teacherId" min="1" step="1" [(ngModel)]="teacherId" required />
        </label>
      }
      <button
        mat-flat-button
        [disabled]="pending() || form.invalid || (selected === 'teacher' && !validTeacherId)"
      >
        Показать
      </button>
    </form>
    @if (pending()) {
      <p>Загрузка…</p>
    }
    @if (error) {
      <p class="error" role="alert">{{ error }}</p>
    }
    @if (rows; as items) {
      @if (items.length) {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                @for (column of columns; track column.key) {
                  <th>{{ column.label }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of items; track $index) {
                <tr>
                  @for (column of columns; track column.key) {
                    <td>{{ display(row[column.key]) }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <p>Нет данных.</p>
      }
    }
  `,
})
export class ReportsPage {
  private readonly api = inject(Api);
  readonly pending = signal(false);
  selected: keyof typeof reports = 'published';
  teacherId = this.api.session()?.role === 'Teacher' ? this.api.session()?.id : null;
  rows: Record<string, string | number | boolean>[] | null = null;
  error = '';

  get columns() {
    return reports[this.selected].columns;
  }

  get validTeacherId() {
    return Number.isInteger(this.teacherId) && Number(this.teacherId) > 0;
  }

  display(value: string | number | boolean) {
    return typeof value === 'boolean' ? (value ? 'Да' : 'Нет') : value;
  }

  async load() {
    if (this.pending() || (this.selected === 'teacher' && !this.validTeacherId)) return;
    this.rows = null;
    this.error = '';
    const report = reports[this.selected];
    const path =
      this.selected === 'teacher' ? report.path + '/' + this.teacherId + '/exercises' : report.path;
    this.pending.set(true);
    try {
      this.rows = await this.api.request('GET', path);
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }
}
