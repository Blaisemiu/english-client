import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface Exercise {
  id: number;
  text: string;
  type: number;
  competencyId: number;
  terms?: string[];
  definitions?: string[];
}

export interface Competency {
  id: number;
  name: string;
}

export interface User {
  id: number;
  name: string;
  login: string | null;
  role: number;
}

export interface Pair {
  term: string;
  definition: string;
}

interface Session {
  id: number;
  role: 'Student' | 'Teacher' | 'Admin';
}

export const exerciseTypes = ['Заполнение пропусков', 'Сопоставление'];
export const roles = ['Студент', 'Преподаватель', 'Администратор'];

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  private readonly currentSession = signal(this.readSession());
  readonly session = this.currentSession.asReadonly();

  async login(login: string, password: string) {
    const result = await this.request<{ accessToken: string }>('POST', 'auth/login', {
      login,
      password,
    });
    sessionStorage.setItem('accessToken', result.accessToken);
    this.currentSession.set(this.readSession());
  }

  logout() {
    sessionStorage.removeItem('accessToken');
    this.currentSession.set(null);
  }

  async request<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown) {
    const token = sessionStorage.getItem('accessToken');
    const authenticating = path === 'auth/login' || path === 'auth/register';
    const headers = token && !authenticating ? { Authorization: 'Bearer ' + token } : undefined;
    try {
      return await firstValueFrom(this.http.request<T>(method, '/api/' + path, { body, headers }));
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401 && !authenticating) {
        this.logout();
      }
      throw error;
    }
  }

  private readSession(): Session | null {
    try {
      const payload = (sessionStorage.getItem('accessToken') ?? '').split('.')[1];
      const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
      if (claims.exp * 1000 <= Date.now()) return null;
      return { id: Number(claims.sub), role: claims.role };
    } catch {
      return null;
    }
  }
}

export function errorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Не удалось выполнить запрос.';
  if (error.status === 401) return 'Проверьте логин и пароль или войдите снова.';
  if (error.status === 403) return 'У вашей роли нет доступа к этому действию.';
  if (typeof error.error === 'string' && error.error.trim() && !error.error.startsWith('<'))
    return error.error;
  if (error.status === 404) return 'Запись не найдена или недоступна.';
  if (error.status === 0 || error.status >= 500) return 'Сервер недоступен или вернул ошибку.';
  return error.error?.title ?? 'Проверьте введённые данные.';
}
