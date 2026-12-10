import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, errorMessage } from './api';

@Component({
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, FormsModule, RouterLink],
  template: `
    <section class="panel narrow">
      <h1>{{ registering ? 'Регистрация' : 'Вход' }}</h1>
      <form class="stack" #form="ngForm" (ngSubmit)="submit()">
        @if (registering) {
          <mat-form-field appearance="outline"
            ><mat-label>Имя</mat-label
            ><input matInput name="name" [(ngModel)]="name" required autocomplete="name"
          /></mat-form-field>
        }
        <mat-form-field appearance="outline"
          ><mat-label>Логин</mat-label
          ><input
            matInput
            name="login"
            [(ngModel)]="login"
            required
            maxlength="450"
            autocomplete="username"
          />
        </mat-form-field>
        <mat-form-field appearance="outline"
          ><mat-label>Пароль</mat-label
          ><input
            matInput
            name="password"
            type="password"
            [(ngModel)]="password"
            required
            minlength="8"
            maxlength="128"
            [attr.autocomplete]="registering ? 'new-password' : 'current-password'"
          />
        </mat-form-field>
        <small>Пароль должен содержать от 8 до 128 символов.</small>
        @if (error) {
          <p class="error" role="alert">{{ error }}</p>
        }
        <button
          mat-flat-button
          [disabled]="pending() || form.invalid || !login.trim() || (registering && !name.trim())"
        >
          {{ registering ? 'Создать аккаунт' : 'Войти' }}
        </button>
      </form>
      <p>
        <a [routerLink]="registering ? '/login' : '/register'">
          {{ registering ? 'Уже есть аккаунт? Войти' : 'Зарегистрироваться' }}
        </a>
      </p>
    </section>
  `,
})
export class LoginPage {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  readonly registering = inject(ActivatedRoute).snapshot.routeConfig?.path === 'register';
  readonly pending = signal(false);
  name = '';
  login = '';
  password = '';
  error = '';

  async submit() {
    this.error = '';
    this.pending.set(true);
    try {
      if (this.registering) {
        await this.api.request('POST', 'auth/register', {
          name: this.name.trim(),
          login: this.login.trim(),
          password: this.password,
        });
        await this.router.navigateByUrl('/login');
      } else {
        await this.api.login(this.login.trim(), this.password);
        await this.router.navigateByUrl('/exercises');
      }
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.pending.set(false);
    }
  }
}
