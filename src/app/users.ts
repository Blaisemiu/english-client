import { MatButtonModule } from '@angular/material/button';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, errorMessage, roles, User } from './api';

@Component({
  imports: [MatButtonModule, FormsModule],
  template: `
    <h1>Пользователи</h1>
    <form class="filters" #form="ngForm" (ngSubmit)="find()">
      <label
        >ID пользователя <input type="number" name="id" min="1" step="1" [(ngModel)]="id" required
      /></label>
      <button mat-flat-button [disabled]="pending() || form.invalid || !validId">Найти</button>
    </form>
    @if (error) {
      <p class="error" role="alert">{{ error }}</p>
    }
    @if (user; as item) {
      <section class="panel narrow">
        <h2>{{ item.name }}</h2>
        <p>Логин {{ item.login ?? '—' }} · ID {{ item.id }}</p>
        <p>{{ roleNames[item.role] }}</p>
        @if (item.role === 0 && api.session()?.role === 'Admin') {
          <button mat-flat-button [disabled]="pending()" (click)="promote(item.id)">
            Назначить преподавателем
          </button>
        }
      </section>
    }
  `,
})
export class UsersPage {
  readonly api = inject(Api);
  readonly roleNames = roles;
  readonly pending = signal(false);
  id = this.api.session()?.id ?? null;
  user?: User;
  error = '';

  get validId() {
    return Number.isInteger(this.id) && Number(this.id) > 0;
  }

  async find() {
    if (!this.validId || this.pending()) return;
    this.error = '';
    this.user = undefined;
    this.pending.set(true);
    try {
      this.user = await this.api.request<User>('GET', 'users/' + this.id);
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }

  async promote(id: number) {
    if (this.pending()) return;
    this.error = '';
    this.pending.set(true);
    try {
      await this.api.request('POST', 'users/' + id + '/promote-to-teacher');
      this.user = await this.api.request<User>('GET', 'users/' + id);
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }
}
